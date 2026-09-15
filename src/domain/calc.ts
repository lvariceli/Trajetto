/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Motor de cálculo do Trajetto Driver.
 *
 * Tudo que o app mostra como dinheiro — rentabilidade da rota, fechamento do
 * dia, custo por km, depreciação — é derivado aqui. O módulo é puro e sem
 * dependências, então o servidor é a fonte da verdade e o app pode reusar as
 * mesmas funções para pré-visualizar valores antes de salvar.
 */

import type {
  DriverArchiveSummary,
  DriverCustomRoute,
  DriverDeliveryStop,
  DriverEfficiencyAnalytics,
  DriverExpense,
  DriverFinanceSummary,
  DriverIncome,
  DriverKmEfficiencyPoint,
  DriverMaintenanceAlert,
  DriverPacingPoint,
  DriverProfileConfig,
  DriverRouteProfitability,
  DriverUtilizationPoint,
  DriverVehicleCostSummary,
  DriverVehicleMaintenance,
} from '../types';
import {
  ANNUAL_DEPRECIATION_RATE,
  FUEL_REFERENCE_PRICE,
  REFERENCE_ANNUAL_KM,
  TIRE_WEAR_BRL_PER_KM,
  getVehicleSpec,
  resolveCapacity,
} from './vehicle';

export const round2 = (value: number): number => Math.round(value * 100) / 100;
const round1 = (value: number): number => Math.round(value * 10) / 10;
const safeDiv = (a: number, b: number): number => (b > 0 ? a / b : 0);

/* ------------------------------- carga ------------------------------------ */

export interface CargoTotals {
  totalStops: number;
  totalPackages: number;
  totalWeightKg: number;
  totalVolumeM3: number;
  capacityKg: number;
  capacityM3: number;
  weightUtilPercent: number;
  volumeUtilPercent: number;
  /** Rótulo usado nos cartões de ocupação. */
  status: 'Capacidade Livre' | 'Ocupação Ideal' | 'Carga Máxima';
}

export const computeCargo = (
  route: DriverCustomRoute,
  profile?: Partial<DriverProfileConfig>
): CargoTotals => {
  const spec = getVehicleSpec(route.vehicleType);
  const { capacityKg, capacityM3 } = resolveCapacity(route.vehicleType, profile);

  const totalPackages = route.stops.reduce((acc, s) => acc + (s.packagesCount || 1), 0);
  const declaredWeight = route.stops.reduce((acc, s) => acc + (s.weightKg || 0), 0);
  const declaredVolume = route.stops.reduce((acc, s) => acc + (s.volumeM3 || 0), 0);

  // Romaneios costumam vir sem peso/cubagem: estimamos pela média da categoria.
  const totalWeightKg = declaredWeight > 0 ? declaredWeight : totalPackages * spec.kgPerPackage;
  const totalVolumeM3 = declaredVolume > 0 ? declaredVolume : totalPackages * spec.m3PerPackage;

  const weightUtilPercent = Math.min(100, round1(safeDiv(totalWeightKg, capacityKg) * 100));
  const volumeUtilPercent = Math.min(100, round1(safeDiv(totalVolumeM3, capacityM3) * 100));
  const peak = Math.max(weightUtilPercent, volumeUtilPercent);

  return {
    totalStops: route.stops.length,
    totalPackages,
    totalWeightKg: round1(totalWeightKg),
    totalVolumeM3: round2(totalVolumeM3),
    capacityKg,
    capacityM3,
    weightUtilPercent,
    volumeUtilPercent,
    status: peak > 92 ? 'Carga Máxima' : peak >= 75 ? 'Ocupação Ideal' : 'Capacidade Livre',
  };
};

/* --------------------------- rentabilidade -------------------------------- */

/** Combustível previsto para rodar a distância da rota. */
export const computeFuel = (
  route: DriverCustomRoute,
  profile?: Partial<DriverProfileConfig>
): { liters: number; pricePerLiter: number; cost: number; kmPerLiter: number } => {
  const spec = getVehicleSpec(route.vehicleType);
  const kmPerLiter = route.vehicleKmPerLiter || profile?.avgConsumption || spec.avgKmPerLiter;
  const pricePerLiter =
    route.fuelPricePerLiter || profile?.defaultFuelPrice || FUEL_REFERENCE_PRICE[spec.fuelType];
  const liters = safeDiv(route.totalDistanceKm, kmPerLiter);
  return {
    liters: round2(liters),
    pricePerLiter: round2(pricePerLiter),
    cost: round2(liters * pricePerLiter),
    kmPerLiter: round2(kmPerLiter),
  };
};

/**
 * Lucro líquido real no bolso da rota.
 *
 * Receita = diária base + soma do que cada parada paga. Uma parada com insucesso
 * não remunera, então o bruto de uma rota finalizada considera apenas entregas
 * efetivadas; enquanto a rota está aberta, projetamos todas as paradas.
 */
export const computeProfitability = (
  route: DriverCustomRoute,
  profile?: Partial<DriverProfileConfig>
): DriverRouteProfitability => {
  const fixedFee = route.fixedFeePerDelivery ?? profile?.defaultFeePerDelivery ?? 0;
  const isClosed = route.status === 'finalizada';

  const payableStops = isClosed
    ? route.stops.filter((s) => s.status === 'entregue')
    : route.stops.filter((s) => s.status !== 'insucesso');

  const deliveriesEarnings = payableStops.reduce(
    (acc, s) => acc + (s.expectedEarnings ?? fixedFee),
    0
  );
  const dailyBase = route.dailyBaseEarnings || 0;
  const grossEarnings = dailyBase + deliveriesEarnings;

  const fuel = computeFuel(route, profile);
  const tolls = route.estimatedTolls || 0;
  const otherCosts = route.estimatedOtherCosts || 0;
  const totalCosts = fuel.cost + tolls + otherCosts;
  const netProfit = grossEarnings - totalCosts;

  return {
    routeId: route.id,
    stopsCount: route.stops.length,
    deliveredCount: route.stops.filter((s) => s.status === 'entregue').length,
    grossEarnings: round2(grossEarnings),
    dailyBase: round2(dailyBase),
    deliveriesEarnings: round2(deliveriesEarnings),
    litersNeeded: fuel.liters,
    fuelCost: fuel.cost,
    tolls: round2(tolls),
    otherCosts: round2(otherCosts),
    totalCosts: round2(totalCosts),
    netProfit: round2(netProfit),
    netPerKm: round2(safeDiv(netProfit, route.totalDistanceKm)),
    netPerStop: round2(safeDiv(netProfit, route.stops.length)),
    marginPercent: round1(safeDiv(netProfit, grossEarnings) * 100),
    distanceKm: round2(route.totalDistanceKm),
  };
};

/* ---------------------------- eficiência ---------------------------------- */

const shortName = (name: string): string => (name.length > 18 ? name.slice(0, 18) + '…' : name);

export const computeUtilizationSeries = (
  routes: DriverCustomRoute[],
  profile?: Partial<DriverProfileConfig>
): DriverUtilizationPoint[] =>
  routes.map((route) => {
    const cargo = computeCargo(route, profile);
    const profit = computeProfitability(route, profile);
    return {
      routeId: route.id,
      name: shortName(route.name),
      fullName: route.name,
      date: route.date,
      totalStops: cargo.totalStops,
      totalPackages: cargo.totalPackages,
      totalWeightKg: cargo.totalWeightKg,
      capacityKg: cargo.capacityKg,
      weightUtilPercent: cargo.weightUtilPercent,
      totalVolumeM3: cargo.totalVolumeM3,
      capacityM3: cargo.capacityM3,
      volumeUtilPercent: cargo.volumeUtilPercent,
      status: cargo.status,
      netEarnings: profit.netProfit,
      earningsPerKm: profit.netPerKm,
    };
  });

/**
 * KM desordenado (como o romaneio chega) versus KM otimizado pelo Trajetto.
 * Quando a rota ainda não foi otimizada, projetamos o ganho típico observado
 * na operação (21%) para que o motorista veja o que deixa na mesa.
 */
export const PROJECTED_OPTIMIZATION_GAIN = 0.21;

export const computeKmEfficiencySeries = (
  routes: DriverCustomRoute[],
  profile?: Partial<DriverProfileConfig>
): DriverKmEfficiencyPoint[] =>
  routes.map((route) => {
    const optimizedKm = route.totalDistanceKm;
    const manualKm =
      route.manualDistanceKm ??
      (route.savedDistanceKm
        ? optimizedKm + route.savedDistanceKm
        : round2(optimizedKm / (1 - PROJECTED_OPTIMIZATION_GAIN)));
    const savedKm = Math.max(0, round2(manualKm - optimizedKm));
    const fuel = computeFuel(route, profile);
    const savedLiters = round2(safeDiv(savedKm, fuel.kmPerLiter));
    const profit = computeProfitability(route, profile);

    return {
      routeId: route.id,
      name: shortName(route.name),
      manualKm: round1(manualKm),
      optimizedKm: round1(optimizedKm),
      savedKm,
      savedPercent: round1(safeDiv(savedKm, manualKm) * 100),
      savedLiters,
      savedBrl: round2(savedLiters * fuel.pricePerLiter),
      netPerKm: profit.netPerKm,
    };
  });

/** Janela operacional padrão da última milha. */
const PACING_HOURS = [
  '08:00',
  '09:00',
  '10:00',
  '11:00',
  '12:00',
  '13:00',
  '14:00',
  '15:00',
  '16:00',
  '17:00',
];

/**
 * Curva acumulada de entregas x meta do algoritmo.
 * A meta distribui as paradas linearmente na janela; o realizado usa o horário
 * de baixa registrado em cada parada.
 */
export const computePacingSeries = (route?: DriverCustomRoute): DriverPacingPoint[] => {
  const stops = route?.stops ?? [];
  const total = stops.length;

  return PACING_HOURS.map((hour, index) => {
    const cutoff = Number(hour.slice(0, 2));
    const executadas = stops.filter((s) => {
      if (s.status !== 'entregue' || !s.completedAt) return false;
      return Number(s.completedAt.slice(0, 2)) <= cutoff;
    }).length;
    const meta = Math.round((total * (index + 1)) / PACING_HOURS.length);
    return { hour, executadas, meta };
  });
};

export const computeEfficiencyAnalytics = (
  routes: DriverCustomRoute[],
  currentRoute?: DriverCustomRoute,
  profile?: Partial<DriverProfileConfig>
): DriverEfficiencyAnalytics => {
  const utilization = computeUtilizationSeries(routes, profile);
  const kmEfficiency = computeKmEfficiencySeries(routes, profile);

  const savedKm = kmEfficiency.reduce((acc, p) => acc + p.savedKm, 0);
  const manualKm = kmEfficiency.reduce((acc, p) => acc + p.manualKm, 0);

  return {
    utilization,
    kmEfficiency,
    pacing: computePacingSeries(currentRoute ?? routes[0]),
    totals: {
      savedKm: round1(savedKm),
      savedPercent: round1(safeDiv(savedKm, manualKm) * 100),
      savedLiters: round2(kmEfficiency.reduce((acc, p) => acc + p.savedLiters, 0)),
      savedBrl: round2(kmEfficiency.reduce((acc, p) => acc + p.savedBrl, 0)),
      avgVolumeUtilPercent: round1(
        safeDiv(
          utilization.reduce((acc, p) => acc + p.volumeUtilPercent, 0),
          utilization.length
        )
      ),
      avgWeightUtilPercent: round1(
        safeDiv(
          utilization.reduce((acc, p) => acc + p.weightUtilPercent, 0),
          utilization.length
        )
      ),
    },
  };
};

/* ----------------------------- financeiro --------------------------------- */

const EXPENSE_CATEGORIES: Array<DriverExpense['category']> = [
  'combustivel',
  'pedagio',
  'alimentacao',
  'manutencao',
  'outros',
];

const inRange = (date: string | undefined, from: string, to: string): boolean =>
  !!date && date >= from && date <= to;

export const computeFinanceSummary = (params: {
  from: string;
  to: string;
  label: string;
  routes: DriverCustomRoute[];
  expenses: DriverExpense[];
  incomes: DriverIncome[];
}): DriverFinanceSummary => {
  const { from, to, label } = params;
  const routes = params.routes.filter((r) => inRange(r.dateIso, from, to));
  const expenses = params.expenses.filter((e) => inRange(e.date, from, to));
  const incomes = params.incomes.filter((e) => inRange(e.date, from, to));

  const grossRevenue = incomes.reduce((acc, i) => acc + i.amount, 0);
  const receivedRevenue = incomes
    .filter((i) => i.status === 'recebido')
    .reduce((acc, i) => acc + i.amount, 0);

  const expensesByCategory = EXPENSE_CATEGORIES.reduce(
    (acc, category) => {
      acc[category] = round2(
        expenses.filter((e) => e.category === category).reduce((sum, e) => sum + e.amount, 0)
      );
      return acc;
    },
    {} as Record<DriverExpense['category'], number>
  );

  const totalExpenses = round2(expenses.reduce((acc, e) => acc + e.amount, 0));
  const netProfit = round2(grossRevenue - totalExpenses);

  const allStops = routes.flatMap((r) => r.stops);
  const deliveredStops = allStops.filter((s) => s.status === 'entregue').length;
  const failedStops = allStops.filter((s) => s.status === 'insucesso').length;
  const closedStops = deliveredStops + failedStops;
  const distanceKm = round1(routes.reduce((acc, r) => acc + r.totalDistanceKm, 0));

  // Série diária para o gráfico de conciliação do resumo.
  const dayKeys = Array.from(
    new Set([...incomes.map((i) => i.date), ...expenses.map((e) => e.date)])
  ).sort();
  const daily = dayKeys.map((date) => {
    const revenue = round2(
      incomes.filter((i) => i.date === date).reduce((acc, i) => acc + i.amount, 0)
    );
    const spend = round2(
      expenses.filter((e) => e.date === date).reduce((acc, e) => acc + e.amount, 0)
    );
    return { date, revenue, expenses: spend, net: round2(revenue - spend) };
  });

  return {
    period: { from, to, label },
    grossRevenue: round2(grossRevenue),
    receivedRevenue: round2(receivedRevenue),
    pendingRevenue: round2(grossRevenue - receivedRevenue),
    expensesByCategory,
    totalExpenses,
    netProfit,
    marginPercent: round1(safeDiv(netProfit, grossRevenue) * 100),
    routesCount: routes.length,
    deliveredStops,
    failedStops,
    successRatePercent: round1(safeDiv(deliveredStops, closedStops) * 100),
    distanceKm,
    netPerKm: round2(safeDiv(netProfit, distanceKm)),
    daily,
  };
};

export const computeArchiveSummary = (
  routes: DriverCustomRoute[],
  profile?: Partial<DriverProfileConfig>
): DriverArchiveSummary => {
  const stops = routes.flatMap((r) => r.stops);
  const deliveredStops = stops.filter((s) => s.status === 'entregue').length;
  const failedStops = stops.filter((s) => s.status === 'insucesso').length;
  const closed = deliveredStops + failedStops;
  const profits = routes.map((r) => computeProfitability(r, profile));

  return {
    routesCount: routes.length,
    totalStops: stops.length,
    deliveredStops,
    failedStops,
    successRatePercent: round1(safeDiv(deliveredStops, closed) * 100),
    distanceKm: round1(routes.reduce((acc, r) => acc + r.totalDistanceKm, 0)),
    grossRevenue: round2(profits.reduce((acc, p) => acc + p.grossEarnings, 0)),
    totalCosts: round2(profits.reduce((acc, p) => acc + p.totalCosts, 0)),
    netProfit: round2(profits.reduce((acc, p) => acc + p.netProfit, 0)),
  };
};

/* --------------------------- custo do veículo ----------------------------- */

const MAINTENANCE_LABELS: Record<DriverVehicleMaintenance['type'], string> = {
  troca_oleo: 'Troca de óleo e filtros',
  pneus: 'Pneus',
  freios: 'Freios',
  revisao: 'Revisão geral',
  filtros: 'Filtros',
  correia: 'Correia / distribuição',
  seguro: 'Seguro',
  ipva_licenciamento: 'IPVA e licenciamento',
  outros: 'Outros',
};

/** Intervalo preventivo padrão quando o lançamento não informa um. */
const DEFAULT_INTERVAL_KM: Partial<Record<DriverVehicleMaintenance['type'], number>> = {
  troca_oleo: 10000,
  pneus: 60000,
  freios: 40000,
  revisao: 20000,
  filtros: 20000,
  correia: 80000,
};

/** A partir de quantos km restantes o item entra em estado de atenção. */
const WARNING_WINDOW_KM = 1500;

export const computeMaintenanceAlerts = (
  maintenances: DriverVehicleMaintenance[],
  odometerKm: number
): DriverMaintenanceAlert[] => {
  const tracked = Object.keys(DEFAULT_INTERVAL_KM) as Array<DriverVehicleMaintenance['type']>;

  return tracked.map((type) => {
    const history = maintenances
      .filter((m) => m.type === type)
      .sort((a, b) => b.odometerKm - a.odometerKm);
    const last = history[0];

    if (!last) {
      return {
        type,
        label: MAINTENANCE_LABELS[type],
        lastOdometerKm: null,
        nextDueKm: null,
        remainingKm: null,
        status: 'sem_registro' as const,
        lastDate: null,
        lastAmount: null,
      };
    }

    const interval = last.intervalKm ?? DEFAULT_INTERVAL_KM[type] ?? 20000;
    const nextDueKm = last.nextDueKm ?? last.odometerKm + interval;
    const remainingKm = Math.round(nextDueKm - odometerKm);

    return {
      type,
      label: MAINTENANCE_LABELS[type],
      lastOdometerKm: last.odometerKm,
      nextDueKm,
      remainingKm,
      status:
        remainingKm <= 0
          ? ('vencido' as const)
          : remainingKm <= WARNING_WINDOW_KM
            ? ('proximo' as const)
            : ('em_dia' as const),
      lastDate: last.date,
      lastAmount: last.amount,
    };
  });
};

/**
 * Custo real de rodar o veículo, em R$/km.
 *
 * Soma quatro parcelas que o entregador normalmente só percebe quando a conta
 * chega: manutenção rateada pelos km monitorados, combustível lançado, desgaste
 * de pneu pela categoria e depreciação linear do valor de mercado.
 */
export const computeVehicleCostSummary = (params: {
  profile: Partial<DriverProfileConfig>;
  maintenances: DriverVehicleMaintenance[];
  expenses: DriverExpense[];
  routes: DriverCustomRoute[];
}): DriverVehicleCostSummary => {
  const { profile, maintenances, expenses, routes } = params;
  const vehicleType = profile.vehicleType ?? 'van';
  const odometerKm = profile.odometerKm ?? 0;

  const monitoredKm = round1(Math.max(routes.reduce((acc, r) => acc + r.totalDistanceKm, 0), 1));

  const maintenanceTotalBrl = round2(maintenances.reduce((acc, m) => acc + m.amount, 0));
  // Manutenção é rateada pela janela de km coberta pelos próprios lançamentos.
  const maintenanceSpanKm = (() => {
    const odos = maintenances.map((m) => m.odometerKm).filter((v) => v > 0);
    if (odos.length < 2) return Math.max(monitoredKm, 1);
    return Math.max(Math.max(...odos) - Math.min(...odos), 1);
  })();

  const fuelTotalBrl = round2(
    expenses.filter((e) => e.category === 'combustivel').reduce((acc, e) => acc + e.amount, 0)
  );
  const tollsTotalBrl = round2(
    expenses.filter((e) => e.category === 'pedagio').reduce((acc, e) => acc + e.amount, 0)
  );

  const vehicleValueBrl = profile.vehicleValueBrl ?? 0;
  const depreciationRate = ANNUAL_DEPRECIATION_RATE[vehicleType];
  const depreciationPerKm = round2(safeDiv(vehicleValueBrl * depreciationRate, REFERENCE_ANNUAL_KM));
  const vehicleAgeYears = profile.vehicleYear
    ? Math.max(0, new Date().getFullYear() - profile.vehicleYear)
    : 0;
  const depreciationAccumulatedBrl = round2(
    vehicleValueBrl > 0
      ? vehicleValueBrl - vehicleValueBrl * (1 - depreciationRate) ** vehicleAgeYears
      : 0
  );

  const maintenanceCostPerKm = round2(safeDiv(maintenanceTotalBrl, maintenanceSpanKm));
  const fuelCostPerKm = round2(safeDiv(fuelTotalBrl, monitoredKm));
  const tireWearCostPerKm = TIRE_WEAR_BRL_PER_KM[vehicleType];

  return {
    odometerKm,
    monitoredKm,
    maintenanceTotalBrl,
    maintenanceCostPerKm,
    fuelTotalBrl,
    fuelCostPerKm,
    tollsTotalBrl,
    tireWearCostPerKm,
    depreciationPerKm,
    depreciationAccumulatedBrl,
    estimatedVehicleValueBrl: round2(vehicleValueBrl - depreciationAccumulatedBrl),
    totalCostPerKm: round2(
      maintenanceCostPerKm + fuelCostPerKm + tireWearCostPerKm + depreciationPerKm
    ),
    alerts: computeMaintenanceAlerts(maintenances, odometerKm),
  };
};

/* ------------------------------ utilidades -------------------------------- */

export const isStopClosed = (stop: DriverDeliveryStop): boolean =>
  stop.status === 'entregue' || stop.status === 'insucesso';

export const routeProgress = (route: DriverCustomRoute) => {
  const total = route.stops.length;
  const delivered = route.stops.filter((s) => s.status === 'entregue').length;
  const failed = route.stops.filter((s) => s.status === 'insucesso').length;
  const pending = total - delivered - failed;
  return {
    total,
    delivered,
    failed,
    pending,
    percent: total > 0 ? Math.round(((delivered + failed) / total) * 100) : 0,
  };
};
