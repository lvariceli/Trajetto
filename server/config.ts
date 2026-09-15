/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Configuração central do backend Trajetto Driver.
 */

import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));

export const ROOT_DIR = path.resolve(here, '..');
export const SERVER_DIR = here;

/** Diretório onde vive o banco JSON e os arquivos de POD (foto/assinatura). */
export const DATA_DIR = process.env.TRAJETTO_DATA_DIR
  ? path.resolve(process.env.TRAJETTO_DATA_DIR)
  : path.join(SERVER_DIR, 'data', 'storage');

export const DB_FILE = path.join(DATA_DIR, 'trajetto-driver.json');
export const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');

export const PORT = Number(process.env.PORT || 8787);

/** Build estático do Vite, servido em produção pelo próprio Express. */
export const DIST_DIR = path.join(ROOT_DIR, 'dist');

export const IS_PRODUCTION = process.env.NODE_ENV === 'production';

/**
 * Identidade do motorista. O protótipo roda mono-usuário, mas todas as rotas
 * já resolvem o dono do dado via este header para facilitar multi-tenant depois.
 */
export const DRIVER_HEADER = 'x-trajetto-driver';
export const DEFAULT_DRIVER_ID = 'driver-me';

/** Limite de payload — fotos de comprovante chegam como data URL base64. */
export const JSON_BODY_LIMIT = '12mb';
