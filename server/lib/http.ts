/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Utilitários HTTP: envelope de erro, wrapper async e validação de payload.
 * Validação é feita à mão de propósito — o protótipo não adiciona dependências.
 */

import type { NextFunction, Request, RequestHandler, Response } from 'express';

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly details?: unknown
  ) {
    super(message);
    this.name = 'ApiError';
  }

  static badRequest(message: string, details?: unknown) {
    return new ApiError(400, 'bad_request', message, details);
  }

  static notFound(message: string) {
    return new ApiError(404, 'not_found', message);
  }

  static conflict(message: string, details?: unknown) {
    return new ApiError(409, 'conflict', message, details);
  }
}

/** Encaminha rejeições de handlers async para o middleware de erro do Express. */
export const asyncHandler =
  (fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>): RequestHandler =>
  (req, res, next) => {
    fn(req, res, next).catch(next);
  };

export const errorHandler = (
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void => {
  if (err instanceof ApiError) {
    res.status(err.status).json({
      error: { code: err.code, message: err.message, details: err.details ?? null },
    });
    return;
  }

  if (err instanceof SyntaxError && 'body' in err) {
    res.status(400).json({
      error: { code: 'invalid_json', message: 'Corpo da requisição não é um JSON válido.', details: null },
    });
    return;
  }

  console.error('[trajetto] erro não tratado:', err);
  res.status(500).json({
    error: {
      code: 'internal_error',
      message: 'Falha inesperada no servidor.',
      details: process.env.NODE_ENV === 'production' ? null : String(err),
    },
  });
};

/* --------------------------------- valida --------------------------------- */

type Body = Record<string, unknown>;

export const asBody = (value: unknown): Body => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw ApiError.badRequest('Esperado um objeto JSON no corpo da requisição.');
  }
  return value as Body;
};

export const str = (body: Body, field: string, opts: { required?: boolean; max?: number; fallback?: string } = {}): string | undefined => {
  const raw = body[field];
  if (raw === undefined || raw === null || raw === '') {
    if (opts.required) throw ApiError.badRequest(`Campo obrigatório ausente: "${field}".`);
    return opts.fallback;
  }
  if (typeof raw !== 'string') {
    throw ApiError.badRequest(`Campo "${field}" deve ser texto.`);
  }
  const value = raw.trim();
  if (opts.max && value.length > opts.max) {
    throw ApiError.badRequest(`Campo "${field}" excede ${opts.max} caracteres.`);
  }
  return value;
};

export const num = (body: Body, field: string, opts: { required?: boolean; min?: number; max?: number; fallback?: number } = {}): number | undefined => {
  const raw = body[field];
  if (raw === undefined || raw === null || raw === '') {
    if (opts.required) throw ApiError.badRequest(`Campo obrigatório ausente: "${field}".`);
    return opts.fallback;
  }
  const value = typeof raw === 'string' ? Number(raw.replace(',', '.')) : Number(raw);
  if (!Number.isFinite(value)) {
    throw ApiError.badRequest(`Campo "${field}" deve ser numérico.`);
  }
  if (opts.min !== undefined && value < opts.min) {
    throw ApiError.badRequest(`Campo "${field}" deve ser no mínimo ${opts.min}.`);
  }
  if (opts.max !== undefined && value > opts.max) {
    throw ApiError.badRequest(`Campo "${field}" deve ser no máximo ${opts.max}.`);
  }
  return value;
};

export const oneOf = <T extends string>(
  body: Body,
  field: string,
  allowed: readonly T[],
  opts: { required?: boolean; fallback?: T } = {}
): T | undefined => {
  const raw = body[field];
  if (raw === undefined || raw === null || raw === '') {
    if (opts.required) throw ApiError.badRequest(`Campo obrigatório ausente: "${field}".`);
    return opts.fallback;
  }
  if (typeof raw !== 'string' || !allowed.includes(raw as T)) {
    throw ApiError.badRequest(
      `Campo "${field}" deve ser um de: ${allowed.join(', ')}.`,
      { received: raw }
    );
  }
  return raw as T;
};

export const arr = (body: Body, field: string, opts: { required?: boolean } = {}): unknown[] => {
  const raw = body[field];
  if (raw === undefined || raw === null) {
    if (opts.required) throw ApiError.badRequest(`Campo obrigatório ausente: "${field}".`);
    return [];
  }
  if (!Array.isArray(raw)) {
    throw ApiError.badRequest(`Campo "${field}" deve ser uma lista.`);
  }
  return raw;
};

/** Aplica no alvo somente as chaves presentes no patch (semântica PATCH). */
export const applyPatch = <T extends object>(target: T, patch: Partial<T>): T => {
  for (const [key, value] of Object.entries(patch)) {
    if (value !== undefined) {
      (target as Record<string, unknown>)[key] = value;
    }
  }
  return target;
};
