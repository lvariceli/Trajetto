/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Analytics do motorista: séries dos gráficos de eficiência e arquivo de rotas
 * com busca universal por destinatário, endereço, código de pacote ou documento.
 */

import { Router } from 'express';

import {
  computeArchiveSummary,
  computeEfficiencyAnalytics,
  computeProfitability,
} from '../../src/domain/calc.ts';
import type { DriverCustomRoute } from '../../src/types.ts';
import { driverIdOf } from '../lib/context.ts';
import { getWorkspace } from '../lib/db.ts';
import { asyncHandler } from '../lib/http.ts';

export const analyticsRouter = Router();

analyticsRouter.get(
  '/analytics/efficiency',
  asyncHandler(async (req, res) => {
    const workspace = await getWorkspace(driverIdOf(req));
    const { routeId, scope } = req.query as Record<string, string | undefined>;

    const current =
      workspace.routes.find((r) => r.id === (routeId ?? workspace.activeRouteId)) ??
      workspace.routes[0];
    const routes = scope === 'atual' && current ? [current] : workspace.routes;

    res.json({
      analytics: computeEfficiencyAnalytics(routes, current, workspace.profile),
      currentRouteId: current?.id ?? null,
    });
  })
);

/**
 * Arquivo & consulta de rotas.
 *
 * `from`/`to` cobrem o filtro de início de mês (ex.: 01 a 10 de setembro) que a
 * conferência com a transportadora exige, e `q` faz busca em todos os campos
 * que o motorista lembra na hora: nome, rua, código do pacote ou RG de quem
 * recebeu.
 */
analyticsRouter.get(
  '/archive',
  asyncHandler(async (req, res) => {
    const workspace = await getWorkspace(driverIdOf(req));
    const { from, to, q, carrierId, status } = req.query as Record<string, string | undefined>;

    let routes: DriverCustomRoute[] = [...workspace.routes];
    if (status) routes = routes.filter((r) => r.status === status);
    if (carrierId) {
      routes = routes.filter(
        (r) => r.carrierId === carrierId || r.stops.some((s) => s.carrierId === carrierId)
      );
    }
    if (from) routes = routes.filter((r) => (r.dateIso ?? '') >= from);
    if (to) routes = routes.filter((r) => (r.dateIso ?? '') <= to);

    if (q) {
      const needle = q.toLowerCase().trim();
      routes = routes
        .map((route) => {
          const matchesRoute =
            route.name.toLowerCase().includes(needle) ||
            (route.companyName ?? '').toLowerCase().includes(needle);
          const matchedStops = route.stops.filter(
            (s) =>
              s.clientName.toLowerCase().includes(needle) ||
              s.address.toLowerCase().includes(needle) ||
              s.orderNumber.toLowerCase().includes(needle) ||
              (s.receiverName ?? '').toLowerCase().includes(needle) ||
              (s.receiverDoc ?? '').toLowerCase().includes(needle)
          );
          if (matchesRoute) return route;
          if (matchedStops.length > 0) return { ...route, stops: matchedStops };
          return null;
        })
        .filter((route): route is DriverCustomRoute => route !== null);
    }

    routes.sort((a, b) => (b.dateIso ?? '').localeCompare(a.dateIso ?? ''));

    res.json({
      routes,
      summary: computeArchiveSummary(routes, workspace.profile),
      profitability: routes.map((r) => computeProfitability(r, workspace.profile)),
    });
  })
);
