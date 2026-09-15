/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Otimizador pré-saída (VRP de veículo único com janelas de atendimento).
 *
 * Estratégia em três passos, barata o bastante para rodar a cada toque do
 * motorista e boa o bastante para romaneios de 10 a 80 paradas:
 *   1. vizinho mais próximo a partir da origem, gerando uma sequência inicial;
 *   2. refino 2-opt, que desfaz os cruzamentos típicos de rota desordenada;
 *   3. reordenação por janela de horário, porque chegar antes na casa certa não
 *      adianta se o comércio abre às 09:00 — o custo de esperar é maior que o
 *      km economizado.
 */

import type { DriverCustomRoute, DriverDeliveryStop, DriverOptimizationResult } from '../types';
import { computeFuel } from './calc';
import {
  AVG_URBAN_SPEED_KMH,
  SERVICE_MINUTES_PER_STOP,
  geocodeAddress,
  pathDistanceKm,
  roadKm,
  type LatLng,
} from './geo';

/** Converte "08:30 - 10:00" ou "Manhã (09:00 - 12:00)" em minutos de abertura. */
const parseWindowStart = (window?: string): number => {
  if (!window) return 0;
  const match = window.match(/(\d{1,2}):(\d{2})/);
  if (!match) {
    const lower = window.toLowerCase();
    if (lower.includes('manh')) return 9 * 60;
    if (lower.includes('tarde')) return 13 * 60;
    if (lower.includes('noite')) return 18 * 60;
    return 0;
  }
  return Number(match[1]) * 60 + Number(match[2]);
};

/** Fim da janela, quando declarado ("08:30 - 10:00" → 600). */
const parseWindowEnd = (window?: string): number => {
  if (!window) return 24 * 60;
  const matches = [...window.matchAll(/(\d{1,2}):(\d{2})/g)];
  if (matches.length < 2) return 24 * 60;
  const last = matches[matches.length - 1];
  return Number(last[1]) * 60 + Number(last[2]);
};

interface Node {
  stop: DriverDeliveryStop;
  coords: LatLng;
  windowStart: number;
  windowEnd: number;
}

const toNodes = (stops: DriverDeliveryStop[]): Node[] =>
  stops.map((stop) => ({
    stop,
    coords: stop.deliveryCoords ?? geocodeAddress(stop.address),
    windowStart: parseWindowStart(stop.window),
    windowEnd: parseWindowEnd(stop.window),
  }));

const totalDistance = (origin: LatLng, nodes: Node[], back?: LatLng): number =>
  pathDistanceKm(
    origin,
    nodes.map((n) => n.coords),
    back
  );

/** Passo 1: vizinho mais próximo. */
const nearestNeighbor = (origin: LatLng, nodes: Node[]): Node[] => {
  const remaining = [...nodes];
  const ordered: Node[] = [];
  let cursor = origin;

  while (remaining.length > 0) {
    let bestIndex = 0;
    let bestCost = Number.POSITIVE_INFINITY;
    for (let i = 0; i < remaining.length; i += 1) {
      const cost = roadKm(cursor, remaining[i].coords);
      if (cost < bestCost) {
        bestCost = cost;
        bestIndex = i;
      }
    }
    const [next] = remaining.splice(bestIndex, 1);
    ordered.push(next);
    cursor = next.coords;
  }

  return ordered;
};

/** Passo 2: 2-opt clássico, limitado por iterações para não travar o celular. */
const twoOpt = (origin: LatLng, nodes: Node[], back?: LatLng): Node[] => {
  if (nodes.length < 4) return nodes;

  let best = [...nodes];
  let bestDistance = totalDistance(origin, best, back);
  let improved = true;
  let guard = 0;
  const maxPasses = 40;

  while (improved && guard < maxPasses) {
    improved = false;
    guard += 1;

    for (let i = 0; i < best.length - 1; i += 1) {
      for (let k = i + 1; k < best.length; k += 1) {
        const candidate = [
          ...best.slice(0, i),
          ...best.slice(i, k + 1).reverse(),
          ...best.slice(k + 1),
        ];
        const candidateDistance = totalDistance(origin, candidate, back);
        if (candidateDistance < bestDistance - 0.01) {
          best = candidate;
          bestDistance = candidateDistance;
          improved = true;
        }
      }
    }
  }

  return best;
};

/**
 * Passo 3: respeita janelas comerciais.
 *
 * Ordena por "grupo de janela" (paradas que fecham cedo primeiro) e, dentro de
 * cada grupo, preserva a ordem geográfica já otimizada. Evita o padrão clássico
 * de voltar ao mesmo bairro à tarde porque a loja estava fechada de manhã.
 */
const respectWindows = (nodes: Node[]): Node[] => {
  const bucket = (node: Node): number => {
    if (node.windowEnd <= 12 * 60) return 0; // fecha antes do almoço
    if (node.windowEnd <= 15 * 60) return 1;
    if (node.windowStart >= 14 * 60) return 3; // só abre à tarde
    return 2;
  };

  return nodes
    .map((node, index) => ({ node, index, bucket: bucket(node) }))
    .sort((a, b) => (a.bucket === b.bucket ? a.index - b.index : a.bucket - b.bucket))
    .map((entry) => entry.node);
};

export interface OptimizeOptions {
  /** Retornar ao ponto de origem ao final (fecha o ciclo). */
  returnToOrigin?: boolean;
  /** Mantém paradas já entregues/insucesso congeladas no início da sequência. */
  keepClosedStopsFirst?: boolean;
}

/**
 * Calcula a sequência ótima de uma rota e devolve o ganho estimado.
 * Não altera a rota — quem persiste é o chamador (rota `POST /optimize`).
 */
export const optimizeRoute = (
  route: DriverCustomRoute,
  options: OptimizeOptions = {}
): DriverOptimizationResult => {
  const { returnToOrigin = false, keepClosedStopsFirst = true } = options;

  const origin = geocodeAddress(route.originAddress);
  const back = returnToOrigin
    ? geocodeAddress(route.returnAddress || route.originAddress)
    : undefined;

  // Paradas já fechadas não podem ser reordenadas — o dia já aconteceu nelas.
  const closed = keepClosedStopsFirst
    ? route.stops.filter((s) => s.status === 'entregue' || s.status === 'insucesso')
    : [];
  const openStops = route.stops.filter((s) => !closed.includes(s));

  const nodes = toNodes(openStops);
  const originalDistanceKm = totalDistance(origin, toNodes(route.stops), back);

  const notes: string[] = [];

  if (nodes.length < 2) {
    return {
      routeId: route.id,
      order: route.stops.map((s) => s.id),
      originalDistanceKm: round(originalDistanceKm),
      optimizedDistanceKm: round(originalDistanceKm),
      savedDistanceKm: 0,
      savedPercent: 0,
      savedFuelCostBrl: 0,
      savedTimeMin: 0,
      savedLiters: 0,
      notes: ['Rota com menos de duas paradas abertas: nada a reordenar.'],
    };
  }

  const geographic = twoOpt(origin, nearestNeighbor(origin, nodes), back);
  const sequenced = respectWindows(geographic);

  const optimizedDistanceKm = totalDistance(origin, sequenced, back);
  const savedDistanceKm = Math.max(0, originalDistanceKm - optimizedDistanceKm);
  const savedPercent = originalDistanceKm > 0 ? (savedDistanceKm / originalDistanceKm) * 100 : 0;

  const fuel = computeFuel(route);
  const savedLiters = fuel.kmPerLiter > 0 ? savedDistanceKm / fuel.kmPerLiter : 0;
  const savedTimeMin = (savedDistanceKm / AVG_URBAN_SPEED_KMH) * 60;

  const morningFirst = sequenced.filter((n) => n.windowEnd <= 12 * 60).length;
  if (morningFirst > 0) {
    notes.push(
      `${morningFirst} parada(s) com fechamento antes do meio-dia foram antecipadas na sequência.`
    );
  }
  if (savedPercent >= 5) {
    notes.push(
      `Sequência reordenada elimina ${savedDistanceKm.toFixed(1)} km de retorno desnecessário.`
    );
  } else {
    notes.push('A sequência atual já está próxima do ótimo — ganho marginal.');
  }
  notes.push(
    `Duração estimada: ${Math.round(
      (optimizedDistanceKm / AVG_URBAN_SPEED_KMH) * 60 + sequenced.length * SERVICE_MINUTES_PER_STOP
    )} min incluindo ${SERVICE_MINUTES_PER_STOP} min por parada.`
  );

  return {
    routeId: route.id,
    order: [...closed.map((s) => s.id), ...sequenced.map((n) => n.stop.id)],
    originalDistanceKm: round(originalDistanceKm),
    optimizedDistanceKm: round(optimizedDistanceKm),
    savedDistanceKm: round(savedDistanceKm),
    savedPercent: Math.round(savedPercent * 10) / 10,
    savedFuelCostBrl: round(savedLiters * fuel.pricePerLiter),
    savedTimeMin: Math.round(savedTimeMin),
    savedLiters: round(savedLiters),
    notes,
  };
};

/** Estimativa de distância e duração de uma lista de paradas, sem otimizar. */
export const estimateRouteMetrics = (
  originAddress: string,
  stops: DriverDeliveryStop[],
  returnAddress?: string
): { totalDistanceKm: number; estimatedTimeMin: number } => {
  const origin = geocodeAddress(originAddress);
  const back = returnAddress ? geocodeAddress(returnAddress) : undefined;
  const distance = totalDistance(origin, toNodes(stops), back);
  return {
    totalDistanceKm: round(distance),
    estimatedTimeMin: Math.round(
      (distance / AVG_URBAN_SPEED_KMH) * 60 + stops.length * SERVICE_MINUTES_PER_STOP
    ),
  };
};

const round = (value: number): number => Math.round(value * 100) / 100;
