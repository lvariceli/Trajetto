/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Perfil do motorista, veículo, dados bancários e transportadoras parceiras.
 */

import { Router } from 'express';

import type { DriverPartnerCarrier, DriverProfileConfig } from '../../src/types.ts';
import { driverIdOf } from '../lib/context.ts';
import { getWorkspace, mutateWorkspace } from '../lib/db.ts';
import { ApiError, applyPatch, asBody, asyncHandler, num, oneOf, str } from '../lib/http.ts';
import { newId } from '../lib/ids.ts';

export const profileRouter = Router();

const VEHICLE_TYPES = ['moto', 'carro', 'van', 'vuc', 'caminhao'] as const;
const FUEL_TYPES = ['gasolina', 'etanol', 'diesel', 'gnv'] as const;
const PIX_TYPES = ['cpf', 'telefone', 'email', 'aleatoria'] as const;

/** Monta um patch de perfil a partir do corpo, ignorando campos ausentes. */
const readProfilePatch = (raw: unknown): Partial<DriverProfileConfig> => {
  const body = asBody(raw);
  const patch: Partial<DriverProfileConfig> = {
    name: str(body, 'name', { max: 120 }),
    cpf: str(body, 'cpf', { max: 20 }),
    phone: str(body, 'phone', { max: 30 }),
    cnh: str(body, 'cnh', { max: 20 }),
    cnhCategory: str(body, 'cnhCategory', { max: 4 }),
    vehicleType: oneOf(body, 'vehicleType', VEHICLE_TYPES),
    vehicleModel: str(body, 'vehicleModel', { max: 120 }),
    plate: str(body, 'plate', { max: 12 }),
    vehicleYear: num(body, 'vehicleYear', { min: 1970, max: 2100 }),
    vehicleValueBrl: num(body, 'vehicleValueBrl', { min: 0 }),
    odometerKm: num(body, 'odometerKm', { min: 0 }),
    capacityKg: num(body, 'capacityKg', { min: 0 }),
    capacityM3: num(body, 'capacityM3', { min: 0 }),
    fuelType: oneOf(body, 'fuelType', FUEL_TYPES),
    avgConsumption: num(body, 'avgConsumption', { min: 0.1, max: 100 }),
    pixType: oneOf(body, 'pixType', PIX_TYPES),
    pixKey: str(body, 'pixKey', { max: 140 }),
    defaultFeePerDelivery: num(body, 'defaultFeePerDelivery', { min: 0 }),
    defaultDailyBase: num(body, 'defaultDailyBase', { min: 0 }),
    defaultFuelPrice: num(body, 'defaultFuelPrice', { min: 0 }),
    defaultEstimatedTolls: num(body, 'defaultEstimatedTolls', { min: 0 }),
  };
  return patch;
};

profileRouter.get(
  '/profile',
  asyncHandler(async (req, res) => {
    const workspace = await getWorkspace(driverIdOf(req));
    res.json({ profile: workspace.profile });
  })
);

profileRouter.put(
  '/profile',
  asyncHandler(async (req, res) => {
    const patch = readProfilePatch(req.body);
    const profile = await mutateWorkspace(driverIdOf(req), (workspace) =>
      applyPatch(workspace.profile, patch)
    );
    res.json({ profile });
  })
);

/* ------------------------- transportadoras parceiras ---------------------- */

const readCarrierPatch = (raw: unknown, requireName: boolean): Partial<DriverPartnerCarrier> => {
  const body = asBody(raw);
  return {
    name: str(body, 'name', { required: requireName, max: 120 }),
    ratePerDelivery: num(body, 'ratePerDelivery', { min: 0 }),
    dailyBaseFee: num(body, 'dailyBaseFee', { min: 0 }),
    hubAddress: str(body, 'hubAddress', { max: 240 }),
    notes: str(body, 'notes', { max: 500 }),
    color: str(body, 'color', { max: 160 }),
  };
};

profileRouter.get(
  '/carriers',
  asyncHandler(async (req, res) => {
    const workspace = await getWorkspace(driverIdOf(req));
    res.json({ carriers: workspace.carriers });
  })
);

profileRouter.post(
  '/carriers',
  asyncHandler(async (req, res) => {
    const patch = readCarrierPatch(req.body, true);
    const carrier = await mutateWorkspace(driverIdOf(req), (workspace) => {
      const created: DriverPartnerCarrier = {
        id: str(asBody(req.body), 'id', { max: 64 }) ?? newId('car'),
        name: patch.name as string,
        ratePerDelivery: patch.ratePerDelivery ?? 0,
        dailyBaseFee: patch.dailyBaseFee ?? 0,
        hubAddress: patch.hubAddress,
        notes: patch.notes,
        color: patch.color ?? 'bg-blue-500/20 text-blue-300 border-blue-500/40',
      };
      if (workspace.carriers.some((c) => c.id === created.id)) {
        throw ApiError.conflict(`Já existe uma transportadora com o id "${created.id}".`);
      }
      workspace.carriers.push(created);
      return created;
    });
    res.status(201).json({ carrier });
  })
);

profileRouter.patch(
  '/carriers/:carrierId',
  asyncHandler(async (req, res) => {
    const patch = readCarrierPatch(req.body, false);
    const carrier = await mutateWorkspace(driverIdOf(req), (workspace) => {
      const target = workspace.carriers.find((c) => c.id === req.params.carrierId);
      if (!target) throw ApiError.notFound('Transportadora não encontrada.');
      return applyPatch(target, patch);
    });
    res.json({ carrier });
  })
);

profileRouter.delete(
  '/carriers/:carrierId',
  asyncHandler(async (req, res) => {
    await mutateWorkspace(driverIdOf(req), (workspace) => {
      const index = workspace.carriers.findIndex((c) => c.id === req.params.carrierId);
      if (index < 0) throw ApiError.notFound('Transportadora não encontrada.');
      workspace.carriers.splice(index, 1);
    });
    res.status(204).end();
  })
);
