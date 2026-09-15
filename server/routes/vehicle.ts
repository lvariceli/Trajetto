/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Custo operacional do veículo: manutenções preventivas, desgaste por km,
 * depreciação e alertas de vencimento.
 */

import { Router } from 'express';

import { computeVehicleCostSummary } from '../../src/domain/calc.ts';
import { VEHICLE_SPECS } from '../../src/domain/vehicle.ts';
import type { DriverVehicleMaintenance } from '../../src/types.ts';
import { driverIdOf } from '../lib/context.ts';
import { getWorkspace, mutateWorkspace } from '../lib/db.ts';
import { ApiError, applyPatch, asBody, asyncHandler, num, oneOf, str } from '../lib/http.ts';
import { newId, todayIso } from '../lib/ids.ts';

export const vehicleRouter = Router();

const MAINTENANCE_TYPES = [
  'troca_oleo',
  'pneus',
  'freios',
  'revisao',
  'filtros',
  'correia',
  'seguro',
  'ipva_licenciamento',
  'outros',
] as const;

/** Tabela de referência consultada pelas telas de cadastro de veículo. */
vehicleRouter.get(
  '/vehicle/specs',
  asyncHandler(async (_req, res) => {
    res.json({ specs: Object.values(VEHICLE_SPECS) });
  })
);

vehicleRouter.get(
  '/maintenances',
  asyncHandler(async (req, res) => {
    const workspace = await getWorkspace(driverIdOf(req));
    const maintenances = [...workspace.maintenances].sort((a, b) => b.date.localeCompare(a.date));
    res.json({ maintenances });
  })
);

vehicleRouter.post(
  '/maintenances',
  asyncHandler(async (req, res) => {
    const body = asBody(req.body);

    const maintenance = await mutateWorkspace(driverIdOf(req), (workspace) => {
      const odometerKm = num(body, 'odometerKm', {
        min: 0,
        fallback: workspace.profile.odometerKm ?? 0,
      }) as number;
      const intervalKm = num(body, 'intervalKm', { min: 0 });

      const created: DriverVehicleMaintenance = {
        id: str(body, 'id', { max: 64 }) ?? newId('mnt'),
        date: str(body, 'date', { max: 10 }) ?? todayIso(),
        type: oneOf(body, 'type', MAINTENANCE_TYPES, {
          required: true,
        }) as DriverVehicleMaintenance['type'],
        description: str(body, 'description', { required: true, max: 240 }) as string,
        amount: num(body, 'amount', { required: true, min: 0 }) as number,
        odometerKm,
        intervalKm,
        nextDueKm:
          num(body, 'nextDueKm', { min: 0 }) ??
          (intervalKm ? odometerKm + intervalKm : undefined),
        nextDueDate: str(body, 'nextDueDate', { max: 10 }),
        workshop: str(body, 'workshop', { max: 160 }),
        notes: str(body, 'notes', { max: 500 }),
      };

      workspace.maintenances.unshift(created);
      if (created.odometerKm > (workspace.profile.odometerKm ?? 0)) {
        workspace.profile.odometerKm = created.odometerKm;
      }
      return created;
    });

    res.status(201).json({ maintenance });
  })
);

vehicleRouter.patch(
  '/maintenances/:maintenanceId',
  asyncHandler(async (req, res) => {
    const body = asBody(req.body);
    const patch: Partial<DriverVehicleMaintenance> = {
      date: str(body, 'date', { max: 10 }),
      type: oneOf(body, 'type', MAINTENANCE_TYPES),
      description: str(body, 'description', { max: 240 }),
      amount: num(body, 'amount', { min: 0 }),
      odometerKm: num(body, 'odometerKm', { min: 0 }),
      intervalKm: num(body, 'intervalKm', { min: 0 }),
      nextDueKm: num(body, 'nextDueKm', { min: 0 }),
      nextDueDate: str(body, 'nextDueDate', { max: 10 }),
      workshop: str(body, 'workshop', { max: 160 }),
      notes: str(body, 'notes', { max: 500 }),
    };

    const maintenance = await mutateWorkspace(driverIdOf(req), (workspace) => {
      const target = workspace.maintenances.find((m) => m.id === req.params.maintenanceId);
      if (!target) throw ApiError.notFound('Manutenção não encontrada.');
      applyPatch(target, patch);
      if (patch.intervalKm && !patch.nextDueKm) {
        target.nextDueKm = target.odometerKm + patch.intervalKm;
      }
      return target;
    });

    res.json({ maintenance });
  })
);

vehicleRouter.delete(
  '/maintenances/:maintenanceId',
  asyncHandler(async (req, res) => {
    await mutateWorkspace(driverIdOf(req), (workspace) => {
      const index = workspace.maintenances.findIndex((m) => m.id === req.params.maintenanceId);
      if (index < 0) throw ApiError.notFound('Manutenção não encontrada.');
      workspace.maintenances.splice(index, 1);
    });
    res.status(204).end();
  })
);

/** Apuração de custo por km, depreciação e alertas preventivos. */
vehicleRouter.get(
  '/vehicle/cost-summary',
  asyncHandler(async (req, res) => {
    const workspace = await getWorkspace(driverIdOf(req));
    res.json({
      summary: computeVehicleCostSummary({
        profile: workspace.profile,
        maintenances: workspace.maintenances,
        expenses: workspace.expenses,
        routes: workspace.routes,
      }),
    });
  })
);
