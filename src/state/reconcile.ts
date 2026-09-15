/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Reconciliador de estado → operações REST.
 *
 * As telas do Trajetto conversam com o app substituindo listas inteiras
 * (`onUpdateDriverRoutes(novasRotas)`). Em vez de reescrever todas elas, o
 * provider compara o estado anterior com o novo e traduz a diferença em
 * operações granulares — criar rota, adicionar parada, baixar entrega, excluir
 * despesa.
 *
 * As operações são *dados*, não funções: assim a fila offline pode ser gravada
 * no armazenamento local e reenviada depois de um recarregamento, que é o caso
 * real de um entregador que baixou pacotes em um subsolo sem sinal.
 */

import type { HttpMethod } from '../api/http';
import type {
  DriverCustomRoute,
  DriverDeliveryStop,
  DriverExpense,
  DriverIncome,
} from '../types';

export interface PendingOp {
  id: string;
  /** Texto curto exibido no indicador de sincronização. */
  label: string;
  method: HttpMethod;
  path: string;
  body?: unknown;
  createdAt: string;
  attempts: number;
}

let opCounter = 0;
const op = (label: string, method: HttpMethod, path: string, body?: unknown): PendingOp => ({
  id: `op-${Date.now().toString(36)}-${(opCounter += 1)}`,
  label,
  method,
  path,
  body,
  createdAt: new Date().toISOString(),
  attempts: 0,
});

const byId = <T extends { id: string }>(items: T[]): Map<string, T> =>
  new Map(items.map((item) => [item.id, item]));

const STOP_EDITABLE_FIELDS: Array<keyof DriverDeliveryStop> = [
  'clientName',
  'address',
  'phone',
  'orderNumber',
  'packagesCount',
  'weightKg',
  'volumeM3',
  'window',
  'expectedEarnings',
  'carrierId',
  'carrierName',
  'notes',
];

const ROUTE_EDITABLE_FIELDS: Array<keyof DriverCustomRoute> = [
  'name',
  'date',
  'dateIso',
  'originAddress',
  'returnAddress',
  'vehicleType',
  'dailyBaseEarnings',
  'companyName',
  'carrierId',
  'fixedFeePerDelivery',
  'estimatedTolls',
  'fuelPricePerLiter',
  'vehicleKmPerLiter',
  'estimatedOtherCosts',
];

const pickChanged = <T extends object>(
  prev: T,
  next: T,
  fields: Array<keyof T>
): Partial<T> | null => {
  const patch: Partial<T> = {};
  let dirty = false;
  for (const field of fields) {
    if (next[field] !== prev[field] && next[field] !== undefined) {
      patch[field] = next[field];
      dirty = true;
    }
  }
  return dirty ? patch : null;
};

/** Motivos livres digitados na tela viram um motivo aceito pela API. */
const FAILURE_MAP: Array<[RegExp, string]> = [
  [/ausente/i, 'Destinatário Ausente'],
  [/endere|incorret/i, 'Endereço Incorreto'],
  [/recus/i, 'Recusa de Mercadoria'],
  [/risco/i, 'Local de Risco'],
  [/fechad/i, 'Estabelecimento Fechado'],
  [/avaria|dano/i, 'Avaria no Produto'],
];

export const normalizeFailureReason = (reason?: string): string => {
  if (!reason) return 'Outro';
  const match = FAILURE_MAP.find(([pattern]) => pattern.test(reason));
  return match ? match[1] : 'Outro';
};

const reconcileStops = (
  routeId: string,
  prev: DriverDeliveryStop[],
  next: DriverDeliveryStop[]
): PendingOp[] => {
  const ops: PendingOp[] = [];
  const prevMap = byId(prev);
  const nextMap = byId(next);

  const created = next.filter((stop) => !prevMap.has(stop.id));
  if (created.length > 0) {
    ops.push(
      op(`Adicionar ${created.length} parada(s)`, 'POST', `/routes/${routeId}/stops`, {
        stops: created,
      })
    );
  }

  for (const stop of prev) {
    if (!nextMap.has(stop.id)) {
      ops.push(
        op(
          `Remover parada ${stop.orderNumber || stop.clientName}`,
          'DELETE',
          `/routes/${routeId}/stops/${stop.id}`
        )
      );
    }
  }

  for (const stop of next) {
    const before = prevMap.get(stop.id);
    if (!before) continue;

    // Mudança de status vira uma intenção de negócio, não um PATCH cru: só
    // assim o servidor emite o comprovante e conta a tentativa de entrega.
    if (before.status !== stop.status) {
      const base = `/routes/${routeId}/stops/${stop.id}`;
      if (stop.status === 'entregue') {
        ops.push(
          op(`Baixar entrega ${stop.clientName}`, 'POST', `${base}/deliver`, {
            receiverName: stop.receiverName || stop.clientName,
            receiverDoc: stop.receiverDoc,
            receiverRelation: stop.receiverRelation,
            proofPhoto: stop.proofPhoto?.startsWith('data:') ? stop.proofPhoto : undefined,
            signatureData: stop.signatureData?.startsWith('data:') ? stop.signatureData : undefined,
            lat: stop.deliveryCoords?.lat,
            lng: stop.deliveryCoords?.lng,
          })
        );
      } else if (stop.status === 'insucesso') {
        ops.push(
          op(`Registrar insucesso ${stop.clientName}`, 'POST', `${base}/fail`, {
            failureReason: normalizeFailureReason(stop.failureReason),
            failureNotes: stop.failureNotes ?? stop.failureReason,
            rescheduledFor: stop.rescheduledFor,
          })
        );
      } else if (before.status === 'entregue' || before.status === 'insucesso') {
        ops.push(op(`Reabrir parada ${stop.clientName}`, 'POST', `${base}/reopen`, {}));
      } else {
        ops.push(
          op(`Atualizar parada ${stop.clientName}`, 'PATCH', base, { status: stop.status })
        );
      }
      continue;
    }

    const patch = pickChanged(before, stop, STOP_EDITABLE_FIELDS);
    if (patch) {
      ops.push(
        op(`Editar parada ${stop.clientName}`, 'PATCH', `/routes/${routeId}/stops/${stop.id}`, patch)
      );
    }
  }

  // Reordenação manual: mesma composição, sequência diferente.
  const sameSet = prev.length === next.length && prev.every((stop) => nextMap.has(stop.id));
  if (sameSet && prev.some((stop, index) => next[index]?.id !== stop.id)) {
    ops.push(
      op('Reordenar sequência de paradas', 'PUT', `/routes/${routeId}/stops/sequence`, {
        order: next.map((stop) => stop.id),
      })
    );
  }

  return ops;
};

export const reconcileRoutes = (
  prev: DriverCustomRoute[],
  next: DriverCustomRoute[]
): PendingOp[] => {
  const ops: PendingOp[] = [];
  const prevMap = byId(prev);
  const nextMap = byId(next);

  for (const route of next) {
    if (!prevMap.has(route.id)) {
      ops.push(op(`Criar rota ${route.name}`, 'POST', '/routes', route));
    }
  }

  for (const route of prev) {
    if (!nextMap.has(route.id)) {
      ops.push(op(`Excluir rota ${route.name}`, 'DELETE', `/routes/${route.id}`));
    }
  }

  for (const route of next) {
    const before = prevMap.get(route.id);
    if (!before) continue;

    if (before.status !== route.status) {
      if (route.status === 'finalizada') {
        ops.push(op(`Finalizar rota ${route.name}`, 'POST', `/routes/${route.id}/finish`, {}));
      } else if (route.status === 'em_andamento') {
        ops.push(op(`Iniciar rota ${route.name}`, 'POST', `/routes/${route.id}/start`, {}));
      } else {
        ops.push(
          op(`Atualizar rota ${route.name}`, 'PATCH', `/routes/${route.id}`, {
            status: route.status,
          })
        );
      }
    }

    const patch = pickChanged(before, route, ROUTE_EDITABLE_FIELDS);
    if (patch) {
      ops.push(op(`Editar rota ${route.name}`, 'PATCH', `/routes/${route.id}`, patch));
    }

    ops.push(...reconcileStops(route.id, before.stops, route.stops));
  }

  return ops;
};

/** Reconciliação genérica para listas simples (despesas e recebimentos). */
const reconcileSimpleList = <T extends { id: string }>(
  prev: T[],
  next: T[],
  config: {
    resource: string;
    fields: Array<keyof T>;
    describe: (item: T) => string;
  }
): PendingOp[] => {
  const ops: PendingOp[] = [];
  const prevMap = byId(prev);
  const nextMap = byId(next);

  for (const item of next) {
    if (!prevMap.has(item.id)) {
      ops.push(op(`Criar ${config.describe(item)}`, 'POST', `/${config.resource}`, item));
    }
  }
  for (const item of prev) {
    if (!nextMap.has(item.id)) {
      ops.push(
        op(`Excluir ${config.describe(item)}`, 'DELETE', `/${config.resource}/${item.id}`)
      );
    }
  }
  for (const item of next) {
    const before = prevMap.get(item.id);
    if (!before) continue;
    const patch = pickChanged(before, item, config.fields);
    if (patch) {
      ops.push(
        op(`Editar ${config.describe(item)}`, 'PATCH', `/${config.resource}/${item.id}`, patch)
      );
    }
  }
  return ops;
};

export const reconcileExpenses = (prev: DriverExpense[], next: DriverExpense[]): PendingOp[] =>
  reconcileSimpleList(prev, next, {
    resource: 'expenses',
    fields: [
      'date',
      'category',
      'description',
      'amount',
      'fuelType',
      'liters',
      'pricePerLiter',
      'odometerKm',
      'receiptNote',
      'routeId',
    ],
    describe: (expense) => `despesa "${expense.description}"`,
  });

export const reconcileIncomes = (prev: DriverIncome[], next: DriverIncome[]): PendingOp[] =>
  reconcileSimpleList(prev, next, {
    resource: 'incomes',
    fields: [
      'date',
      'description',
      'category',
      'amount',
      'status',
      'paymentMethod',
      'payerName',
      'expectedDate',
    ],
    describe: (income) => `recebimento "${income.description}"`,
  });
