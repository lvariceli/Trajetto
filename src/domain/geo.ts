/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Geometria de rota para o protótipo.
 *
 * O Trajetto ainda não consome um provedor de geocodificação pago. Para que o
 * otimizador produza números coerentes — e sobretudo *estáveis* entre execuções
 * e entre servidor e cliente — derivamos a coordenada de cada endereço de forma
 * determinística: âncoras reais para bairros conhecidos da Grande São Paulo e,
 * fora delas, um deslocamento pseudoaleatório semeado pelo texto do endereço.
 *
 * Trocar por Google/Mapbox depois significa substituir apenas `geocodeAddress`.
 */

export interface LatLng {
  lat: number;
  lng: number;
}

/** Âncoras aproximadas de bairros/municípios recorrentes nas rotas. */
const ANCHORS: Array<[string, LatLng]> = [
  ['moema', { lat: -23.6018, lng: -46.6628 }],
  ['ibirapuera', { lat: -23.5874, lng: -46.6576 }],
  ['indianopolis', { lat: -23.6086, lng: -46.6601 }],
  ['vila mariana', { lat: -23.5895, lng: -46.6343 }],
  ['jabaquara', { lat: -23.6464, lng: -46.6415 }],
  ['mirandopolis', { lat: -23.6135, lng: -46.6383 }],
  ['santo amaro', { lat: -23.6543, lng: -46.7088 }],
  ['chacara santo antonio', { lat: -23.6321, lng: -46.7003 }],
  ['brooklin', { lat: -23.6155, lng: -46.6936 }],
  ['itaim bibi', { lat: -23.5852, lng: -46.6784 }],
  ['pinheiros', { lat: -23.5646, lng: -46.7009 }],
  ['vila olimpia', { lat: -23.5955, lng: -46.6866 }],
  ['morumbi', { lat: -23.6006, lng: -46.7219 }],
  ['butanta', { lat: -23.5715, lng: -46.7189 }],
  ['lapa', { lat: -23.5223, lng: -46.7047 }],
  ['barra funda', { lat: -23.5254, lng: -46.6647 }],
  ['perdizes', { lat: -23.5375, lng: -46.6772 }],
  ['pacaembu', { lat: -23.5376, lng: -46.6631 }],
  ['higienopolis', { lat: -23.5453, lng: -46.6567 }],
  ['consolacao', { lat: -23.5533, lng: -46.6606 }],
  ['bela vista', { lat: -23.5613, lng: -46.6444 }],
  ['liberdade', { lat: -23.5587, lng: -46.6351 }],
  ['se', { lat: -23.5505, lng: -46.6333 }],
  ['mooca', { lat: -23.5556, lng: -46.5984 }],
  ['tatuape', { lat: -23.5401, lng: -46.5766 }],
  ['penha', { lat: -23.5277, lng: -46.5424 }],
  ['santana', { lat: -23.5027, lng: -46.6252 }],
  ['tucuruvi', { lat: -23.4798, lng: -46.6027 }],
  ['vila guilherme', { lat: -23.5094, lng: -46.6046 }],
  ['casa verde', { lat: -23.5076, lng: -46.6626 }],
  ['freguesia do o', { lat: -23.4948, lng: -46.6884 }],
  ['pirituba', { lat: -23.4879, lng: -46.7256 }],
  ['osasco', { lat: -23.5329, lng: -46.7918 }],
  ['barueri', { lat: -23.5107, lng: -46.8761 }],
  ['tambore', { lat: -23.5015, lng: -46.8318 }],
  ['alphaville', { lat: -23.4952, lng: -46.8514 }],
  ['santana de parnaiba', { lat: -23.4438, lng: -46.9179 }],
  ['cajamar', { lat: -23.3556, lng: -46.8767 }],
  ['guarulhos', { lat: -23.4543, lng: -46.5337 }],
  ['sao bernardo', { lat: -23.6939, lng: -46.5649 }],
  ['santo andre', { lat: -23.6639, lng: -46.5383 }],
  ['diadema', { lat: -23.6861, lng: -46.6231 }],
  ['taboao', { lat: -23.6259, lng: -46.7916 }],
  ['campo limpo', { lat: -23.6485, lng: -46.7583 }],
  ['capao redondo', { lat: -23.6672, lng: -46.7672 }],
  ['interlagos', { lat: -23.6989, lng: -46.6786 }],
  ['sao mateus', { lat: -23.6003, lng: -46.4739 }],
  ['itaquera', { lat: -23.5405, lng: -46.4611 }],
  ['sao miguel', { lat: -23.4966, lng: -46.4443 }],
];

/** Centro geográfico usado quando nenhuma âncora casa com o endereço. */
const FALLBACK_CENTER: LatLng = { lat: -23.5733, lng: -46.6417 };

const normalize = (value: string): string =>
  value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

/** FNV-1a — hash estável, idêntico em Node e no navegador. */
const hash32 = (value: string): number => {
  let h = 0x811c9dc5;
  for (let i = 0; i < value.length; i += 1) {
    h ^= value.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
};

/** Ruído em [-1, 1) derivado da semente, para espalhar pontos na mesma âncora. */
const seededOffset = (seed: string): [number, number] => {
  const h = hash32(seed);
  const a = ((h & 0xffff) / 0xffff) * 2 - 1;
  const b = (((h >>> 16) & 0xffff) / 0xffff) * 2 - 1;
  return [a, b];
};

export const geocodeAddress = (address: string): LatLng => {
  const key = normalize(address || '');
  const anchor = ANCHORS.find(([name]) => key.includes(name));
  const base = anchor ? anchor[1] : FALLBACK_CENTER;
  // Âncora conhecida: dispersão de ~1,5 km. Desconhecida: ~9 km sobre o centro.
  const spread = anchor ? 0.014 : 0.08;
  const [dx, dy] = seededOffset(key || 'sem-endereco');
  return {
    lat: Number((base.lat + dx * spread).toFixed(6)),
    lng: Number((base.lng + dy * spread).toFixed(6)),
  };
};

const EARTH_RADIUS_KM = 6371;
const toRad = (deg: number) => (deg * Math.PI) / 180;

export const haversineKm = (a: LatLng, b: LatLng): number => {
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.sin(dLng / 2) ** 2 * Math.cos(lat1) * Math.cos(lat2);
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(h));
};

/**
 * Fator de tortuosidade urbana: a malha viária de São Paulo custa ~35% a mais
 * que a linha reta entre dois pontos. Converte haversine em km rodado plausível.
 */
export const URBAN_DETOUR_FACTOR = 1.35;

export const roadKm = (a: LatLng, b: LatLng): number =>
  haversineKm(a, b) * URBAN_DETOUR_FACTOR;

/** Km total percorridos ao visitar os pontos na ordem dada, saindo da origem. */
export const pathDistanceKm = (origin: LatLng, points: LatLng[], returnTo?: LatLng): number => {
  let total = 0;
  let cursor = origin;
  for (const point of points) {
    total += roadKm(cursor, point);
    cursor = point;
  }
  if (returnTo) total += roadKm(cursor, returnTo);
  return Number(total.toFixed(2));
};

/** Velocidade média urbana por período, usada para estimar duração da rota. */
export const AVG_URBAN_SPEED_KMH = 24;
/** Minutos parados por entrega (estacionar, entregar, colher assinatura). */
export const SERVICE_MINUTES_PER_STOP = 6;
