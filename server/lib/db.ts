/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Esquema persistido do Trajetto Driver e semente inicial.
 *
 * O protótipo nasce com a operação do motorista já povoada (rotas do dia,
 * histórico, despesas e transportadoras parceiras) para que qualquer tela abra
 * com dado real na primeira execução, sem precisar cadastrar nada.
 */

import {
  INITIAL_DRIVER_CARRIERS,
  INITIAL_DRIVER_EXPENSES,
  INITIAL_DRIVER_INCOMES,
  INITIAL_DRIVER_MAINTENANCES,
  INITIAL_DRIVER_PROFILE,
  INITIAL_DRIVER_ROUTES,
} from '../../src/constants/assets.ts';
import type {
  DriverCustomRoute,
  DriverExpense,
  DriverIncome,
  DriverPartnerCarrier,
  DriverProfileConfig,
  DriverProofOfDelivery,
  DriverVehicleMaintenance,
} from '../../src/types.ts';
import { DB_FILE } from '../config.ts';
import { JsonStore } from './store.ts';
import { nowIso } from './ids.ts';

export const SCHEMA_VERSION = 1;

/** Tudo que pertence a um motorista. Multi-tenant fica pronto por construção. */
export interface DriverWorkspace {
  id: string;
  profile: DriverProfileConfig;
  carriers: DriverPartnerCarrier[];
  routes: DriverCustomRoute[];
  expenses: DriverExpense[];
  incomes: DriverIncome[];
  maintenances: DriverVehicleMaintenance[];
  proofs: DriverProofOfDelivery[];
  activeRouteId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface DriverDatabase {
  schemaVersion: number;
  workspaces: Record<string, DriverWorkspace>;
}

/** Datas ISO para o histórico: o seed usa rótulos ("Hoje", "Ontem"). */
const isoDaysAgo = (days: number): string => {
  const d = new Date();
  d.setDate(d.getDate() - days);
  const offset = d.getTimezoneOffset() * 60_000;
  return new Date(d.getTime() - offset).toISOString().slice(0, 10);
};

/** Completa campos que o seed estático não traz (dateIso, carimbos, cubagem). */
const hydrateRoute = (route: DriverCustomRoute, index: number): DriverCustomRoute => {
  const dateIso =
    route.dateIso ??
    (route.date === 'Hoje'
      ? isoDaysAgo(0)
      : route.date === 'Ontem'
        ? isoDaysAgo(1)
        : isoDaysAgo(index + 1));

  return {
    ...route,
    dateIso,
    createdAt: route.createdAt ?? nowIso(),
    updatedAt: route.updatedAt ?? nowIso(),
    stops: route.stops.map((stop, i) => ({
      ...stop,
      seq: stop.seq ?? i + 1,
      attemptsCount: stop.attemptsCount ?? (stop.status === 'insucesso' ? 1 : 0),
      completedDate: stop.completedDate ?? (stop.completedAt ? dateIso : undefined),
    })),
  };
};

/**
 * O seed estático de despesas e recebimentos usa rótulos humanos ("Hoje,
 * 07:45", "Anteontem"). O banco precisa de data ISO para filtrar por período,
 * então normalizamos aqui e preservamos o horário em `createdAt`.
 */
const RELATIVE_DAYS: Record<string, number> = {
  hoje: 0,
  ontem: 1,
  anteontem: 2,
};

const normalizeDate = (label: string): { date: string; createdAt: string } => {
  const raw = (label ?? '').trim();

  // Já vem em ISO (YYYY-MM-DD)?
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    return { date: raw, createdAt: `${raw}T12:00:00.000Z` };
  }

  // Formato brasileiro DD/MM/AAAA.
  const br = raw.match(/^(\d{2})\/(\d{2})\/(\d{4})/);
  if (br) {
    const iso = `${br[3]}-${br[2]}-${br[1]}`;
    return { date: iso, createdAt: `${iso}T12:00:00.000Z` };
  }

  const [dayLabel, timeLabel] = raw.split(',').map((part) => part.trim());
  const offset = RELATIVE_DAYS[dayLabel?.toLowerCase() ?? ''] ?? 0;
  const date = isoDaysAgo(offset);
  const time = timeLabel?.match(/^(\d{2}):(\d{2})/)?.[0] ?? '12:00';
  return { date, createdAt: `${date}T${time}:00.000Z` };
};

export const createSeed = (driverId: string): DriverWorkspace => {
  const routes = INITIAL_DRIVER_ROUTES.map(hydrateRoute);
  const active =
    routes.find((r) => r.status === 'em_andamento') ??
    routes.find((r) => r.status === 'planejando') ??
    routes[0];

  return {
    id: driverId,
    profile: { ...INITIAL_DRIVER_PROFILE },
    carriers: INITIAL_DRIVER_CARRIERS.map((c) => ({ ...c })),
    routes,
    expenses: INITIAL_DRIVER_EXPENSES.map((e) => ({ ...e, ...normalizeDate(e.date) })),
    incomes: INITIAL_DRIVER_INCOMES.map((i) => ({
      ...i,
      ...normalizeDate(i.date),
      referenceRouteId: i.referenceRouteId ?? active?.id,
    })),
    maintenances: INITIAL_DRIVER_MAINTENANCES.map((m) => ({ ...m })),
    proofs: [],
    activeRouteId: active?.id ?? null,
    createdAt: nowIso(),
    updatedAt: nowIso(),
  };
};

export const db = new JsonStore<DriverDatabase>({
  file: DB_FILE,
  seed: () => ({ schemaVersion: SCHEMA_VERSION, workspaces: {} }),
  migrate: (raw) => {
    const parsed = raw as Partial<DriverDatabase>;
    return {
      schemaVersion: SCHEMA_VERSION,
      workspaces: parsed.workspaces ?? {},
    };
  },
});

/** Devolve (criando na primeira visita) o workspace do motorista da requisição. */
export const getWorkspace = async (driverId: string): Promise<DriverWorkspace> => {
  const state = await db.read();
  if (state.workspaces[driverId]) return state.workspaces[driverId];
  // Primeira visita: cria o workspace semeado dentro de uma transação.
  return db.mutate((s) => {
    if (!s.workspaces[driverId]) {
      s.workspaces[driverId] = createSeed(driverId);
    }
    return s.workspaces[driverId];
  });
};

/** Executa uma transação sobre o workspace, marcando `updatedAt`. */
export const mutateWorkspace = async <R>(
  driverId: string,
  fn: (workspace: DriverWorkspace) => R | Promise<R>
): Promise<R> =>
  db.mutate(async (state) => {
    if (!state.workspaces[driverId]) {
      state.workspaces[driverId] = createSeed(driverId);
    }
    const workspace = state.workspaces[driverId];
    const result = await fn(workspace);
    workspace.updatedAt = nowIso();
    return result;
  });

/** Restaura o workspace para a semente — usado pelo botão de reset do app. */
export const resetWorkspace = async (driverId: string): Promise<DriverWorkspace> =>
  db.mutate((state) => {
    state.workspaces[driverId] = createSeed(driverId);
    return state.workspaces[driverId];
  });
