/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Store JSON com escrita atômica e serialização de transações.
 *
 * Toda a persistência do protótipo passa por aqui. A interface é propositalmente
 * estreita (`read` / `mutate`) para que trocar o arquivo por SQLite ou Postgres
 * no futuro exija reescrever apenas este módulo.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

export interface StoreOptions<T> {
  file: string;
  /** Estado inicial gravado na primeira execução. */
  seed: () => T;
  /** Oportunidade de migrar/completar um arquivo gravado por versão anterior. */
  migrate?: (raw: unknown) => T;
}

export class JsonStore<T> {
  private cache: T | null = null;
  private loading: Promise<T> | null = null;
  /** Fila que garante que duas mutações nunca escrevam o arquivo ao mesmo tempo. */
  private tail: Promise<unknown> = Promise.resolve();

  constructor(private readonly options: StoreOptions<T>) {}

  private async load(): Promise<T> {
    if (this.cache) return this.cache;
    if (this.loading) return this.loading;

    this.loading = (async () => {
      await fs.mkdir(path.dirname(this.options.file), { recursive: true });
      try {
        const raw = await fs.readFile(this.options.file, 'utf8');
        const parsed = JSON.parse(raw);
        this.cache = this.options.migrate ? this.options.migrate(parsed) : (parsed as T);
      } catch (err: unknown) {
        const code = (err as NodeJS.ErrnoException)?.code;
        if (code !== 'ENOENT') {
          // Arquivo corrompido: preserva o original para inspeção e recomeça do seed.
          await fs
            .rename(this.options.file, `${this.options.file}.corrupted-${Date.now()}`)
            .catch(() => undefined);
        }
        this.cache = this.options.seed();
        await this.persist(this.cache);
      }
      this.loading = null;
      return this.cache as T;
    })();

    return this.loading;
  }

  private async persist(state: T): Promise<void> {
    const tmp = `${this.options.file}.${process.pid}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(state, null, 2), 'utf8');
    await fs.rename(tmp, this.options.file);
  }

  /** Leitura sem lock — devolve o estado vivo (tratar como somente leitura). */
  async read(): Promise<T> {
    return this.load();
  }

  /**
   * Executa `fn` com exclusividade sobre o estado e grava o resultado em disco.
   * O valor retornado por `fn` é repassado ao chamador.
   */
  async mutate<R>(fn: (state: T) => R | Promise<R>): Promise<R> {
    const run = this.tail.then(async () => {
      const state = await this.load();
      const result = await fn(state);
      await this.persist(state);
      return result;
    });
    // A fila segue viva mesmo quando uma transação falha.
    this.tail = run.catch(() => undefined);
    return run;
  }

  /** Usado pelos testes/reset do protótipo. */
  async reset(): Promise<void> {
    await this.mutate((state) => {
      Object.assign(state as object, this.options.seed());
    });
  }
}
