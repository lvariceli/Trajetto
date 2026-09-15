/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { createHash, randomUUID } from 'node:crypto';

/** Id curto e legível em logs: `stop_lm3k9f2a`. */
export const newId = (prefix: string): string =>
  `${prefix}_${randomUUID().replace(/-/g, '').slice(0, 12)}`;

/**
 * Hash de autenticidade do comprovante de entrega. Encadeia os dados que o
 * motorista não controla depois do aceite (foto, assinatura, GPS e horário),
 * de modo que qualquer alteração posterior invalide o código exibido no POD.
 */
export const proofHash = (parts: Array<string | number | undefined>): string =>
  createHash('sha256')
    .update(parts.filter((p) => p !== undefined && p !== null).join('|'))
    .digest('hex')
    .slice(0, 32)
    .toUpperCase();

export const nowIso = (): string => new Date().toISOString();

/** Data local em `YYYY-MM-DD` (o app opera em fuso do motorista, não UTC). */
export const todayIso = (date = new Date()): string => {
  const offset = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 10);
};

/** Hora local `HH:MM`, usada como carimbo de baixa de entrega. */
export const nowTime = (date = new Date()): string =>
  `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
