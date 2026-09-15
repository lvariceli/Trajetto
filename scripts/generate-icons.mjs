/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Gera os ícones PNG do PWA sem depender de nenhuma biblioteca gráfica.
 *
 * O desenho é rasterizado à mão (fundo da marca + seta de trajeto em esmeralda)
 * e codificado em PNG com `zlib`, que já vem no Node. Rodar com:
 *   node scripts/generate-icons.mjs
 */

import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'icons');

const BACKGROUND = [11, 19, 38]; // --color-surface
const ACCENT = [78, 222, 163]; // --color-secondary
const ACCENT_DIM = [37, 99, 235]; // --color-primary-container

const crcTable = (() => {
  const table = new Int32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c;
  }
  return table;
})();

const crc32 = (buf) => {
  let c = 0xffffffff;
  for (const byte of buf) {
    c = crcTable[(c ^ byte) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
};

const chunk = (type, data) => {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const typeAndData = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(typeAndData));
  return Buffer.concat([length, typeAndData, crc]);
};

/** Codifica um buffer RGB (size × size) como PNG truecolor de 8 bits. */
const encodePng = (size, rgb) => {
  const stride = size * 3;
  const raw = Buffer.alloc((stride + 1) * size);
  for (let y = 0; y < size; y += 1) {
    raw[y * (stride + 1)] = 0; // filtro "None"
    rgb.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // profundidade
  ihdr[9] = 2; // truecolor
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
};

/**
 * Desenha o ícone: fundo da marca, um anel azul (a rota) e uma seta esmeralda
 * apontando adiante (o trajeto otimizado).
 */
const draw = (size) => {
  const rgb = Buffer.alloc(size * size * 3);
  const c = size / 2;
  const put = (x, y, color) => {
    const i = (y * size + x) * 3;
    rgb[i] = color[0];
    rgb[i + 1] = color[1];
    rgb[i + 2] = color[2];
  };

  const ringOuter = size * 0.4;
  const ringInner = size * 0.32;

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const dx = x - c;
      const dy = y - c;
      const dist = Math.hypot(dx, dy);

      let color = BACKGROUND;
      if (dist <= ringOuter && dist >= ringInner) {
        color = ACCENT_DIM;
      }

      // Seta: triângulo apontando para a direita, centralizado.
      const tx = (x - size * 0.36) / (size * 0.3);
      const ty = (y - c) / (size * 0.26);
      if (tx >= 0 && tx <= 1 && Math.abs(ty) <= 1 - tx) {
        color = ACCENT;
      }

      put(x, y, color);
    }
  }

  return encodePng(size, rgb);
};

mkdirSync(OUT_DIR, { recursive: true });
for (const size of [192, 512]) {
  writeFileSync(join(OUT_DIR, `icon-${size}.png`), draw(size));
  console.log(`[trajetto] ícone ${size}x${size} gerado`);
}
writeFileSync(join(OUT_DIR, 'apple-touch-icon.png'), draw(180));
console.log('[trajetto] apple-touch-icon gerado');
