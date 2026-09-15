/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Rotas do motorista: planejamento, paradas, otimização pré-saída, execução em
 * campo (baixa com POD e insucesso) e fechamento do dia.
 */

import { Router } from 'express';

import { computeProfitability, routeProgress } from '../../src/domain/calc.ts';
import { geocodeAddress } from '../../src/domain/geo.ts';
import { estimateRouteMetrics, optimizeRoute } from '../../src/domain/optimizer.ts';
import type {
  DriverCustomRoute,
  DriverDeliveryStop,
  DriverIncome,
  DriverProofOfDelivery,
} from '../../src/types.ts';
import { driverIdOf } from '../lib/context.ts';
import { getWorkspace, mutateWorkspace, type DriverWorkspace } from '../lib/db.ts';
import { ApiError, applyPatch, arr, asBody, asyncHandler, num, oneOf, str } from '../lib/http.ts';
import { newId, nowIso, nowTime, proofHash, todayIso } from '../lib/ids.ts';
import { resolveMedia } from '../lib/uploads.ts';

export const routesRouter = Router();

const VEHICLE_TYPES = ['moto', 'carro', 'van', 'vuc', 'caminhao'] as const;
const ROUTE_STATUS = ['planejando', 'em_andamento', 'finalizada'] as const;
const STOP_STATUS = ['pendente', 'em_transito', 'entregue', 'insucesso'] as const;
const SOURCES = ['propria', 'empresa'] as const;

const findRoute = (workspace: DriverWorkspace, routeId: string): DriverCustomRoute => {
  const route = workspace.routes.find((r) => r.id === routeId);
  if (!route) throw ApiError.notFound(`Rota "${routeId}" não encontrada.`);
  return route;
};

const findStop = (route: DriverCustomRoute, stopId: string): DriverDeliveryStop => {
  const stop = route.stops.find((s) => s.id === stopId);
  if (!stop) throw ApiError.notFound(`Parada "${stopId}" não encontrada na rota.`);
  return stop;
};

/** Reordena `seq` de 1..n depois de qualquer inserção, remoção ou otimização. */
const resequence = (route: DriverCustomRoute): void => {
  route.stops.forEach((stop, index) => {
    stop.seq = index + 1;
  });
};

/**
 * Recalcula distância e duração a partir dos endereços das paradas.
 * Chamado sempre que a composição da rota muda, para que a rentabilidade
 * exibida nunca fique defasada em relação ao romaneio.
 */
const refreshMetrics = (route: DriverCustomRoute): void => {
  const metrics = estimateRouteMetrics(route.originAddress, route.stops, route.returnAddress);
  route.totalDistanceKm = metrics.totalDistanceKm;
  route.estimatedTimeMin = metrics.estimatedTimeMin;
  route.updatedAt = nowIso();
};

/* -------------------------------- paradas --------------------------------- */

const readStopInput = (raw: unknown, requireAddress = true): DriverDeliveryStop => {
  const body = asBody(raw);
  const address = str(body, 'address', { required: requireAddress, max: 300 }) ?? '';
  return {
    id: str(body, 'id', { max: 64 }) ?? newId('stop'),
    seq: num(body, 'seq', { min: 1, fallback: 0 }) as number,
    clientName: str(body, 'clientName', { max: 160, fallback: 'Destinatário' }) as string,
    address,
    phone: str(body, 'phone', { max: 40, fallback: '' }) as string,
    orderNumber: str(body, 'orderNumber', { max: 80, fallback: '' }) as string,
    packagesCount: num(body, 'packagesCount', { min: 1, max: 999, fallback: 1 }) as number,
    weightKg: num(body, 'weightKg', { min: 0 }),
    volumeM3: num(body, 'volumeM3', { min: 0 }),
    window: str(body, 'window', { max: 60, fallback: 'Comercial (09:00 - 18:00)' }) as string,
    expectedEarnings: num(body, 'expectedEarnings', { min: 0, fallback: 0 }) as number,
    carrierId: str(body, 'carrierId', { max: 64 }),
    carrierName: str(body, 'carrierName', { max: 120 }),
    status: oneOf(body, 'status', STOP_STATUS, { fallback: 'pendente' }) as DriverDeliveryStop['status'],
    notes: str(body, 'notes', { max: 500 }),
    attemptsCount: 0,
  };
};

/** Herda taxa por entrega da rota/transportadora quando a parada não define. */
const applyDefaults = (
  stop: DriverDeliveryStop,
  route: DriverCustomRoute,
  workspace: DriverWorkspace
): DriverDeliveryStop => {
  const carrier = workspace.carriers.find((c) => c.id === (stop.carrierId ?? route.carrierId));
  if (!stop.expectedEarnings) {
    stop.expectedEarnings =
      carrier?.ratePerDelivery ??
      route.fixedFeePerDelivery ??
      workspace.profile.defaultFeePerDelivery ??
      0;
  }
  if (!stop.carrierName && carrier) stop.carrierName = carrier.name;
  if (!stop.carrierId && carrier) stop.carrierId = carrier.id;
  if (!stop.orderNumber) stop.orderNumber = `TRJ-${newId('x').slice(-6).toUpperCase()}`;
  return stop;
};

/* --------------------------------- rotas ---------------------------------- */

routesRouter.get(
  '/routes',
  asyncHandler(async (req, res) => {
    const workspace = await getWorkspace(driverIdOf(req));
    const { status, from, to, carrierId, q } = req.query as Record<string, string | undefined>;

    let routes = [...workspace.routes];
    if (status) routes = routes.filter((r) => r.status === status);
    if (carrierId) routes = routes.filter((r) => r.carrierId === carrierId);
    if (from) routes = routes.filter((r) => (r.dateIso ?? '') >= from);
    if (to) routes = routes.filter((r) => (r.dateIso ?? '') <= to);
    if (q) {
      // Busca universal: nome da rota, cliente, endereço, pedido ou documento.
      const needle = q.toLowerCase();
      routes = routes.filter(
        (r) =>
          r.name.toLowerCase().includes(needle) ||
          r.stops.some(
            (s) =>
              s.clientName.toLowerCase().includes(needle) ||
              s.address.toLowerCase().includes(needle) ||
              s.orderNumber.toLowerCase().includes(needle) ||
              (s.receiverName ?? '').toLowerCase().includes(needle) ||
              (s.receiverDoc ?? '').toLowerCase().includes(needle)
          )
      );
    }

    routes.sort((a, b) => (b.dateIso ?? '').localeCompare(a.dateIso ?? ''));
    res.json({ routes, activeRouteId: workspace.activeRouteId });
  })
);

routesRouter.get(
  '/routes/:routeId',
  asyncHandler(async (req, res) => {
    const workspace = await getWorkspace(driverIdOf(req));
    const route = findRoute(workspace, req.params.routeId);
    res.json({
      route,
      profitability: computeProfitability(route, workspace.profile),
      progress: routeProgress(route),
    });
  })
);

routesRouter.post(
  '/routes',
  asyncHandler(async (req, res) => {
    const body = asBody(req.body);
    const name = str(body, 'name', { required: true, max: 160 }) as string;
    const originAddress = str(body, 'originAddress', { required: true, max: 300 }) as string;
    const stopsInput = arr(body, 'stops').map((raw) => readStopInput(raw));

    const route = await mutateWorkspace(driverIdOf(req), (workspace) => {
      const carrierId = str(body, 'carrierId', { max: 64 });
      const carrier = workspace.carriers.find((c) => c.id === carrierId);

      const created: DriverCustomRoute = {
        id: str(body, 'id', { max: 64 }) ?? newId('route'),
        name,
        date: str(body, 'date', { max: 40, fallback: 'Hoje' }) as string,
        dateIso: str(body, 'dateIso', { max: 10 }) ?? todayIso(),
        originAddress,
        returnAddress: str(body, 'returnAddress', { max: 300 }),
        vehicleType: oneOf(body, 'vehicleType', VEHICLE_TYPES, {
          fallback: workspace.profile.vehicleType ?? 'van',
        }) as DriverCustomRoute['vehicleType'],
        status: oneOf(body, 'status', ROUTE_STATUS, { fallback: 'planejando' }) as DriverCustomRoute['status'],
        stops: [],
        totalDistanceKm: 0,
        estimatedTimeMin: 0,
        dailyBaseEarnings: num(body, 'dailyBaseEarnings', {
          min: 0,
          fallback: carrier?.dailyBaseFee ?? workspace.profile.defaultDailyBase ?? 0,
        }) as number,
        source: oneOf(body, 'source', SOURCES, { fallback: 'propria' }) as DriverCustomRoute['source'],
        companyName: str(body, 'companyName', { max: 160 }) ?? carrier?.name,
        carrierId,
        fixedFeePerDelivery: num(body, 'fixedFeePerDelivery', {
          min: 0,
          fallback: carrier?.ratePerDelivery ?? workspace.profile.defaultFeePerDelivery ?? 0,
        }),
        estimatedTolls: num(body, 'estimatedTolls', {
          min: 0,
          fallback: workspace.profile.defaultEstimatedTolls ?? 0,
        }),
        fuelPricePerLiter: num(body, 'fuelPricePerLiter', {
          min: 0,
          fallback: workspace.profile.defaultFuelPrice,
        }),
        vehicleKmPerLiter: num(body, 'vehicleKmPerLiter', {
          min: 0.1,
          fallback: workspace.profile.avgConsumption,
        }),
        estimatedOtherCosts: num(body, 'estimatedOtherCosts', { min: 0, fallback: 0 }),
        createdAt: nowIso(),
        updatedAt: nowIso(),
      };

      created.stops = stopsInput.map((stop) => applyDefaults(stop, created, workspace));
      resequence(created);
      refreshMetrics(created);
      // Guardamos o km da ordem crua para medir o ganho da otimização depois.
      created.manualDistanceKm = created.totalDistanceKm;

      workspace.routes.unshift(created);
      if (!workspace.activeRouteId) workspace.activeRouteId = created.id;
      return created;
    });

    res.status(201).json({ route });
  })
);

routesRouter.patch(
  '/routes/:routeId',
  asyncHandler(async (req, res) => {
    const body = asBody(req.body);
    const patch: Partial<DriverCustomRoute> = {
      name: str(body, 'name', { max: 160 }),
      date: str(body, 'date', { max: 40 }),
      dateIso: str(body, 'dateIso', { max: 10 }),
      originAddress: str(body, 'originAddress', { max: 300 }),
      returnAddress: str(body, 'returnAddress', { max: 300 }),
      vehicleType: oneOf(body, 'vehicleType', VEHICLE_TYPES),
      status: oneOf(body, 'status', ROUTE_STATUS),
      dailyBaseEarnings: num(body, 'dailyBaseEarnings', { min: 0 }),
      companyName: str(body, 'companyName', { max: 160 }),
      carrierId: str(body, 'carrierId', { max: 64 }),
      fixedFeePerDelivery: num(body, 'fixedFeePerDelivery', { min: 0 }),
      estimatedTolls: num(body, 'estimatedTolls', { min: 0 }),
      fuelPricePerLiter: num(body, 'fuelPricePerLiter', { min: 0 }),
      vehicleKmPerLiter: num(body, 'vehicleKmPerLiter', { min: 0.1 }),
      estimatedOtherCosts: num(body, 'estimatedOtherCosts', { min: 0 }),
    };

    const route = await mutateWorkspace(driverIdOf(req), (workspace) => {
      const target = findRoute(workspace, req.params.routeId);
      applyPatch(target, patch);
      if (patch.originAddress || patch.returnAddress) refreshMetrics(target);
      target.updatedAt = nowIso();
      return target;
    });

    res.json({ route });
  })
);

routesRouter.delete(
  '/routes/:routeId',
  asyncHandler(async (req, res) => {
    await mutateWorkspace(driverIdOf(req), (workspace) => {
      const index = workspace.routes.findIndex((r) => r.id === req.params.routeId);
      if (index < 0) throw ApiError.notFound('Rota não encontrada.');
      workspace.routes.splice(index, 1);
      if (workspace.activeRouteId === req.params.routeId) {
        workspace.activeRouteId = workspace.routes[0]?.id ?? null;
      }
    });
    res.status(204).end();
  })
);

/** Define qual rota o app abre por padrão nas telas de execução. */
routesRouter.put(
  '/active-route',
  asyncHandler(async (req, res) => {
    const routeId = str(asBody(req.body), 'routeId', { required: true, max: 64 }) as string;
    const activeRouteId = await mutateWorkspace(driverIdOf(req), (workspace) => {
      findRoute(workspace, routeId);
      workspace.activeRouteId = routeId;
      return routeId;
    });
    res.json({ activeRouteId });
  })
);

/* ------------------------- paradas de uma rota ---------------------------- */

routesRouter.post(
  '/routes/:routeId/stops',
  asyncHandler(async (req, res) => {
    const body = asBody(req.body);
    // Aceita `{ stops: [...] }` (importação em lote) ou uma parada única.
    const inputs = Array.isArray(body.stops)
      ? body.stops.map((raw) => readStopInput(raw))
      : [readStopInput(body)];

    if (inputs.length === 0) {
      throw ApiError.badRequest('Nenhuma parada informada.');
    }

    const result = await mutateWorkspace(driverIdOf(req), (workspace) => {
      const route = findRoute(workspace, req.params.routeId);
      const created = inputs.map((stop) => applyDefaults(stop, route, workspace));
      route.stops.push(...created);
      resequence(route);
      refreshMetrics(route);
      return { route, created };
    });

    res.status(201).json({ route: result.route, created: result.created });
  })
);

routesRouter.patch(
  '/routes/:routeId/stops/:stopId',
  asyncHandler(async (req, res) => {
    const body = asBody(req.body);
    const patch: Partial<DriverDeliveryStop> = {
      clientName: str(body, 'clientName', { max: 160 }),
      address: str(body, 'address', { max: 300 }),
      phone: str(body, 'phone', { max: 40 }),
      orderNumber: str(body, 'orderNumber', { max: 80 }),
      packagesCount: num(body, 'packagesCount', { min: 1, max: 999 }),
      weightKg: num(body, 'weightKg', { min: 0 }),
      volumeM3: num(body, 'volumeM3', { min: 0 }),
      window: str(body, 'window', { max: 60 }),
      expectedEarnings: num(body, 'expectedEarnings', { min: 0 }),
      carrierId: str(body, 'carrierId', { max: 64 }),
      carrierName: str(body, 'carrierName', { max: 120 }),
      status: oneOf(body, 'status', STOP_STATUS),
      notes: str(body, 'notes', { max: 500 }),
    };

    const route = await mutateWorkspace(driverIdOf(req), (workspace) => {
      const target = findRoute(workspace, req.params.routeId);
      const stop = findStop(target, req.params.stopId);
      applyPatch(stop, patch);
      stop.updatedAt = nowIso();
      if (patch.address) refreshMetrics(target);
      return target;
    });

    res.json({ route });
  })
);

routesRouter.delete(
  '/routes/:routeId/stops/:stopId',
  asyncHandler(async (req, res) => {
    const route = await mutateWorkspace(driverIdOf(req), (workspace) => {
      const target = findRoute(workspace, req.params.routeId);
      const index = target.stops.findIndex((s) => s.id === req.params.stopId);
      if (index < 0) throw ApiError.notFound('Parada não encontrada.');
      target.stops.splice(index, 1);
      resequence(target);
      refreshMetrics(target);
      return target;
    });
    res.json({ route });
  })
);

/** Aplica uma nova sequência manual (arrastar-e-soltar na tela de trajeto). */
routesRouter.put(
  '/routes/:routeId/stops/sequence',
  asyncHandler(async (req, res) => {
    const order = arr(asBody(req.body), 'order', { required: true }).map(String);

    const route = await mutateWorkspace(driverIdOf(req), (workspace) => {
      const target = findRoute(workspace, req.params.routeId);
      const byId = new Map(target.stops.map((s) => [s.id, s]));
      if (order.length !== target.stops.length || order.some((id) => !byId.has(id))) {
        throw ApiError.badRequest(
          'A sequência precisa conter exatamente os ids das paradas da rota.',
          { expected: target.stops.map((s) => s.id) }
        );
      }
      target.stops = order.map((id) => byId.get(id) as DriverDeliveryStop);
      resequence(target);
      refreshMetrics(target);
      return target;
    });

    res.json({ route });
  })
);

/* ------------------------------ otimização -------------------------------- */

/** Pré-visualiza a otimização sem alterar a rota. */
routesRouter.get(
  '/routes/:routeId/optimize',
  asyncHandler(async (req, res) => {
    const workspace = await getWorkspace(driverIdOf(req));
    const route = findRoute(workspace, req.params.routeId);
    res.json({ optimization: optimizeRoute(route) });
  })
);

/** Aplica a sequência otimizada e registra a economia obtida. */
routesRouter.post(
  '/routes/:routeId/optimize',
  asyncHandler(async (req, res) => {
    const body = asBody(req.body ?? {});
    const returnToOrigin = body.returnToOrigin === true;

    const result = await mutateWorkspace(driverIdOf(req), (workspace) => {
      const route = findRoute(workspace, req.params.routeId);
      const optimization = optimizeRoute(route, { returnToOrigin });

      const byId = new Map(route.stops.map((s) => [s.id, s]));
      route.manualDistanceKm = route.manualDistanceKm ?? optimization.originalDistanceKm;
      route.stops = optimization.order.map((id) => byId.get(id) as DriverDeliveryStop);
      resequence(route);

      route.totalDistanceKm = optimization.optimizedDistanceKm;
      route.estimatedTimeMin = estimateRouteMetrics(
        route.originAddress,
        route.stops,
        returnToOrigin ? route.returnAddress || route.originAddress : undefined
      ).estimatedTimeMin;
      route.isOptimized = true;
      route.savedDistanceKm = optimization.savedDistanceKm;
      route.savedFuelCostBrl = optimization.savedFuelCostBrl;
      route.savedTimeMin = optimization.savedTimeMin;
      route.updatedAt = nowIso();

      return { route, optimization };
    });

    res.json(result);
  })
);

/* ------------------------------- execução --------------------------------- */

routesRouter.post(
  '/routes/:routeId/start',
  asyncHandler(async (req, res) => {
    const route = await mutateWorkspace(driverIdOf(req), (workspace) => {
      const target = findRoute(workspace, req.params.routeId);
      if (target.status === 'finalizada') {
        throw ApiError.conflict('Rota já finalizada não pode ser reiniciada.');
      }
      target.status = 'em_andamento';
      target.startedAt = target.startedAt ?? nowIso();
      // A primeira parada pendente entra em trânsito automaticamente.
      const next = target.stops.find((s) => s.status === 'pendente');
      if (next) next.status = 'em_transito';
      target.updatedAt = nowIso();
      workspace.activeRouteId = target.id;
      return target;
    });
    res.json({ route });
  })
);

const RELATIONS = [
  'Próprio Destinatário',
  'Portaria',
  'Vizinho',
  'Familiar',
  'Colaborador',
  'Outro',
] as const;

/** Baixa de entrega com comprovante digital (POD). */
routesRouter.post(
  '/routes/:routeId/stops/:stopId/deliver',
  asyncHandler(async (req, res) => {
    const body = asBody(req.body);
    const receiverName = str(body, 'receiverName', { required: true, max: 160 }) as string;
    const receiverDoc = str(body, 'receiverDoc', { max: 60 });
    const receiverRelation = oneOf(body, 'receiverRelation', RELATIONS, {
      fallback: 'Próprio Destinatário',
    }) as string;
    const lat = num(body, 'lat', { min: -90, max: 90 });
    const lng = num(body, 'lng', { min: -180, max: 180 });

    // Mídias chegam como data URL da câmera / canvas e viram arquivo servível.
    const proofPhoto = await resolveMedia(str(body, 'proofPhoto', { max: 12_000_000 }), 'pod');
    const signatureData = await resolveMedia(str(body, 'signatureData', { max: 12_000_000 }), 'sig');

    const result = await mutateWorkspace(driverIdOf(req), (workspace) => {
      const route = findRoute(workspace, req.params.routeId);
      const stop = findStop(route, req.params.stopId);
      if (stop.status === 'entregue') {
        throw ApiError.conflict('Esta parada já foi baixada como entregue.');
      }

      const at = new Date();
      const coords =
        lat !== undefined && lng !== undefined
          ? { lat, lng }
          : stop.deliveryCoords ?? geocodeAddress(stop.address);

      const pod: DriverProofOfDelivery = {
        id: newId('pod'),
        routeId: route.id,
        stopId: stop.id,
        orderNumber: stop.orderNumber,
        clientName: stop.clientName,
        address: stop.address,
        carrierName: stop.carrierName ?? route.companyName,
        deliveredAt: at.toISOString(),
        deliveredDate: todayIso(at),
        deliveredTime: nowTime(at),
        receiverName,
        receiverDoc,
        receiverRelation,
        photoUrl: proofPhoto,
        signatureUrl: signatureData,
        coords,
        authenticityHash: proofHash([
          route.id,
          stop.id,
          stop.orderNumber,
          receiverName,
          receiverDoc,
          proofPhoto,
          signatureData,
          coords.lat,
          coords.lng,
          at.toISOString(),
        ]),
      };

      Object.assign(stop, {
        status: 'entregue' as const,
        completedAt: pod.deliveredTime,
        completedDate: pod.deliveredDate,
        receiverName,
        receiverDoc,
        receiverRelation,
        proofPhoto,
        signatureData,
        deliveryCoords: coords,
        podId: pod.id,
        proofHash: pod.authenticityHash,
        failureReason: undefined,
        updatedAt: nowIso(),
      });

      // Puxa a próxima parada pendente para "em trânsito" sem ação extra.
      const next = route.stops.find((s) => s.status === 'pendente');
      if (next) next.status = 'em_transito';

      workspace.proofs.push(pod);
      route.updatedAt = nowIso();
      return { route, pod, progress: routeProgress(route) };
    });

    res.status(201).json(result);
  })
);

const FAILURE_REASONS = [
  'Destinatário Ausente',
  'Endereço Incorreto',
  'Recusa de Mercadoria',
  'Local de Risco',
  'Estabelecimento Fechado',
  'Avaria no Produto',
  'Outro',
] as const;

/** Registro de insucesso / devolução com reagendamento. */
routesRouter.post(
  '/routes/:routeId/stops/:stopId/fail',
  asyncHandler(async (req, res) => {
    const body = asBody(req.body);
    const failureReason = oneOf(body, 'failureReason', FAILURE_REASONS, {
      required: true,
    }) as string;
    const failureNotes = str(body, 'failureNotes', { max: 500 });
    const rescheduledFor = str(body, 'rescheduledFor', { max: 10 });
    const contacted = body.contacted === true;

    const result = await mutateWorkspace(driverIdOf(req), (workspace) => {
      const route = findRoute(workspace, req.params.routeId);
      const stop = findStop(route, req.params.stopId);

      Object.assign(stop, {
        status: 'insucesso' as const,
        failureReason,
        failureNotes: contacted
          ? [failureNotes, 'Tentativa de contato registrada com o destinatário.']
              .filter(Boolean)
              .join(' — ')
          : failureNotes,
        rescheduledFor,
        attemptsCount: (stop.attemptsCount ?? 0) + 1,
        completedAt: nowTime(),
        completedDate: todayIso(),
        updatedAt: nowIso(),
      });

      const next = route.stops.find((s) => s.status === 'pendente');
      if (next) next.status = 'em_transito';

      route.updatedAt = nowIso();
      return { route, progress: routeProgress(route) };
    });

    res.status(201).json(result);
  })
);

/** Reabre uma parada baixada por engano. */
routesRouter.post(
  '/routes/:routeId/stops/:stopId/reopen',
  asyncHandler(async (req, res) => {
    const route = await mutateWorkspace(driverIdOf(req), (workspace) => {
      const target = findRoute(workspace, req.params.routeId);
      const stop = findStop(target, req.params.stopId);
      Object.assign(stop, {
        status: 'pendente' as const,
        completedAt: undefined,
        completedDate: undefined,
        failureReason: undefined,
        updatedAt: nowIso(),
      });
      target.updatedAt = nowIso();
      return target;
    });
    res.json({ route });
  })
);

/**
 * Fechamento da rota.
 *
 * Arquiva a viagem, congela o resultado financeiro e lança automaticamente o
 * recebimento correspondente na aba Financeiro — é o passo que transforma o dia
 * rodado em dinheiro a conferir com a transportadora.
 */
routesRouter.post(
  '/routes/:routeId/finish',
  asyncHandler(async (req, res) => {
    const body = asBody(req.body ?? {});
    const expectedDate = str(body, 'expectedDate', { max: 10 });

    const result = await mutateWorkspace(driverIdOf(req), (workspace) => {
      const route = findRoute(workspace, req.params.routeId);
      if (route.status === 'finalizada') {
        throw ApiError.conflict('Esta rota já foi finalizada e arquivada.');
      }

      const at = new Date();
      // Paradas que sobraram abertas entram como insucesso por fim de jornada.
      route.stops.forEach((stop) => {
        if (stop.status === 'pendente' || stop.status === 'em_transito') {
          stop.status = 'insucesso';
          stop.failureReason = stop.failureReason ?? 'Destinatário Ausente';
          stop.failureNotes = stop.failureNotes ?? 'Encerrada na finalização da jornada.';
          stop.completedAt = nowTime(at);
          stop.completedDate = todayIso(at);
        }
      });

      route.status = 'finalizada';
      route.finishedAt = at.toISOString();
      route.completedAtTime = nowTime(at);
      route.totalDeliveredStops = route.stops.filter((s) => s.status === 'entregue').length;
      route.updatedAt = nowIso();

      const profitability = computeProfitability(route, workspace.profile);

      const income: DriverIncome = {
        id: newId('inc'),
        date: route.dateIso ?? todayIso(at),
        description: `Fechamento da rota ${route.name}`,
        category: route.dailyBaseEarnings > 0 ? 'diaria' : 'entrega',
        amount: profitability.grossEarnings,
        status: 'a_receber',
        paymentMethod: route.source === 'empresa' ? 'empresa' : 'pix',
        referenceRouteId: route.id,
        payerName: route.companyName,
        carrierId: route.carrierId,
        expectedDate,
        createdAt: nowIso(),
      };
      workspace.incomes.unshift(income);

      // A próxima rota aberta assume o foco do app.
      const nextOpen = workspace.routes.find(
        (r) => r.id !== route.id && r.status !== 'finalizada'
      );
      workspace.activeRouteId = nextOpen?.id ?? route.id;

      return { route, profitability, income, progress: routeProgress(route) };
    });

    res.json(result);
  })
);

/* --------------------------- comprovantes (POD) --------------------------- */

routesRouter.get(
  '/pod/:routeId/:stopId',
  asyncHandler(async (req, res) => {
    const workspace = await getWorkspace(driverIdOf(req));
    const pod = [...workspace.proofs]
      .reverse()
      .find((p) => p.routeId === req.params.routeId && p.stopId === req.params.stopId);

    if (!pod) {
      // Rotas do seed já vêm com entregas baixadas antes de existir POD emitido.
      const route = findRoute(workspace, req.params.routeId);
      const stop = findStop(route, req.params.stopId);
      if (stop.status !== 'entregue') {
        throw ApiError.notFound('Esta parada ainda não possui comprovante de entrega.');
      }
      res.json({
        pod: {
          id: `legacy-${stop.id}`,
          routeId: route.id,
          stopId: stop.id,
          orderNumber: stop.orderNumber,
          clientName: stop.clientName,
          address: stop.address,
          carrierName: stop.carrierName ?? route.companyName,
          deliveredAt: `${stop.completedDate ?? route.dateIso}T${stop.completedAt ?? '00:00'}:00`,
          deliveredDate: stop.completedDate ?? route.dateIso ?? '',
          deliveredTime: stop.completedAt ?? '',
          receiverName: stop.receiverName ?? '',
          receiverDoc: stop.receiverDoc,
          receiverRelation: stop.receiverRelation,
          photoUrl: stop.proofPhoto,
          signatureUrl: stop.signatureData,
          coords: stop.deliveryCoords ?? geocodeAddress(stop.address),
          authenticityHash: proofHash([route.id, stop.id, stop.orderNumber, stop.completedAt]),
        } satisfies DriverProofOfDelivery,
      });
      return;
    }

    res.json({ pod });
  })
);

routesRouter.get(
  '/pod',
  asyncHandler(async (req, res) => {
    const workspace = await getWorkspace(driverIdOf(req));
    res.json({ proofs: workspace.proofs });
  })
);
