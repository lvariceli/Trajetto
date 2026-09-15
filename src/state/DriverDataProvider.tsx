/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Estado central do Trajetto Driver.
 *
 * O provider é a ponte entre as telas e a API. Ele mantém o estado otimista na
 * memória (a tela responde na hora, mesmo sem sinal), grava uma cópia local
 * para o app abrir offline e enfileira as mutações para envio. Quando a
 * conexão volta, a fila é drenada em ordem e o estado é ressincronizado com o
 * servidor, que é a fonte da verdade para distâncias, comprovantes e dinheiro.
 */

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import * as api from '../api/driverApi';
import { errorMessage, isNetworkError, request } from '../api/http';
import {
  INITIAL_DRIVER_CARRIERS,
  INITIAL_DRIVER_EXPENSES,
  INITIAL_DRIVER_INCOMES,
  INITIAL_DRIVER_MAINTENANCES,
  INITIAL_DRIVER_PROFILE,
  INITIAL_DRIVER_ROUTES,
} from '../constants/assets';
import type {
  DriverCustomRoute,
  DriverExpense,
  DriverIncome,
  DriverOptimizationResult,
  DriverPartnerCarrier,
  DriverProfileConfig,
  DriverProofOfDelivery,
  DriverSyncState,
  DriverVehicleMaintenance,
} from '../types';
import { reconcileExpenses, reconcileIncomes, reconcileRoutes, type PendingOp } from './reconcile';

const CACHE_KEY = 'trajetto_driver_cache_v1';
const QUEUE_KEY = 'trajetto_driver_queue_v1';

interface DriverSnapshot {
  profile: DriverProfileConfig;
  carriers: DriverPartnerCarrier[];
  routes: DriverCustomRoute[];
  expenses: DriverExpense[];
  incomes: DriverIncome[];
  maintenances: DriverVehicleMaintenance[];
  activeRouteId: string | null;
}

/** Fallback embutido: o app abre com dados mesmo sem nunca ter falado com a API. */
const localFallback = (): DriverSnapshot => ({
  profile: INITIAL_DRIVER_PROFILE,
  carriers: INITIAL_DRIVER_CARRIERS,
  routes: INITIAL_DRIVER_ROUTES,
  expenses: INITIAL_DRIVER_EXPENSES,
  incomes: INITIAL_DRIVER_INCOMES,
  maintenances: INITIAL_DRIVER_MAINTENANCES,
  activeRouteId: INITIAL_DRIVER_ROUTES[0]?.id ?? null,
});

const readJson = <T,>(key: string, fallback: T): T => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
};

const writeJson = (key: string, value: unknown): void => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Cota de armazenamento estourada: o app continua funcionando em memória.
  }
};

export interface DriverDataContextValue extends DriverSnapshot {
  /** Rota exibida por padrão nas telas de execução e eficiência. */
  currentRoute: DriverCustomRoute | undefined;
  loading: boolean;
  syncState: DriverSyncState;
  pendingCount: number;
  lastSyncedAt: string | null;
  lastError: string | null;

  /* Setters compatíveis com as telas existentes (recebem a lista inteira). */
  setRoutes: (
    next: DriverCustomRoute[] | ((prev: DriverCustomRoute[]) => DriverCustomRoute[])
  ) => void;
  setExpenses: (next: DriverExpense[] | ((prev: DriverExpense[]) => DriverExpense[])) => void;
  setIncomes: (next: DriverIncome[] | ((prev: DriverIncome[]) => DriverIncome[])) => void;

  /* Ações explícitas, usadas onde a semântica importa para o servidor. */
  selectRoute: (routeId: string) => void;
  saveProfile: (patch: Partial<DriverProfileConfig>) => Promise<void>;
  saveCarriers: (carriers: DriverPartnerCarrier[]) => Promise<void>;
  startRoute: (routeId: string) => Promise<void>;
  deliverStop: (
    routeId: string,
    stopId: string,
    payload: api.DeliverPayload
  ) => Promise<DriverProofOfDelivery | null>;
  failStop: (routeId: string, stopId: string, payload: api.FailPayload) => Promise<void>;
  finishRoute: (routeId: string) => Promise<void>;
  optimizeRoute: (
    routeId: string,
    returnToOrigin?: boolean
  ) => Promise<DriverOptimizationResult | null>;
  addMaintenance: (maintenance: Partial<DriverVehicleMaintenance>) => Promise<void>;
  removeMaintenance: (id: string) => Promise<void>;
  refresh: () => Promise<void>;
  resetDemo: () => Promise<void>;
}

const DriverDataContext = createContext<DriverDataContextValue | null>(null);

export const useDriverData = (): DriverDataContextValue => {
  const ctx = useContext(DriverDataContext);
  if (!ctx) {
    throw new Error('useDriverData precisa estar dentro de <DriverDataProvider>.');
  }
  return ctx;
};

let opSeq = 0;
const makeOp = (
  label: string,
  method: PendingOp['method'],
  path: string,
  body?: unknown
): PendingOp => ({
  id: `op-${Date.now().toString(36)}-${(opSeq += 1)}`,
  label,
  method,
  path,
  body,
  createdAt: new Date().toISOString(),
  attempts: 0,
});

export const DriverDataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [snapshot, setSnapshot] = useState<DriverSnapshot>(() =>
    readJson<DriverSnapshot | null>(CACHE_KEY, null) ?? localFallback()
  );
  const [loading, setLoading] = useState(true);
  const [syncState, setSyncState] = useState<DriverSyncState>('sincronizando');
  const [pendingCount, setPendingCount] = useState(
    () => readJson<PendingOp[]>(QUEUE_KEY, []).length
  );
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [lastError, setLastError] = useState<string | null>(null);

  // Fila e snapshot vivem também em ref para não dependerem do ciclo de render
  // ao drenar a fila (que é assíncrona e pode atravessar vários renders).
  const queueRef = useRef<PendingOp[]>(readJson<PendingOp[]>(QUEUE_KEY, []));
  const flushingRef = useRef(false);
  const snapshotRef = useRef(snapshot);

  const applySnapshot = useCallback((next: DriverSnapshot) => {
    snapshotRef.current = next;
    setSnapshot(next);
    writeJson(CACHE_KEY, next);
  }, []);

  const patchSnapshot = useCallback(
    (patch: Partial<DriverSnapshot>) => {
      applySnapshot({ ...snapshotRef.current, ...patch });
    },
    [applySnapshot]
  );

  const persistQueue = useCallback((queue: PendingOp[]) => {
    queueRef.current = queue;
    writeJson(QUEUE_KEY, queue);
    setPendingCount(queue.length);
  }, []);

  /* ------------------------------ carregamento ---------------------------- */

  const hydrate = useCallback(
    async (silent = false) => {
      if (!silent) setSyncState('sincronizando');
      try {
        const payload = await api.fetchBootstrap();
        applySnapshot({
          profile: payload.profile,
          carriers: payload.carriers,
          routes: payload.routes,
          expenses: payload.expenses,
          incomes: payload.incomes,
          maintenances: payload.maintenances,
          activeRouteId: payload.activeRouteId,
        });
        setLastSyncedAt(payload.serverTime);
        setLastError(null);
        setSyncState(queueRef.current.length > 0 ? 'sincronizando' : 'online');
      } catch (err) {
        // Sem servidor o app segue usável com o cache local — é o modo rua.
        setSyncState(isNetworkError(err) ? 'offline' : 'erro');
        setLastError(errorMessage(err));
      } finally {
        setLoading(false);
      }
    },
    [applySnapshot]
  );

  /* ------------------------------- fila offline --------------------------- */

  const flush = useCallback(async () => {
    if (flushingRef.current || queueRef.current.length === 0) return;
    flushingRef.current = true;
    setSyncState('sincronizando');

    try {
      while (queueRef.current.length > 0) {
        const [head, ...rest] = queueRef.current;
        try {
          await request(head.path, { method: head.method, body: head.body });
          persistQueue(rest);
        } catch (err) {
          if (isNetworkError(err)) {
            // Sinal caiu de novo: mantém a operação na fila e tenta mais tarde.
            setSyncState('offline');
            return;
          }
          // Erro de validação ou conflito: reenviar não resolve. Descartamos a
          // operação para não travar a fila e avisamos o motorista.
          persistQueue(rest);
          setLastError(`${head.label}: ${errorMessage(err)}`);
          setSyncState('erro');
        }
      }

      // Fila vazia: o servidor recalculou distâncias, comprovantes e valores.
      await hydrate(true);
    } finally {
      flushingRef.current = false;
    }
  }, [hydrate, persistQueue]);

  const enqueue = useCallback(
    (ops: PendingOp[]) => {
      if (ops.length === 0) return;
      persistQueue([...queueRef.current, ...ops]);
      void flush();
    },
    [flush, persistQueue]
  );

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  useEffect(() => {
    const onOnline = () => {
      void flush();
    };
    const onOffline = () => setSyncState('offline');
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);

    // Rede móvel oscila sem disparar evento: tentamos novamente a cada 30 s.
    const timer = window.setInterval(() => {
      if (queueRef.current.length > 0) void flush();
    }, 30_000);

    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      window.clearInterval(timer);
    };
  }, [flush]);

  /* -------------------------- setters compatíveis ------------------------- */

  const setRoutes = useCallback<DriverDataContextValue['setRoutes']>(
    (next) => {
      const prev = snapshotRef.current.routes;
      const resolved = typeof next === 'function' ? next(prev) : next;
      patchSnapshot({ routes: resolved });
      enqueue(reconcileRoutes(prev, resolved));
    },
    [enqueue, patchSnapshot]
  );

  const setExpenses = useCallback<DriverDataContextValue['setExpenses']>(
    (next) => {
      const prev = snapshotRef.current.expenses;
      const resolved = typeof next === 'function' ? next(prev) : next;
      patchSnapshot({ expenses: resolved });
      enqueue(reconcileExpenses(prev, resolved));
    },
    [enqueue, patchSnapshot]
  );

  const setIncomes = useCallback<DriverDataContextValue['setIncomes']>(
    (next) => {
      const prev = snapshotRef.current.incomes;
      const resolved = typeof next === 'function' ? next(prev) : next;
      patchSnapshot({ incomes: resolved });
      enqueue(reconcileIncomes(prev, resolved));
    },
    [enqueue, patchSnapshot]
  );

  /* ---------------------------- ações explícitas -------------------------- */

  const replaceRoute = useCallback(
    (route: DriverCustomRoute) => {
      patchSnapshot({
        routes: snapshotRef.current.routes.map((r) => (r.id === route.id ? route : r)),
      });
    },
    [patchSnapshot]
  );

  /**
   * Executa uma chamada que exige rede e reflete o estado de sincronização.
   * Devolve `null` quando a rede falha, para a tela decidir o que exibir sem
   * precisar tratar exceção em toda ação.
   */
  const runOnline = useCallback(async <T,>(fn: () => Promise<T>): Promise<T | null> => {
    try {
      const result = await fn();
      setSyncState(queueRef.current.length > 0 ? 'sincronizando' : 'online');
      setLastError(null);
      return result;
    } catch (err) {
      setSyncState(isNetworkError(err) ? 'offline' : 'erro');
      setLastError(errorMessage(err));
      return null;
    }
  }, []);

  const selectRoute = useCallback(
    (routeId: string) => {
      patchSnapshot({ activeRouteId: routeId });
      enqueue([makeOp('Selecionar rota ativa', 'PUT', '/active-route', { routeId })]);
    },
    [enqueue, patchSnapshot]
  );

  const saveProfile = useCallback<DriverDataContextValue['saveProfile']>(
    async (patch) => {
      patchSnapshot({ profile: { ...snapshotRef.current.profile, ...patch } });
      const result = await runOnline(() => api.saveProfile(patch));
      if (result) patchSnapshot({ profile: result.profile });
    },
    [patchSnapshot, runOnline]
  );

  const saveCarriers = useCallback<DriverDataContextValue['saveCarriers']>(
    async (carriers) => {
      const prev = snapshotRef.current.carriers;
      patchSnapshot({ carriers });

      const prevIds = new Set(prev.map((c) => c.id));
      const nextIds = new Set(carriers.map((c) => c.id));
      const ops: PendingOp[] = [];

      for (const carrier of carriers) {
        if (!prevIds.has(carrier.id)) {
          ops.push(makeOp(`Criar transportadora ${carrier.name}`, 'POST', '/carriers', carrier));
        } else {
          const before = prev.find((c) => c.id === carrier.id);
          if (before && JSON.stringify(before) !== JSON.stringify(carrier)) {
            ops.push(
              makeOp(
                `Editar transportadora ${carrier.name}`,
                'PATCH',
                `/carriers/${carrier.id}`,
                carrier
              )
            );
          }
        }
      }
      for (const carrier of prev) {
        if (!nextIds.has(carrier.id)) {
          ops.push(
            makeOp(`Excluir transportadora ${carrier.name}`, 'DELETE', `/carriers/${carrier.id}`)
          );
        }
      }
      enqueue(ops);
    },
    [enqueue, patchSnapshot]
  );

  const startRoute = useCallback<DriverDataContextValue['startRoute']>(
    async (routeId) => {
      const result = await runOnline(() => api.startRoute(routeId));
      if (result) {
        replaceRoute(result.route);
        patchSnapshot({ activeRouteId: routeId });
      } else {
        // Offline: aplica localmente e deixa a fila cuidar do envio.
        setRoutes((routes) =>
          routes.map((r) => (r.id === routeId ? { ...r, status: 'em_andamento' } : r))
        );
      }
    },
    [patchSnapshot, replaceRoute, runOnline, setRoutes]
  );

  const deliverStop = useCallback<DriverDataContextValue['deliverStop']>(
    async (routeId, stopId, payload) => {
      const result = await runOnline(() => api.deliverStop(routeId, stopId, payload));
      if (result) {
        replaceRoute(result.route);
        return result.pod;
      }
      // Sem rede: baixa localmente e enfileira, preservando foto e assinatura.
      setRoutes((routes) =>
        routes.map((route) =>
          route.id !== routeId
            ? route
            : {
                ...route,
                stops: route.stops.map((stop) =>
                  stop.id === stopId
                    ? {
                        ...stop,
                        status: 'entregue' as const,
                        receiverName: payload.receiverName,
                        receiverDoc: payload.receiverDoc,
                        receiverRelation: payload.receiverRelation,
                        proofPhoto: payload.proofPhoto,
                        signatureData: payload.signatureData,
                        deliveryCoords:
                          payload.lat !== undefined && payload.lng !== undefined
                            ? { lat: payload.lat, lng: payload.lng }
                            : stop.deliveryCoords,
                        completedAt: new Date().toTimeString().slice(0, 5),
                        completedDate: new Date().toISOString().slice(0, 10),
                      }
                    : stop
                ),
              }
        )
      );
      return null;
    },
    [replaceRoute, runOnline, setRoutes]
  );

  const failStop = useCallback<DriverDataContextValue['failStop']>(
    async (routeId, stopId, payload) => {
      const result = await runOnline(() => api.failStop(routeId, stopId, payload));
      if (result) {
        replaceRoute(result.route);
        return;
      }
      setRoutes((routes) =>
        routes.map((route) =>
          route.id !== routeId
            ? route
            : {
                ...route,
                stops: route.stops.map((stop) =>
                  stop.id === stopId
                    ? {
                        ...stop,
                        status: 'insucesso' as const,
                        failureReason: payload.failureReason,
                        failureNotes: payload.failureNotes,
                        rescheduledFor: payload.rescheduledFor,
                      }
                    : stop
                ),
              }
        )
      );
    },
    [replaceRoute, runOnline, setRoutes]
  );

  const finishRoute = useCallback<DriverDataContextValue['finishRoute']>(
    async (routeId) => {
      const result = await runOnline(() => api.finishRoute(routeId));
      if (result) {
        replaceRoute(result.route);
        patchSnapshot({ incomes: [result.income, ...snapshotRef.current.incomes] });
        return;
      }
      setRoutes((routes) =>
        routes.map((r) => (r.id === routeId ? { ...r, status: 'finalizada' } : r))
      );
    },
    [patchSnapshot, replaceRoute, runOnline, setRoutes]
  );

  const optimizeRoute = useCallback<DriverDataContextValue['optimizeRoute']>(
    async (routeId, returnToOrigin = false) => {
      const result = await runOnline(() => api.applyOptimization(routeId, returnToOrigin));
      if (!result) return null;
      replaceRoute(result.route);
      return result.optimization;
    },
    [replaceRoute, runOnline]
  );

  const addMaintenance = useCallback<DriverDataContextValue['addMaintenance']>(
    async (maintenance) => {
      const result = await runOnline(() => api.createMaintenance(maintenance));
      if (result) {
        patchSnapshot({
          maintenances: [result.maintenance, ...snapshotRef.current.maintenances],
        });
      }
    },
    [patchSnapshot, runOnline]
  );

  const removeMaintenance = useCallback<DriverDataContextValue['removeMaintenance']>(
    async (id) => {
      patchSnapshot({
        maintenances: snapshotRef.current.maintenances.filter((m) => m.id !== id),
      });
      enqueue([makeOp('Excluir manutenção', 'DELETE', `/maintenances/${id}`)]);
    },
    [enqueue, patchSnapshot]
  );

  const refresh = useCallback(async () => {
    await flush();
    await hydrate();
  }, [flush, hydrate]);

  const resetDemo = useCallback(async () => {
    persistQueue([]);
    await runOnline(() => api.resetDemoData());
    await hydrate();
  }, [hydrate, persistQueue, runOnline]);

  const value = useMemo<DriverDataContextValue>(
    () => ({
      ...snapshot,
      currentRoute:
        snapshot.routes.find((r) => r.id === snapshot.activeRouteId) ?? snapshot.routes[0],
      loading,
      syncState,
      pendingCount,
      lastSyncedAt,
      lastError,
      setRoutes,
      setExpenses,
      setIncomes,
      selectRoute,
      saveProfile,
      saveCarriers,
      startRoute,
      deliverStop,
      failStop,
      finishRoute,
      optimizeRoute,
      addMaintenance,
      removeMaintenance,
      refresh,
      resetDemo,
    }),
    [
      snapshot,
      loading,
      syncState,
      pendingCount,
      lastSyncedAt,
      lastError,
      setRoutes,
      setExpenses,
      setIncomes,
      selectRoute,
      saveProfile,
      saveCarriers,
      startRoute,
      deliverStop,
      failStop,
      finishRoute,
      optimizeRoute,
      addMaintenance,
      removeMaintenance,
      refresh,
      resetDemo,
    ]
  );

  return <DriverDataContext.Provider value={value}>{children}</DriverDataContext.Provider>;
};
