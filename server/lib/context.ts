/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Request } from 'express';

import { DEFAULT_DRIVER_ID, DRIVER_HEADER } from '../config.ts';

/**
 * Resolve de quem é o dado da requisição.
 *
 * O protótipo é mono-usuário e cai no motorista padrão, mas todo handler já
 * passa por aqui: trocar isto por um token JWT verificado não exige tocar em
 * nenhuma rota.
 */
export const driverIdOf = (req: Request): string => {
  const header = req.header(DRIVER_HEADER);
  if (header && /^[a-zA-Z0-9_-]{1,64}$/.test(header)) {
    return header;
  }
  return DEFAULT_DRIVER_ID;
};
