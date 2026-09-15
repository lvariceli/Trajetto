import React, { useState } from 'react';
import { DriverCustomRoute } from '../types';

interface RouteProfitabilityCalculatorProps {
  route: DriverCustomRoute;
  onUpdateRoutePricing: (updatedFields: Partial<DriverCustomRoute>, applyToAllStops?: boolean) => void;
  onSyncToFinance?: (gross: number, expenses: { fuel: number; tolls: number; others: number }) => void;
}

export const RouteProfitabilityCalculator: React.FC<RouteProfitabilityCalculatorProps> = ({
  route,
  onUpdateRoutePricing,
  onSyncToFinance,
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Editable parameters local state (synced with route or initialized)
  const [feePerDelivery, setFeePerDelivery] = useState<number>(
    route.fixedFeePerDelivery ?? (route.stops[0]?.expectedEarnings || 15.0)
  );
  const [dailyBase, setDailyBase] = useState<number>(route.dailyBaseEarnings ?? 0);
  const [estimatedTolls, setEstimatedTolls] = useState<number>(route.estimatedTolls ?? 0);
  const [fuelPrice, setFuelPrice] = useState<number>(route.fuelPricePerLiter ?? 6.12);
  const [kmPerLiter, setKmPerLiter] = useState<number>(route.vehicleKmPerLiter ?? 9.5);
  const [otherCosts, setOtherCosts] = useState<number>(route.estimatedOtherCosts ?? 0);

  const showFeedback = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3000);
  };

  // Calculations
  const totalStops = route.stops.length;
  const deliveredStops = route.stops.filter((s) => s.status === 'entregue').length;

  // Gross Earnings:
  // Calculate either from each stop's individual expectedEarnings or from feePerDelivery * totalStops
  const deliveriesGross = route.stops.reduce(
    (acc, s) => acc + (s.expectedEarnings !== undefined ? s.expectedEarnings : feePerDelivery),
    0
  );
  const grossEstimatedTotal = deliveriesGross + dailyBase;

  // Realized gross so far (from completed deliveries)
  const realizedDeliveriesGross = route.stops
    .filter((s) => s.status === 'entregue')
    .reduce((acc, s) => acc + (s.expectedEarnings !== undefined ? s.expectedEarnings : feePerDelivery), 0);
  const grossRealizedTotal = realizedDeliveriesGross + (deliveredStops > 0 ? dailyBase : 0);

  // Fuel Cost Calculation:
  const distanceKm = route.totalDistanceKm || 0;
  const litersRequired = kmPerLiter > 0 ? distanceKm / kmPerLiter : 0;
  const estimatedFuelCost = litersRequired * fuelPrice;

  // Total Estimated Costs:
  const totalEstimatedCosts = estimatedFuelCost + estimatedTolls + otherCosts;

  // Net Profit (Lucro Líquido Real no Bolso):
  const netEstimatedEarnings = grossEstimatedTotal - totalEstimatedCosts;
  const profitMarginPercent =
    grossEstimatedTotal > 0 ? Math.round((netEstimatedEarnings / grossEstimatedTotal) * 100) : 0;

  const netPerStop = totalStops > 0 ? netEstimatedEarnings / totalStops : 0;
  const netPerKm = distanceKm > 0 ? netEstimatedEarnings / distanceKm : 0;

  // Proportion percentages for visual bar
  const fuelPercent = grossEstimatedTotal > 0 ? Math.min(100, Math.round((estimatedFuelCost / grossEstimatedTotal) * 100)) : 0;
  const tollPercent = grossEstimatedTotal > 0 ? Math.min(100, Math.round((estimatedTolls / grossEstimatedTotal) * 100)) : 0;
  const netPercent = Math.max(0, 100 - fuelPercent - tollPercent);

  // Handlers
  const handleApplyFeeToAllStops = () => {
    onUpdateRoutePricing(
      {
        fixedFeePerDelivery: feePerDelivery,
        dailyBaseEarnings: dailyBase,
        estimatedTolls,
        fuelPricePerLiter: fuelPrice,
        vehicleKmPerLiter: kmPerLiter,
        estimatedOtherCosts: otherCosts,
      },
      true // apply to all stops
    );
    showFeedback(`Taxa de R$ ${feePerDelivery.toFixed(2)} aplicada a todas as ${totalStops} paradas!`);
  };

  const handleSaveParameters = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateRoutePricing(
      {
        fixedFeePerDelivery: feePerDelivery,
        dailyBaseEarnings: dailyBase,
        estimatedTolls,
        fuelPricePerLiter: fuelPrice,
        vehicleKmPerLiter: kmPerLiter,
        estimatedOtherCosts: otherCosts,
      },
      false
    );
    showFeedback('Parâmetros e estimativas da rota atualizados!');
  };

  const handleSyncToFinanceClick = () => {
    if (onSyncToFinance) {
      onSyncToFinance(grossEstimatedTotal, {
        fuel: estimatedFuelCost,
        tolls: estimatedTolls,
        others: otherCosts,
      });
      showFeedback('Valores da rota sincronizados com seu módulo Financeiro!');
    }
  };

  return (
    <div className="p-4.5 sm:p-5 rounded-3xl bg-gradient-to-br from-surface-container-high via-surface-container-high to-surface-container border-2 border-secondary/35 shadow-lg flex flex-col gap-4">
      {/* Toast Feedback */}
      {toastMsg && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 bg-inverse-surface text-inverse-on-surface px-4 py-2 rounded-full shadow-2xl font-label-md text-label-md flex items-center gap-2 border border-outline-variant/30 animate-in fade-in slide-in-from-top-3">
          <span className="material-symbols-outlined text-secondary text-[20px]">check_circle</span>
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Header of the Calculator */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-outline-variant/20 pb-3.5">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-secondary/15 text-secondary flex items-center justify-center font-bold">
              <span className="material-symbols-outlined text-[22px]">calculate</span>
            </div>
            <div>
              <h3 className="font-headline-md font-bold text-on-surface flex items-center gap-2">
                <span>Calculadora de Rentabilidade da Rota</span>
                <span className="px-2 py-0.5 rounded-full bg-secondary/20 text-secondary font-mono text-[11px] font-bold">
                  Bruto vs. Líquido
                </span>
              </h3>
              <p className="text-body-sm text-on-surface-variant">
                Ganho fixo por entrega com dedução automática de combustível ({distanceKm} km) e pedágios.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            className="px-3 py-1.5 rounded-xl bg-surface-container hover:bg-surface-container-highest text-on-surface text-body-sm font-semibold flex items-center gap-1.5 transition-colors border border-outline-variant/25"
          >
            <span className="material-symbols-outlined text-[18px]">
              {isExpanded ? 'expand_less' : 'tune'}
            </span>
            <span>{isExpanded ? 'Ocultar Parâmetros' : 'Ajustar Custos & Taxa'}</span>
          </button>

          {onSyncToFinance && (
            <button
              type="button"
              onClick={handleSyncToFinanceClick}
              className="px-3 py-1.5 rounded-xl bg-primary-container text-on-primary-container text-body-sm font-bold flex items-center gap-1.5 hover:brightness-105 transition-all shadow-sm"
              title="Lançar valores desta rota no seu extrato financeiro"
            >
              <span className="material-symbols-outlined text-[18px]">sync_alt</span>
              <span className="hidden sm:inline">Lançar no Financeiro</span>
            </button>
          )}
        </div>
      </div>

      {/* 3 High-Impact Cards: BRUTO vs CUSTOS vs LÍQUIDO NO BOLSO */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        {/* 1. FATURAMENTO BRUTO */}
        <div className="p-4 rounded-2xl bg-surface-container border border-outline-variant/30 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-label-sm font-semibold text-on-surface-variant flex items-center gap-1">
                <span className="material-symbols-outlined text-[16px] text-primary">local_shipping</span>
                Faturamento Bruto
              </span>
              <span className="px-2 py-0.5 rounded-full bg-surface-container-high text-[11px] font-bold text-on-surface-variant">
                {totalStops} entregas
              </span>
            </div>

            <div className="mt-2">
              <span className="font-headline-lg text-headline-lg font-extrabold text-on-surface block leading-none">
                R$ {grossEstimatedTotal.toFixed(2)}
              </span>
              <span className="text-[12px] text-on-surface-variant mt-1.5 block leading-tight">
                {totalStops} paradas × <strong>R$ {feePerDelivery.toFixed(2)}</strong>
                {dailyBase > 0 && ` + R$ ${dailyBase.toFixed(2)} diária`}
              </span>
            </div>
          </div>

          {/* Quick inline fee input */}
          <div className="mt-3 pt-2.5 border-t border-outline-variant/15 flex items-center gap-2">
            <div className="flex-1">
              <label className="text-[11px] font-semibold text-secondary block">
                Valor por entrega:
              </label>
              <div className="relative mt-0.5">
                <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant text-[12px] font-bold">
                  R$
                </span>
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  value={feePerDelivery}
                  onChange={(e) => setFeePerDelivery(Number(e.target.value))}
                  className="w-full pl-7 pr-2 py-1 rounded-lg bg-surface-container-high border border-secondary/40 text-secondary font-bold text-body-sm focus:outline-none focus:ring-1 focus:ring-secondary"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={handleApplyFeeToAllStops}
              className="mt-4 px-2.5 py-1.5 rounded-lg bg-secondary text-on-secondary font-bold text-[11px] hover:brightness-105 transition-all shadow-sm shrink-0"
              title="Aplica este valor a todas as paradas da rota atual"
            >
              Aplicar a Todas
            </button>
          </div>
        </div>

        {/* 2. CUSTOS ESTIMADOS (DEDUÇÃO) */}
        <div className="p-4 rounded-2xl bg-surface-container border border-error/25 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-label-sm font-semibold text-error flex items-center gap-1">
                <span className="material-symbols-outlined text-[16px]">local_gas_station</span>
                Custos Operacionais
              </span>
              <span className="px-2 py-0.5 rounded-full bg-error/15 text-[11px] font-bold text-error">
                Dedução Prevista
              </span>
            </div>

            <div className="mt-2">
              <span className="font-headline-lg text-headline-lg font-extrabold text-error block leading-none">
                - R$ {totalEstimatedCosts.toFixed(2)}
              </span>
              <div className="text-[12px] text-on-surface-variant mt-1.5 flex flex-col gap-0.5">
                <div className="flex justify-between">
                  <span>⛽ Combustível ({distanceKm} km):</span>
                  <strong className="text-on-surface">R$ {estimatedFuelCost.toFixed(2)}</strong>
                </div>
                <div className="flex justify-between">
                  <span>🛣️ Pedágios previstos:</span>
                  <strong className="text-on-surface">R$ {estimatedTolls.toFixed(2)}</strong>
                </div>
                {otherCosts > 0 && (
                  <div className="flex justify-between">
                    <span>🔧 Outros custos:</span>
                    <strong className="text-on-surface">R$ {otherCosts.toFixed(2)}</strong>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="mt-3 pt-2.5 border-t border-outline-variant/15 text-[11px] text-on-surface-variant flex items-center justify-between">
            <span>
              {litersRequired.toFixed(1)} L a R$ {fuelPrice.toFixed(2)}/L
            </span>
            <span className="font-semibold text-on-surface">{kmPerLiter} km/L</span>
          </div>
        </div>

        {/* 3. LUCRO LÍQUIDO REAL NO BOLSO */}
        <div className="p-4 rounded-2xl bg-gradient-to-br from-secondary/15 via-surface-container-highest to-secondary/5 border-2 border-secondary flex flex-col justify-between shadow-md">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-label-sm font-bold text-secondary flex items-center gap-1">
                <span className="material-symbols-outlined text-[18px]">wallet</span>
                LUCRO LÍQUIDO REAL
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-secondary text-on-secondary text-[11px] font-extrabold shadow-sm">
                {profitMarginPercent}% Margem
              </span>
            </div>

            <div className="mt-2">
              <span className="font-headline-lg text-headline-lg font-black text-secondary block leading-none tracking-tight">
                R$ {netEstimatedEarnings.toFixed(2)}
              </span>
              <span className="text-[11px] text-on-surface-variant font-medium mt-1 block">
                Sobram livres para o seu bolso após todos os custos.
              </span>
            </div>
          </div>

          <div className="mt-3 pt-2.5 border-t border-secondary/25 grid grid-cols-2 gap-2 text-center">
            <div className="p-1.5 rounded-lg bg-surface-container-high border border-secondary/20">
              <span className="text-[10px] uppercase tracking-wider text-on-surface-variant block font-semibold">
                Líquido / Parada
              </span>
              <strong className="text-secondary text-body-sm font-bold">
                R$ {netPerStop.toFixed(2)}
              </strong>
            </div>
            <div className="p-1.5 rounded-lg bg-surface-container-high border border-secondary/20">
              <span className="text-[10px] uppercase tracking-wider text-on-surface-variant block font-semibold">
                Líquido / KM
              </span>
              <strong className="text-secondary text-body-sm font-bold">
                R$ {netPerKm.toFixed(2)}/km
              </strong>
            </div>
          </div>
        </div>
      </div>

      {/* Visual Proportion Breakdown Bar */}
      <div className="p-3 rounded-2xl bg-surface-container border border-outline-variant/15 flex flex-col gap-2">
        <div className="flex items-center justify-between text-[12px] font-semibold">
          <span className="text-on-surface">Divisão do Faturamento Bruto da Rota</span>
          <div className="flex items-center gap-3 text-[11px]">
            <span className="flex items-center gap-1 text-secondary font-bold">
              <span className="w-2 h-2 rounded-full bg-secondary"></span>
              Líquido: {netPercent}%
            </span>
            <span className="flex items-center gap-1 text-amber-500 font-semibold">
              <span className="w-2 h-2 rounded-full bg-amber-500"></span>
              Combustível: {fuelPercent}%
            </span>
            {estimatedTolls > 0 && (
              <span className="flex items-center gap-1 text-purple-400 font-semibold">
                <span className="w-2 h-2 rounded-full bg-purple-400"></span>
                Pedágios: {tollPercent}%
              </span>
            )}
          </div>
        </div>

        <div className="w-full h-3 rounded-full bg-surface-container-highest overflow-hidden flex shadow-inner">
          <div
            className="bg-secondary h-full transition-all duration-300"
            style={{ width: `${netPercent}%` }}
            title={`Lucro Líquido: ${netPercent}%`}
          ></div>
          <div
            className="bg-amber-500 h-full transition-all duration-300"
            style={{ width: `${fuelPercent}%` }}
            title={`Combustível: ${fuelPercent}%`}
          ></div>
          {estimatedTolls > 0 && (
            <div
              className="bg-purple-400 h-full transition-all duration-300"
              style={{ width: `${tollPercent}%` }}
              title={`Pedágio: ${tollPercent}%`}
            ></div>
          )}
        </div>
      </div>

      {/* Expandable Parameter Adjustments Form */}
      {isExpanded && (
        <form
          onSubmit={handleSaveParameters}
          className="p-4 rounded-2xl bg-surface-container border border-outline-variant/25 flex flex-col gap-3.5 animate-in fade-in slide-in-from-top-2"
        >
          <div className="flex items-center justify-between">
            <h4 className="font-label-lg font-bold text-on-surface flex items-center gap-1.5">
              <span className="material-symbols-outlined text-secondary text-[18px]">tune</span>
              <span>Ajustar Parâmetros Financeiros Desta Rota</span>
            </h4>
            <span className="text-[12px] text-on-surface-variant">
              Altere para simular o resultado em tempo real
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            <div>
              <label className="text-label-sm font-semibold text-secondary block mb-1">
                Ganho / Entrega (R$)
              </label>
              <input
                type="number"
                step="0.5"
                min="0"
                value={feePerDelivery}
                onChange={(e) => setFeePerDelivery(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-surface-container-high border border-secondary/40 text-secondary font-bold text-body-sm focus:outline-none focus:ring-1 focus:ring-secondary"
              />
            </div>

            <div>
              <label className="text-label-sm font-semibold text-on-surface block mb-1">
                Diária Base (R$)
              </label>
              <input
                type="number"
                step="5"
                min="0"
                value={dailyBase}
                onChange={(e) => setDailyBase(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-surface-container-high border border-outline-variant/30 text-on-surface font-semibold text-body-sm focus:outline-none focus:border-secondary"
              />
            </div>

            <div>
              <label className="text-label-sm font-semibold text-on-surface block mb-1">
                Pedágios Totais (R$)
              </label>
              <input
                type="number"
                step="1"
                min="0"
                value={estimatedTolls}
                onChange={(e) => setEstimatedTolls(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-surface-container-high border border-outline-variant/30 text-on-surface font-semibold text-body-sm focus:outline-none focus:border-secondary"
              />
            </div>

            <div>
              <label className="text-label-sm font-semibold text-on-surface block mb-1">
                Consumo (km/L)
              </label>
              <input
                type="number"
                step="0.5"
                min="1"
                value={kmPerLiter}
                onChange={(e) => setKmPerLiter(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-surface-container-high border border-outline-variant/30 text-on-surface font-semibold text-body-sm focus:outline-none focus:border-secondary"
              />
            </div>

            <div>
              <label className="text-label-sm font-semibold text-on-surface block mb-1">
                Preço Combustível (R$/L)
              </label>
              <input
                type="number"
                step="0.05"
                min="1"
                value={fuelPrice}
                onChange={(e) => setFuelPrice(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-surface-container-high border border-outline-variant/30 text-on-surface font-semibold text-body-sm focus:outline-none focus:border-secondary"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-outline-variant/15">
            <button
              type="button"
              onClick={handleApplyFeeToAllStops}
              className="px-3.5 py-2 rounded-xl bg-secondary/15 hover:bg-secondary/25 text-secondary font-bold text-body-sm transition-all"
            >
              Aplicar Taxa a Todas as Paradas
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-secondary text-on-secondary font-bold text-body-sm shadow-md hover:brightness-105 active:scale-95 transition-all"
            >
              Salvar Parâmetros da Rota
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
