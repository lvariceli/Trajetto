/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Sobe a API do motorista e o Vite juntos com um único `npm run dev`.
 *
 * Invocamos o entrypoint JS de cada ferramenta com o próprio Node em vez dos
 * atalhos `.cmd`: assim não precisamos de `shell: true` (que o Node marca como
 * risco de injeção) e o comportamento é idêntico em Windows, macOS e Linux.
 */

import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const bin = (...segments) => {
  const target = path.join(ROOT, 'node_modules', ...segments);
  if (!existsSync(target)) {
    console.error(`[trajetto] dependência não encontrada: ${target}. Rode "npm install".`);
    process.exit(1);
  }
  return target;
};

const TASKS = [
  { name: 'api', args: [bin('tsx', 'dist', 'cli.mjs'), 'watch', 'server/index.ts'] },
  { name: 'web', args: [bin('vite', 'bin', 'vite.js'), '--port=3000', '--host=0.0.0.0'] },
];

let closing = false;
const children = [];

const shutdown = (code = 0) => {
  if (closing) return;
  closing = true;
  for (const child of children) {
    if (child.exitCode === null && !child.killed) child.kill();
  }
  process.exitCode = code;
};

for (const task of TASKS) {
  const child = spawn(process.execPath, task.args, {
    cwd: ROOT,
    stdio: ['ignore', 'inherit', 'inherit'],
    env: process.env,
  });

  child.on('error', (err) => {
    console.error(`[trajetto] falha ao iniciar "${task.name}":`, err.message);
    shutdown(1);
  });

  // Se um dos dois cai, derrubamos o outro — meio ambiente rodando engana mais
  // do que ajuda.
  child.on('exit', (code) => {
    if (!closing && code) {
      console.error(`[trajetto] processo "${task.name}" encerrou com código ${code}`);
    }
    shutdown(code ?? 0);
  });

  children.push(child);
}

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => shutdown(0));
}
