/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Tabela de referência de veículos de última milha.
 * Servidor e app consultam esta mesma fonte para que a ocupação exibida nos
 * gráficos seja idêntica à apurada na API.
 */

import type { DriverProfileConfig, DriverVehicleSpec, DriverVehicleType } from '../types';

export const VEHICLE_SPECS: Record<DriverVehicleType, DriverVehicleSpec> = {
  moto: {
    type: 'moto',
    label: 'Moto Cargo / Bau 90L',
    capacityKg: 35,
    capacityM3: 0.25,
    avgKmPerLiter: 32,
    fuelType: 'gasolina',
    m3PerPackage: 0.01,
    kgPerPackage: 1.5,
  },
  carro: {
    type: 'carro',
    label: 'Fiorino / Kangoo / Utilitário Leve',
    capacityKg: 650,
    capacityM3: 3.2,
    avgKmPerLiter: 12,
    fuelType: 'gasolina',
    m3PerPackage: 0.05,
    kgPerPackage: 8.5,
  },
  van: {
    type: 'van',
    label: 'Van / Furgão (Sprinter, Master, Ducato)',
    capacityKg: 1500,
    capacityM3: 10.5,
    avgKmPerLiter: 9.5,
    fuelType: 'diesel',
    m3PerPackage: 0.12,
    kgPerPackage: 16.5,
  },
  vuc: {
    type: 'vuc',
    label: 'VUC / Caminhão 3-4',
    capacityKg: 2400,
    capacityM3: 15,
    avgKmPerLiter: 7.5,
    fuelType: 'diesel',
    m3PerPackage: 0.12,
    kgPerPackage: 16.5,
  },
  caminhao: {
    type: 'caminhao',
    label: 'Toco / Caminhão Médio',
    capacityKg: 8000,
    capacityM3: 38,
    avgKmPerLiter: 4.8,
    fuelType: 'diesel',
    m3PerPackage: 0.12,
    kgPerPackage: 16.5,
  },
};

export const getVehicleSpec = (type?: DriverVehicleType | null): DriverVehicleSpec =>
  VEHICLE_SPECS[type ?? 'van'] ?? VEHICLE_SPECS.van;

/**
 * Capacidade efetiva: o motorista pode declarar a cubagem real do baú no
 * perfil; caso contrário caímos na referência da categoria.
 */
export const resolveCapacity = (
  type: DriverVehicleType | undefined,
  profile?: Partial<DriverProfileConfig>
): { capacityKg: number; capacityM3: number; label: string } => {
  const spec = getVehicleSpec(type);
  const sameVehicle = !profile?.vehicleType || profile.vehicleType === spec.type;
  return {
    capacityKg: (sameVehicle && profile?.capacityKg) || spec.capacityKg,
    capacityM3: (sameVehicle && profile?.capacityM3) || spec.capacityM3,
    label: (sameVehicle && profile?.vehicleModel) || spec.label,
  };
};

/** Preço médio de referência por combustível (fallback quando não informado). */
export const FUEL_REFERENCE_PRICE: Record<DriverVehicleSpec['fuelType'], number> = {
  gasolina: 6.29,
  etanol: 4.39,
  diesel: 6.12,
  gnv: 4.69,
};

/**
 * Custo de desgaste de pneu por km, por categoria. Deriva do preço médio do
 * jogo dividido pela vida útil típica em rodagem urbana com carga.
 */
export const TIRE_WEAR_BRL_PER_KM: Record<DriverVehicleType, number> = {
  moto: 0.035,
  carro: 0.055,
  van: 0.072,
  vuc: 0.11,
  caminhao: 0.18,
};

/** Depreciação anual média do valor de mercado, por categoria. */
export const ANNUAL_DEPRECIATION_RATE: Record<DriverVehicleType, number> = {
  moto: 0.09,
  carro: 0.1,
  van: 0.11,
  vuc: 0.12,
  caminhao: 0.09,
};

/** Rodagem anual de referência de um entregador em tempo integral. */
export const REFERENCE_ANNUAL_KM = 42000;
