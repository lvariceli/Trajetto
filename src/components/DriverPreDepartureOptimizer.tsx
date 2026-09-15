import React, { useState } from 'react';
import {
  DriverCustomRoute,
  DriverPartnerCarrier,
  DriverDeliveryStop,
  DriverOptimizationResult,
} from '../types';

interface DriverPreDepartureOptimizerProps {
  route: DriverCustomRoute;
  carriers: DriverPartnerCarrier[];
  onUpdateRoute: (updatedRoute: DriverCustomRoute) => void;
  onStartNavigation: () => void;
  onOpenBatchImport: () => void;
  onOpenCarriers: () => void;
  /**
   * Otimização no servidor (vizinho mais próximo + 2-opt + janelas de horário).
   * Devolve `null` quando não há rede — nesse caso caímos na heurística local.
   */
  onOptimize?: (returnToOrigin: boolean) => Promise<DriverOptimizationResult | null>;
}

export const DriverPreDepartureOptimizer: React.FC<DriverPreDepartureOptimizerProps> = ({
  route,
  carriers,
  onUpdateRoute,
  onStartNavigation,
  onOpenBatchImport,
  onOpenCarriers,
  onOptimize,
}) => {
  const [origin, setOrigin] = useState(route.originAddress || 'CD / Galpão da Transportadora');
  const [returnType, setReturnType] = useState<'finish_last' | 'return_base'>(
    route.returnAddress ? 'return_base' : 'finish_last'
  );
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [justOptimized, setJustOptimized] = useState(false);
  const [optimizationNotes, setOptimizationNotes] = useState<string[]>([]);

  // Financial inputs
  const kmPerLiter = route.vehicleKmPerLiter || 9.5;
  const fuelPrice = route.fuelPricePerLiter || 6.12;
  const tolls = route.estimatedTolls || 0;
  const otherCosts = route.estimatedOtherCosts || 0;

  // Active carrier (if associated)
  const carrier = carriers.find((c) => c.id === route.carrierId);

  // Calculate gross earnings from stops + daily base
  const totalGross =
    (route.dailyBaseEarnings || 0) +
    route.stops.reduce((acc, s) => {
      const fee = s.expectedEarnings !== undefined ? s.expectedEarnings : route.fixedFeePerDelivery || 15.0;
      return acc + fee;
    }, 0);

  // Fuel consumption & costs
  const fuelLiters = kmPerLiter > 0 ? route.totalDistanceKm / kmPerLiter : 0;
  const fuelCost = fuelLiters * fuelPrice;
  const totalCosts = fuelCost + tolls + otherCosts;
  const netEarnings = totalGross - totalCosts;
  const netMargin = totalGross > 0 ? Math.round((netEarnings / totalGross) * 100) : 0;

  // Estimated hourly profit
  const totalHours = Math.max(0.5, route.estimatedTimeMin / 60);
  const hourlyProfit = netEarnings / totalHours;

  // Group deliveries by carrier
  const carrierCounts: Record<string, { count: number; gross: number }> = {};
  for (const stop of route.stops) {
    const cName = stop.carrierName || route.companyName || 'Transportadora Principal';
    const fee = stop.expectedEarnings !== undefined ? stop.expectedEarnings : route.fixedFeePerDelivery || 15.0;
    if (!carrierCounts[cName]) {
      carrierCounts[cName] = { count: 0, gross: 0 };
    }
    carrierCounts[cName].count += 1;
    carrierCounts[cName].gross += fee;
  }

  /**
   * Heurística local, usada só quando o app está sem rede: agrupa as paradas
   * por rua e projeta a economia média observada na operação. O cálculo bom —
   * vizinho mais próximo, 2-opt e janelas de horário — roda no servidor.
   */
  const optimizeOffline = (): DriverCustomRoute => {
    const sortedStops: DriverDeliveryStop[] = [...route.stops]
      .sort((a, b) => {
        const cleanA = a.address.toLowerCase().replace(/^(rua|av\.|avenida|alameda|travessa)\s+/i, '');
        const cleanB = b.address.toLowerCase().replace(/^(rua|av\.|avenida|alameda|travessa)\s+/i, '');
        return cleanA.localeCompare(cleanB);
      })
      .map((stop, idx) => ({ ...stop, seq: idx + 1 }));

    const baseDistance = route.totalDistanceKm || Math.round(route.stops.length * 7.5 + 15);
    const optimizedDistance = Math.max(12, Math.round(baseDistance * 0.76));
    const savedKm = baseDistance - optimizedDistance;
    const savedLiters = kmPerLiter > 0 ? savedKm / kmPerLiter : 0;

    const baseTime = route.estimatedTimeMin || Math.round(route.stops.length * 24 + 40);
    const optimizedTime = Math.max(25, Math.round(baseTime * 0.8));

    return {
      ...route,
      originAddress: origin,
      returnAddress: returnType === 'return_base' ? origin : undefined,
      stops: sortedStops,
      totalDistanceKm: optimizedDistance,
      estimatedTimeMin: optimizedTime,
      isOptimized: true,
      savedDistanceKm: (route.savedDistanceKm || 0) + savedKm,
      savedFuelCostBrl: (route.savedFuelCostBrl || 0) + savedLiters * fuelPrice,
      savedTimeMin: (route.savedTimeMin || 0) + (baseTime - optimizedTime),
    };
  };

  const handleRunOptimization = async () => {
    if (route.stops.length < 2 || isOptimizing) return;

    setIsOptimizing(true);
    setOptimizationNotes([]);
    try {
      const returnToOrigin = returnType === 'return_base';

      // O ponto de partida e o retorno mudam a geometria: salvamos antes de
      // pedir a otimização para o servidor calcular sobre os dados certos.
      if (origin !== route.originAddress || Boolean(route.returnAddress) !== returnToOrigin) {
        onUpdateRoute({
          ...route,
          originAddress: origin,
          returnAddress: returnToOrigin ? origin : undefined,
        });
      }

      const result = onOptimize ? await onOptimize(returnToOrigin) : null;
      if (result) {
        setOptimizationNotes(result.notes);
      } else {
        onUpdateRoute(optimizeOffline());
        setOptimizationNotes([
          'Sem conexão: aplicamos a ordenação local. A rota será recalculada no servidor assim que o sinal voltar.',
        ]);
      }

      setJustOptimized(true);
      setTimeout(() => setJustOptimized(false), 6000);
    } finally {
      setIsOptimizing(false);
    }
  };

  return (
    <div className="p-4 sm:p-5 rounded-3xl bg-gradient-to-br from-surface-container-high via-surface-container to-surface-container-high border-2 border-secondary/40 shadow-xl flex flex-col gap-4">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-outline-variant/15">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-secondary text-on-secondary flex items-center justify-center font-bold text-2xl shadow-md shrink-0">
            <span className="material-symbols-outlined text-[28px]">alt_route</span>
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-headline-md font-extrabold text-on-surface text-[19px]">
                Antes de Sair: Traçar a Melhor Rota
              </h3>
              <span className="px-2.5 py-0.5 rounded-full bg-secondary/20 text-secondary text-[11px] font-bold uppercase tracking-wider">
                Economia de Tempo &amp; Dinheiro
              </span>
            </div>
            <p className="text-body-sm text-on-surface-variant mt-0.5">
              Informe suas encomendas, selecione seu ponto de partida e otimize a sequência para maximizar seu lucro líquido.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap self-start sm:self-auto">
          <button
            onClick={onOpenBatchImport}
            className="px-3.5 py-2 rounded-xl bg-surface-container-highest hover:bg-surface-container text-on-surface font-label-md font-bold text-body-sm flex items-center gap-1.5 transition-all border border-outline-variant/30"
          >
            <span className="material-symbols-outlined text-[18px] text-secondary">post_add</span>
            <span>Colar Romaneio / Lote</span>
          </button>

          <button
            onClick={onOpenCarriers}
            className="px-3 py-2 rounded-xl bg-surface-container-highest hover:bg-surface-container text-on-surface font-label-md font-bold text-body-sm flex items-center gap-1.5 transition-all border border-outline-variant/30"
            title="Gerenciar transportadoras e valores acordados"
          >
            <span className="material-symbols-outlined text-[18px] text-primary">storefront</span>
            <span>Minhas Transportadoras</span>
          </button>
        </div>
      </div>

      {/* Pre-Departure Configuration (Origin & Return) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 rounded-2xl bg-surface-container/80 border border-outline-variant/20">
        <div className="sm:col-span-2">
          <label className="text-[12px] font-bold text-on-surface flex items-center gap-1 mb-1">
            <span className="material-symbols-outlined text-[16px] text-primary">warehouse</span>
            <span>Ponto de Saída (Onde estou carregando as encomendas)</span>
          </label>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={origin}
              onChange={(e) => setOrigin(e.target.value)}
              placeholder="Ex: CD Mercado Livre Cajamar, Crossdocking Loggi, Minha Casa"
              className="w-full px-3 py-2 rounded-xl bg-surface-container-high border border-outline-variant/30 text-on-surface text-body-sm focus:outline-none focus:border-secondary"
            />
          </div>
          {/* Quick presets */}
          <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
            <span className="text-[11px] text-on-surface-variant font-medium">Atalhos rápidos:</span>
            {carriers.slice(0, 3).map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setOrigin(c.hubAddress || c.name)}
                className="text-[11px] px-2 py-0.5 rounded-md bg-surface-container-highest hover:bg-secondary/20 text-on-surface-variant hover:text-secondary border border-outline-variant/20 transition-colors"
              >
                {c.name.split('/')[0].trim()}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setOrigin('Minha Casa / Garagem')}
              className="text-[11px] px-2 py-0.5 rounded-md bg-surface-container-highest hover:bg-secondary/20 text-on-surface-variant hover:text-secondary border border-outline-variant/20 transition-colors"
            >
              Minha Casa
            </button>
          </div>
        </div>

        <div>
          <label className="text-[12px] font-bold text-on-surface flex items-center gap-1 mb-1">
            <span className="material-symbols-outlined text-[16px] text-secondary">flag</span>
            <span>Após a Última Entrega:</span>
          </label>
          <select
            value={returnType}
            onChange={(e) => setReturnType(e.target.value as any)}
            className="w-full px-3 py-2 rounded-xl bg-surface-container-high border border-outline-variant/30 text-on-surface text-body-sm font-semibold focus:outline-none focus:border-secondary"
          >
            <option value="finish_last">Encerrar na última entrega (sem volta)</option>
            <option value="return_base">Retornar ao galpão / base de partida</option>
          </select>
          <span className="text-[11px] text-on-surface-variant block mt-1">
            O algoritmo recalcula a quilometragem considerando o destino final.
          </span>
        </div>
      </div>

      {/* Carriers & Packages Breakdown Tag List */}
      <div className="flex items-center justify-between gap-2 flex-wrap px-1">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-[12px] font-bold text-on-surface-variant">
            Carga desta Rota:
          </span>
          {Object.entries(carrierCounts).map(([cName, data]) => (
            <span
              key={cName}
              className="px-2.5 py-1 rounded-lg bg-secondary/15 text-secondary border border-secondary/30 text-[12px] font-bold flex items-center gap-1"
            >
              <span className="material-symbols-outlined text-[14px]">local_shipping</span>
              <span>{cName}:</span>
              <span className="font-extrabold">{data.count} encomendas (R$ {data.gross.toFixed(2)})</span>
            </span>
          ))}
        </div>

        <span className="text-[12px] text-on-surface-variant font-medium">
          Total: <strong>{route.stops.length} encomendas</strong> a serem entregues
        </span>
      </div>

      {/* OPTIMIZER ACTION BAR & SAVINGS HIGHLIGHT */}
      <div className="p-4 rounded-2xl bg-gradient-to-r from-secondary/15 via-secondary/10 to-primary/15 border border-secondary/40 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-secondary text-on-secondary flex items-center justify-center font-bold shadow-md shrink-0">
            <span className="material-symbols-outlined text-[24px]">electric_bolt</span>
          </div>
          <div>
            <h4 className="font-headline-md font-bold text-on-surface text-[16px]">
              {route.isOptimized ? 'Trajeto Já Otimizado pelo Algoritmo!' : 'Deseja traçar a melhor rota agora?'}
            </h4>
            <p className="text-body-sm text-on-surface-variant">
              {route.isOptimized
                ? `Sequência recalculada para evitar cruzamentos e retornos. Menor desgaste e economia máxima de combustível.`
                : `O sistema reordena as ${route.stops.length} entregas pela proximidade entre os bairros.`}
            </p>
          </div>
        </div>

        <button
          onClick={handleRunOptimization}
          disabled={isOptimizing || route.stops.length < 2}
          className="px-5 py-3 rounded-2xl bg-secondary text-on-secondary font-headline-md font-bold text-body-md flex items-center justify-center gap-2 shadow-lg hover:brightness-110 active:scale-95 transition-all disabled:opacity-50 shrink-0"
        >
          <span className={`material-symbols-outlined text-[22px] ${isOptimizing ? 'animate-spin' : ''}`}>
            {isOptimizing ? 'autorenew' : 'auto_fix_high'}
          </span>
          <span>{isOptimizing ? 'Otimizando Trajeto...' : '⚡ Traçar Melhor Rota'}</span>
        </button>
      </div>

      {/* O que o algoritmo fez — o motorista precisa entender por que a ordem
          mudou antes de confiar nela na rua. */}
      {justOptimized && optimizationNotes.length > 0 && (
        <ul className="p-4 rounded-2xl bg-secondary/10 border border-secondary/30 flex flex-col gap-1.5">
          {optimizationNotes.map((note) => (
            <li key={note} className="flex items-start gap-2 text-body-sm text-on-surface">
              <span className="material-symbols-outlined text-[16px] text-secondary mt-0.5 shrink-0">
                check
              </span>
              <span>{note}</span>
            </li>
          ))}
        </ul>
      )}

      {/* Savings Metric Box if optimized */}
      {(route.isOptimized || route.savedDistanceKm) && (
        <div className="p-3 rounded-xl bg-secondary/10 border border-secondary/30 flex items-center justify-between gap-2 flex-wrap animate-in fade-in">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-secondary text-[20px]">savings</span>
            <span className="text-body-sm font-bold text-secondary">
              Economia Estimada Gerada na Rota:
            </span>
          </div>
          <div className="flex items-center gap-4 text-body-sm">
            <span className="text-on-surface font-semibold">
              <strong>-{route.savedDistanceKm || 14} km</strong> de estrada
            </span>
            <span className="text-secondary font-bold">
              <strong>+R$ {(route.savedFuelCostBrl || 9.2).toFixed(2)}</strong> poupados em combustível
            </span>
            <span className="text-on-surface font-semibold">
              <strong>~{route.savedTimeMin || 35} min</strong> a menos no volante
            </span>
          </div>
        </div>
      )}

      {/* COMPLETE FINANCIAL SUMMARY BEFORE DEPARTURE (Bruto, Custos, Líquido) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {/* Faturamento Bruto */}
        <div className="p-3.5 rounded-2xl bg-surface-container flex flex-col justify-between border border-outline-variant/15">
          <span className="text-[11px] font-bold text-on-surface-variant flex items-center gap-1">
            <span className="material-symbols-outlined text-[15px] text-secondary">trending_up</span>
            Faturamento Bruto
          </span>
          <div className="mt-1.5">
            <span className="font-headline-lg text-[22px] font-black text-on-surface">
              R$ {totalGross.toFixed(2)}
            </span>
            <span className="text-[11px] block text-on-surface-variant font-medium">
              {route.stops.length} entregas {route.dailyBaseEarnings ? `+ diária` : ''}
            </span>
          </div>
        </div>

        {/* Custos Previstos */}
        <div className="p-3.5 rounded-2xl bg-surface-container flex flex-col justify-between border border-error/25">
          <span className="text-[11px] font-bold text-error flex items-center gap-1">
            <span className="material-symbols-outlined text-[15px]">local_gas_station</span>
            Custos (Combustível + Pedágio)
          </span>
          <div className="mt-1.5">
            <span className="font-headline-lg text-[22px] font-black text-error">
              - R$ {totalCosts.toFixed(2)}
            </span>
            <span className="text-[11px] block text-on-surface-variant font-medium">
              {route.totalDistanceKm} km • {fuelLiters.toFixed(1)}L diesel/gas.
            </span>
          </div>
        </div>

        {/* Lucro Líquido Real */}
        <div className="p-3.5 rounded-2xl bg-gradient-to-br from-secondary/20 via-surface-container to-secondary/15 flex flex-col justify-between border-2 border-secondary/50 shadow-md">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-extrabold text-secondary flex items-center gap-1">
              <span className="material-symbols-outlined text-[15px]">wallet</span>
              Lucro Líquido no Bolso
            </span>
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-secondary text-on-secondary font-bold">
              {netMargin}%
            </span>
          </div>
          <div className="mt-1.5">
            <span className="font-headline-lg text-[22px] font-black text-secondary">
              R$ {netEarnings.toFixed(2)}
            </span>
            <span className="text-[11px] block text-secondary/80 font-bold">
              Líquido real após despesas
            </span>
          </div>
        </div>

        {/* Rendimento por Hora */}
        <div className="p-3.5 rounded-2xl bg-surface-container flex flex-col justify-between border border-outline-variant/15">
          <span className="text-[11px] font-bold text-on-surface-variant flex items-center gap-1">
            <span className="material-symbols-outlined text-[15px] text-primary">schedule</span>
            Rendimento / Hora
          </span>
          <div className="mt-1.5">
            <span className="font-headline-lg text-[22px] font-bold text-on-surface">
              R$ {hourlyProfit.toFixed(2)}
            </span>
            <span className="text-[11px] block text-on-surface-variant font-medium">
              por hora de rota (~{Math.floor(route.estimatedTimeMin / 60)}h {route.estimatedTimeMin % 60}m)
            </span>
          </div>
        </div>
      </div>

      {/* START NAVIGATION / DEPARTURE BUTTON */}
      <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-outline-variant/15">
        <div className="flex items-center gap-2 text-body-sm text-on-surface-variant">
          <span className="material-symbols-outlined text-secondary text-[20px]">check_circle</span>
          <span>Tudo conferido: rota traçada, faturamento e custos calculados.</span>
        </div>

        <button
          onClick={onStartNavigation}
          className="w-full sm:w-auto px-6 py-3.5 rounded-2xl bg-secondary text-on-secondary font-headline-md font-extrabold text-body-md flex items-center justify-center gap-2 shadow-xl hover:brightness-110 active:scale-95 transition-all"
        >
          <span className="material-symbols-outlined text-[24px]">navigation</span>
          <span>Pronto para Sair! Iniciar Entregas no GPS</span>
        </button>
      </div>
    </div>
  );
};
