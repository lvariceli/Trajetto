/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Armazenamento das mídias de comprovante (foto da entrega, assinatura e
 * cupons fiscais). O app envia data URL base64 — formato que a câmera do
 * celular e o canvas de assinatura produzem nativamente — e recebe de volta uma
 * URL servível, para que o estado React nunca carregue a imagem inteira.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { UPLOADS_DIR } from '../config.ts';
import { ApiError } from './http.ts';
import { newId } from './ids.ts';

const MIME_EXTENSIONS: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'application/pdf': 'pdf',
};

/** ~8 MB depois de decodificado — foto de celular cabe com folga. */
const MAX_BYTES = 8 * 1024 * 1024;

const DATA_URL = /^data:([a-z0-9.+/-]+);base64,(.+)$/i;

export interface StoredUpload {
  id: string;
  url: string;
  mimeType: string;
  sizeBytes: number;
}

/**
 * Persiste uma data URL no disco. Já vem gravada com o prefixo do tipo de
 * mídia (`pod`, `sig`, `rcp`) para facilitar a auditoria manual da pasta.
 */
export const storeDataUrl = async (dataUrl: string, prefix: string): Promise<StoredUpload> => {
  const match = DATA_URL.exec(dataUrl.trim());
  if (!match) {
    throw ApiError.badRequest(
      'Mídia inválida: envie uma data URL base64 (data:image/jpeg;base64,...).'
    );
  }

  const [, mimeType, payload] = match;
  const extension = MIME_EXTENSIONS[mimeType.toLowerCase()];
  if (!extension) {
    throw ApiError.badRequest(`Tipo de mídia não suportado: ${mimeType}.`, {
      supported: Object.keys(MIME_EXTENSIONS),
    });
  }

  const buffer = Buffer.from(payload, 'base64');
  if (buffer.byteLength === 0) {
    throw ApiError.badRequest('Mídia vazia.');
  }
  if (buffer.byteLength > MAX_BYTES) {
    throw ApiError.badRequest(
      `Mídia com ${(buffer.byteLength / 1024 / 1024).toFixed(1)} MB excede o limite de 8 MB.`
    );
  }

  const id = newId(prefix);
  const fileName = `${id}.${extension}`;
  await fs.mkdir(UPLOADS_DIR, { recursive: true });
  await fs.writeFile(path.join(UPLOADS_DIR, fileName), buffer);

  return {
    id,
    url: `/uploads/${fileName}`,
    mimeType,
    sizeBytes: buffer.byteLength,
  };
};

/**
 * Aceita tanto data URL (grava e devolve a URL) quanto uma URL já persistida
 * (devolve como está). Simplifica os handlers, que recebem os dois formatos
 * conforme o app esteja online ou repondo uma fila offline.
 */
export const resolveMedia = async (
  value: string | undefined,
  prefix: string
): Promise<string | undefined> => {
  if (!value) return undefined;
  if (value.startsWith('data:')) {
    const stored = await storeDataUrl(value, prefix);
    return stored.url;
  }
  return value;
};
