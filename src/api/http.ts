/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Cliente HTTP do Trajetto Driver.
 *
 * O app roda na rua, em 4G instável, dentro de garagem e subsolo. Por isso o
 * cliente distingue três situações — resposta de erro do servidor, falha de
 * rede e timeout — e só a primeira é um erro de verdade para o usuário. As
 * outras duas alimentam a fila offline.
 */

import type { ApiErrorPayload } from '../types';

/** Em produção a API vive na mesma origem; em dev o Vite faz proxy de /api. */
export const API_BASE = (import.meta.env?.VITE_API_URL as string | undefined) ?? '/api/v1';

/** Tempo máximo de espera: acima disso assumimos que o sinal caiu. */
const DEFAULT_TIMEOUT_MS = 12_000;

/** Erro devolvido pela API com um envelope conhecido. */
export class TrajettoApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly details?: unknown
  ) {
    super(message);
    this.name = 'TrajettoApiError';
  }
}

/** Falha de conectividade — candidata a entrar na fila offline. */
export class TrajettoNetworkError extends Error {
  constructor(message = 'Sem conexão com o servidor Trajetto.') {
    super(message);
    this.name = 'TrajettoNetworkError';
  }
}

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

/** Valores de query string: objetos simples com escalares. */
export type QueryParams = Record<string, string | number | boolean | undefined | null>;

export interface RequestOptions {
  method?: HttpMethod;
  body?: unknown;
  query?: QueryParams;
  timeoutMs?: number;
  signal?: AbortSignal;
}

const buildUrl = (path: string, query?: QueryParams): string => {
  const url = `${API_BASE}${path.startsWith('/') ? path : `/${path}`}`;
  if (!query) return url;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null && value !== '') {
      params.set(key, String(value));
    }
  }
  const qs = params.toString();
  return qs ? `${url}?${qs}` : url;
};

export const request = async <T>(path: string, options: RequestOptions = {}): Promise<T> => {
  const { method = 'GET', body, query, timeoutMs = DEFAULT_TIMEOUT_MS, signal } = options;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  // Um abort externo (desmontagem de tela) também cancela a requisição.
  signal?.addEventListener('abort', () => controller.abort(), { once: true });

  let response: Response;
  try {
    response = await fetch(buildUrl(path, query), {
      method,
      headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
  } catch {
    throw new TrajettoNetworkError();
  } finally {
    clearTimeout(timer);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const text = await response.text();
  const payload = text ? safeParse(text) : null;

  if (!response.ok) {
    const envelope = payload as ApiErrorPayload | null;
    throw new TrajettoApiError(
      response.status,
      envelope?.error?.code ?? 'unknown',
      envelope?.error?.message ?? `Falha na requisição (HTTP ${response.status}).`,
      envelope?.error?.details
    );
  }

  return payload as T;
};

const safeParse = (text: string): unknown => {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
};

export const http = {
  get: <T>(path: string, query?: QueryParams) => request<T>(path, { query }),
  post: <T>(path: string, body?: unknown) => request<T>(path, { method: 'POST', body }),
  put: <T>(path: string, body?: unknown) => request<T>(path, { method: 'PUT', body }),
  patch: <T>(path: string, body?: unknown) => request<T>(path, { method: 'PATCH', body }),
  del: <T>(path: string) => request<T>(path, { method: 'DELETE' }),
};

export const isNetworkError = (err: unknown): err is TrajettoNetworkError =>
  err instanceof TrajettoNetworkError;

export const errorMessage = (err: unknown): string => {
  if (err instanceof TrajettoApiError) return err.message;
  if (err instanceof TrajettoNetworkError) return err.message;
  if (err instanceof Error) return err.message;
  return 'Erro desconhecido.';
};
