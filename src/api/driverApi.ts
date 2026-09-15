/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Superfície tipada da API do motorista.
 * Cada função corresponde a um endpoint de `server/routes/*`.
 */

import type {
  DriverArchiveSummary,
  DriverBootstrapPayload,
  DriverCustomRoute,
  DriverDeliveryStop,
  DriverEfficiencyAnalytics,
  DriverExpense,
  DriverFinanceSummary,
  DriverIncome,
  DriverOptimizationResult,
  DriverPartnerCarrier,
  DriverProfileConfig,
  DriverProofOfDelivery,
  DriverRouteProfitability,
  DriverVehicleCostSummary,
  DriverVehicleMaintenance,
} from '../types';
import { http } from './http';

/* --------------------------------- boot ----------------------------------- */

export const fetchBootstrap = () => http.get<DriverBootstrapPayload>('/bootstrap');

export const healthCheck = () =>
  http.get<{ status: string; time: string }>('/health');

/* -------------------------------- perfil ---------------------------------- */

export const fetchProfile = () => http.get<{ profile: DriverProfileConfig }>('/profile');

export const saveProfile = (patch: Partial<DriverProfileConfig>) =>
  http.put<{ profile: DriverProfileConfig }>('/profile', patch);

export const fetchCarriers = () => http.get<{ carriers: DriverPartnerCarrier[] }>('/carriers');

export const createCarrier = (carrier: Partial<DriverPartnerCarrier>) =>
  http.post<{ carrier: DriverPartnerCarrier }>('/carriers', carrier);

export const updateCarrier = (id: string, patch: Partial<DriverPartnerCarrier>) =>
  http.patch<{ carrier: DriverPartnerCarrier }>(`/carriers/${id}`, patch);

export const deleteCarrier = (id: string) => http.del<void>(`/carriers/${id}`);

/* --------------------------------- rotas ---------------------------------- */

export interface RouteQuery {
  [key: string]: string | undefined;
  status?: string;
  from?: string;
  to?: string;
  carrierId?: string;
  q?: string;
}

export const fetchRoutes = (query?: RouteQuery) =>
  http.get<{ routes: DriverCustomRoute[]; activeRouteId: string | null }>('/routes', query);

export const fetchRoute = (id: string) =>
  http.get<{
    route: DriverCustomRoute;
    profitability: DriverRouteProfitability;
    progress: { total: number; delivered: number; failed: number; pending: number; percent: number };
  }>(`/routes/${id}`);

export const createRoute = (route: Partial<DriverCustomRoute>) =>
  http.post<{ route: DriverCustomRoute }>('/routes', route);

export const updateRoute = (id: string, patch: Partial<DriverCustomRoute>) =>
  http.patch<{ route: DriverCustomRoute }>(`/routes/${id}`, patch);

export const deleteRoute = (id: string) => http.del<void>(`/routes/${id}`);

export const setActiveRoute = (routeId: string) =>
  http.put<{ activeRouteId: string }>('/active-route', { routeId });

/* -------------------------------- paradas --------------------------------- */

export const addStops = (routeId: string, stops: Partial<DriverDeliveryStop>[]) =>
  http.post<{ route: DriverCustomRoute; created: DriverDeliveryStop[] }>(
    `/routes/${routeId}/stops`,
    { stops }
  );

export const updateStop = (
  routeId: string,
  stopId: string,
  patch: Partial<DriverDeliveryStop>
) => http.patch<{ route: DriverCustomRoute }>(`/routes/${routeId}/stops/${stopId}`, patch);

export const deleteStop = (routeId: string, stopId: string) =>
  http.del<{ route: DriverCustomRoute }>(`/routes/${routeId}/stops/${stopId}`);

export const reorderStops = (routeId: string, order: string[]) =>
  http.put<{ route: DriverCustomRoute }>(`/routes/${routeId}/stops/sequence`, { order });

/* ------------------------------ otimização -------------------------------- */

export const previewOptimization = (routeId: string) =>
  http.get<{ optimization: DriverOptimizationResult }>(`/routes/${routeId}/optimize`);

export const applyOptimization = (routeId: string, returnToOrigin = false) =>
  http.post<{ route: DriverCustomRoute; optimization: DriverOptimizationResult }>(
    `/routes/${routeId}/optimize`,
    { returnToOrigin }
  );

/* -------------------------------- execução -------------------------------- */

export const startRoute = (routeId: string) =>
  http.post<{ route: DriverCustomRoute }>(`/routes/${routeId}/start`, {});

export interface DeliverPayload {
  receiverName: string;
  receiverDoc?: string;
  receiverRelation?: string;
  /** data URL da foto do comprovante (a API grava em disco e devolve a URL). */
  proofPhoto?: string;
  /** data URL PNG da assinatura capturada no canvas. */
  signatureData?: string;
  lat?: number;
  lng?: number;
}

export const deliverStop = (routeId: string, stopId: string, payload: DeliverPayload) =>
  http.post<{
    route: DriverCustomRoute;
    pod: DriverProofOfDelivery;
    progress: { total: number; delivered: number; failed: number; pending: number; percent: number };
  }>(`/routes/${routeId}/stops/${stopId}/deliver`, payload);

export interface FailPayload {
  failureReason: string;
  failureNotes?: string;
  rescheduledFor?: string;
  contacted?: boolean;
}

export const failStop = (routeId: string, stopId: string, payload: FailPayload) =>
  http.post<{
    route: DriverCustomRoute;
    progress: { total: number; delivered: number; failed: number; pending: number; percent: number };
  }>(`/routes/${routeId}/stops/${stopId}/fail`, payload);

export const reopenStop = (routeId: string, stopId: string) =>
  http.post<{ route: DriverCustomRoute }>(`/routes/${routeId}/stops/${stopId}/reopen`, {});

export const finishRoute = (routeId: string, expectedDate?: string) =>
  http.post<{
    route: DriverCustomRoute;
    profitability: DriverRouteProfitability;
    income: DriverIncome;
  }>(`/routes/${routeId}/finish`, { expectedDate });

/* ---------------------------------- POD ----------------------------------- */

export const fetchProof = (routeId: string, stopId: string) =>
  http.get<{ pod: DriverProofOfDelivery }>(`/pod/${routeId}/${stopId}`);

/* ------------------------------- financeiro ------------------------------- */

export const fetchExpenses = (query?: { from?: string; to?: string; category?: string }) =>
  http.get<{ expenses: DriverExpense[]; total: number }>('/expenses', query);

export const createExpense = (expense: Partial<DriverExpense>) =>
  http.post<{ expense: DriverExpense }>('/expenses', expense);

export const updateExpense = (id: string, patch: Partial<DriverExpense>) =>
  http.patch<{ expense: DriverExpense }>(`/expenses/${id}`, patch);

export const deleteExpense = (id: string) => http.del<void>(`/expenses/${id}`);

export const fetchIncomes = (query?: { from?: string; to?: string; status?: string }) =>
  http.get<{ incomes: DriverIncome[]; total: number; pending: number }>('/incomes', query);

export const createIncome = (income: Partial<DriverIncome>) =>
  http.post<{ income: DriverIncome }>('/incomes', income);

export const updateIncome = (id: string, patch: Partial<DriverIncome>) =>
  http.patch<{ income: DriverIncome }>(`/incomes/${id}`, patch);

export const deleteIncome = (id: string) => http.del<void>(`/incomes/${id}`);

export const fetchFinanceSummary = (query?: { period?: string; from?: string; to?: string }) =>
  http.get<{ summary: DriverFinanceSummary }>('/finance/summary', query);

export interface ClosingStatement {
  routeId: string;
  routeName: string;
  date: string;
  profitability: DriverRouteProfitability;
  deliveredCount: number;
  failedCount: number;
  expenses: DriverExpense[];
  pix: { key: string; type: string; holder: string };
  text: string;
}

export const fetchClosing = (routeId: string) =>
  http.get<{ closing: ClosingStatement }>(`/finance/closing/${routeId}`);

/* --------------------------------- veículo -------------------------------- */

export const fetchMaintenances = () =>
  http.get<{ maintenances: DriverVehicleMaintenance[] }>('/maintenances');

export const createMaintenance = (maintenance: Partial<DriverVehicleMaintenance>) =>
  http.post<{ maintenance: DriverVehicleMaintenance }>('/maintenances', maintenance);

export const updateMaintenance = (id: string, patch: Partial<DriverVehicleMaintenance>) =>
  http.patch<{ maintenance: DriverVehicleMaintenance }>(`/maintenances/${id}`, patch);

export const deleteMaintenance = (id: string) => http.del<void>(`/maintenances/${id}`);

export const fetchVehicleCostSummary = () =>
  http.get<{ summary: DriverVehicleCostSummary }>('/vehicle/cost-summary');

/* -------------------------------- analytics ------------------------------- */

export const fetchEfficiency = (query?: { routeId?: string; scope?: 'todas' | 'atual' }) =>
  http.get<{ analytics: DriverEfficiencyAnalytics; currentRouteId: string | null }>(
    '/analytics/efficiency',
    query
  );

export const fetchArchive = (query?: {
  from?: string;
  to?: string;
  q?: string;
  carrierId?: string;
  status?: string;
}) =>
  http.get<{
    routes: DriverCustomRoute[];
    summary: DriverArchiveSummary;
    profitability: DriverRouteProfitability[];
  }>('/archive', query);

/* --------------------------------- mídia ---------------------------------- */

export const uploadMedia = (dataUrl: string, kind: 'pod' | 'sig' | 'rcp' = 'pod') =>
  http.post<{ upload: { id: string; url: string; mimeType: string; sizeBytes: number } }>(
    '/uploads',
    { dataUrl, kind }
  );

export const resetDemoData = () => http.post<{ ok: boolean }>('/reset', {});
