import React, { useState, useMemo } from 'react';
import { DriverCustomRoute, DriverDeliveryStop, DriverPartnerCarrier } from '../types';
import { DriverDeliveryProofModal } from './DriverDeliveryProofModal';

interface DriverRoutesArchiveViewProps {
  routes: DriverCustomRoute[];
  carriers: DriverPartnerCarrier[];
  onSelectRoute: (routeId: string) => void;
  activeRouteId?: string;
  onOpenLiveExecution?: () => void;
}

export const DriverRoutesArchiveView: React.FC<DriverRoutesArchiveViewProps> = ({
  routes,
  carriers,
  onSelectRoute,
  activeRouteId,
  onOpenLiveExecution,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedPeriod, setSelectedPeriod] = useState<
    'inicio_mes' | 'todas' | 'este_mes' | 'finalizadas' | 'em_andamento'
  >('inicio_mes');
  const [carrierFilter, setCarrierFilter] = useState<string>('todas');
  const [expandedRouteId, setExpandedRouteId] = useState<string | null>('d-route-hist-01');
  const [selectedProofStop, setSelectedProofStop] = useState<{
    stop: DriverDeliveryStop;
    route: DriverCustomRoute;
  } | null>(null);
  const [copiedRouteId, setCopiedRouteId] = useState<string | null>(null);

  // Helper to test if a route date belongs to the beginning of the month (1st to 10th)
  const isBeginningOfMonth = (route: DriverCustomRoute): boolean => {
    if (route.dateIso) {
      const day = parseInt(route.dateIso.split('-')[2], 10);
      return day >= 1 && day <= 10;
    }
    const match = route.date.match(/(\d{1,2})\/(\d{1,2})/);
    if (match) {
      const day = parseInt(match[1], 10);
      return day >= 1 && day <= 10;
    }
    return false;
  };

  // Helper to calculate financials for a route
  const getRouteFinancials = (r: DriverCustomRoute) => {
    const defaultFee = r.fixedFeePerDelivery || 10.0;
    const deliveredStops = r.stops.filter((s) => s.status === 'entregue');
    const grossDeliveries = deliveredStops.reduce(
      (sum, s) => sum + (s.expectedEarnings !== undefined ? s.expectedEarnings : defaultFee),
      0
    );
    const grossTotal = grossDeliveries + (r.dailyBaseEarnings || 0);

    const kmL = r.vehicleKmPerLiter || 9.5;
    const fuelP = r.fuelPricePerLiter || 6.12;
    const fuelCost = kmL > 0 ? (r.totalDistanceKm / kmL) * fuelP : 0;
    const totalCosts = fuelCost + (r.estimatedTolls || 0) + (r.estimatedOtherCosts || 0);
    const netProfit = grossTotal - totalCosts;

    return {
      grossTotal,
      totalCosts,
      netProfit,
      deliveredCount: deliveredStops.length,
      totalStops: r.stops.length,
    };
  };

  // Filter routes according to selected period and carrier
  const filteredRoutes = useMemo(() => {
    return routes.filter((r) => {
      // Carrier filter
      if (carrierFilter !== 'todas') {
        const matchesCarrier =
          r.carrierId === carrierFilter ||
          r.companyName?.toLowerCase().includes(carrierFilter.toLowerCase()) ||
          r.stops.some((s) => s.carrierId === carrierFilter);
        if (!matchesCarrier) return false;
      }

      // Period filter
      if (selectedPeriod === 'inicio_mes') {
        return isBeginningOfMonth(r);
      }
      if (selectedPeriod === 'finalizadas') {
        return r.status === 'finalizada';
      }
      if (selectedPeriod === 'em_andamento') {
        return r.status === 'em_andamento' || r.status === 'planejando';
      }
      if (selectedPeriod === 'este_mes') {
        return (
          r.date.includes('/09') ||
          r.dateIso?.includes('-09-') ||
          r.date === 'Hoje' ||
          r.date === 'Ontem'
        );
      }

      return true;
    });
  }, [routes, selectedPeriod, carrierFilter]);

  // Global search across ALL deliveries in all routes
  const searchResults = useMemo(() => {
    if (!searchTerm.trim()) return null;
    const term = searchTerm.toLowerCase().trim();

    const results: Array<{
      stop: DriverDeliveryStop;
      route: DriverCustomRoute;
    }> = [];

    for (const route of routes) {
      for (const stop of route.stops) {
        const matchesClient = stop.clientName?.toLowerCase().includes(term);
        const matchesOrder = stop.orderNumber?.toLowerCase().includes(term);
        const matchesAddress = stop.address?.toLowerCase().includes(term);
        const matchesReceiver = stop.receiverName?.toLowerCase().includes(term);
        const matchesDoc = stop.receiverDoc?.toLowerCase().includes(term);
        const matchesCarrier = (stop.carrierName || route.companyName)?.toLowerCase().includes(term);
        const matchesDate = (stop.completedDate || route.date)?.toLowerCase().includes(term);

        if (
          matchesClient ||
          matchesOrder ||
          matchesAddress ||
          matchesReceiver ||
          matchesDoc ||
          matchesCarrier ||
          matchesDate
        ) {
          results.push({ stop, route });
        }
      }
    }

    return results;
  }, [routes, searchTerm]);

  // Aggregated totals for the current view
  const periodStats = useMemo(() => {
    let totalGross = 0;
    let totalNet = 0;
    let totalKm = 0;
    let totalDelivered = 0;
    let totalPackages = 0;

    for (const r of filteredRoutes) {
      const f = getRouteFinancials(r);
      totalGross += f.grossTotal;
      totalNet += f.netProfit;
      totalKm += r.totalDistanceKm;
      totalDelivered += f.deliveredCount;
      totalPackages += r.stops.reduce((sum, s) => sum + (s.packagesCount || 1), 0);
    }

    return {
      routesCount: filteredRoutes.length,
      totalGross,
      totalNet,
      totalKm,
      totalDelivered,
      totalPackages,
    };
  }, [filteredRoutes]);

  // Format shareable summary for WhatsApp
  const handleCopyRouteSummary = (r: DriverCustomRoute) => {
    const f = getRouteFinancials(r);
    const text = `📋 *RELATÓRIO DE FECHAMENTO DE ROTA - TRAJETTO*
--------------------------------------------
• Rota: ${r.name}
• Data: ${r.date}
• Transportadora: ${r.companyName || 'Geral'}
• Status: ${r.status.toUpperCase()}
• Entregas Realizadas: ${f.deliveredCount} de ${r.stops.length}
• Km Rodado: ${r.totalDistanceKm} km
• Faturamento Bruto: R$ ${f.grossTotal.toFixed(2)}
• Lucro Líquido Real: R$ ${f.netProfit.toFixed(2)}
--------------------------------------------
*Comprovantes das Encomendas:*
${r.stops
  .map(
    (s) =>
      `• [${s.orderNumber}] ${s.clientName} - ${s.status === 'entregue' ? `Entregue às ${s.completedAt} (${s.receiverName || 'Recebido'})` : 'Pendente/Insucesso'}`
  )
  .join('\n')}`;

    navigator.clipboard.writeText(text);
    setCopiedRouteId(r.id);
    setTimeout(() => setCopiedRouteId(null), 2500);
  };

  return (
    <div className="flex flex-col gap-4 animate-in fade-in duration-200">
      {/* Search Header Banner */}
      <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-surface-container-high via-surface-container to-surface-container-high border border-outline-variant/30 shadow-md flex flex-col gap-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-secondary text-[24px]">folder_special</span>
              <h2 className="font-headline-lg text-headline-lg font-bold text-on-surface">
                Arquivo &amp; Consulta de Rotas Salvas
              </h2>
            </div>
            <p className="text-body-sm text-on-surface-variant mt-0.5">
              Todas as suas rotas e entregas registradas ficam salvas permanentemente. Localize qualquer encomenda do mês com comprovante digital.
            </p>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-auto">
            <span className="px-3 py-1 rounded-full bg-secondary/15 text-secondary font-mono text-label-md font-bold">
              {routes.length} Rotas no Histórico
            </span>
          </div>
        </div>

        {/* Global Search Input */}
        <div className="relative w-full">
          <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant text-[20px]">
            search
          </span>
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar entrega: digite nº do pedido (ML-8041), nome do cliente, rua, transportadora..."
            className="w-full pl-10 pr-10 py-3 rounded-xl bg-surface-container-lowest border border-outline-variant/40 text-on-surface placeholder:text-on-surface-variant/60 focus:outline-none focus:border-secondary shadow-inner text-body-sm font-medium"
          />
          {searchTerm && (
            <button
              onClick={() => setSearchTerm('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-full text-on-surface-variant hover:text-on-surface"
            >
              <span className="material-symbols-outlined text-[18px]">close</span>
            </button>
          )}
        </div>

        {/* Quick Filter Buttons */}
        <div className="flex items-center justify-between gap-2 flex-wrap pt-1">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1">
            <button
              onClick={() => setSelectedPeriod('inicio_mes')}
              className={`px-3 py-1.5 rounded-xl font-label-md text-label-md font-bold transition-all flex items-center gap-1.5 shrink-0 ${
                selectedPeriod === 'inicio_mes'
                  ? 'bg-secondary text-on-secondary shadow-md'
                  : 'bg-surface-container hover:bg-surface-container-highest text-on-surface border border-outline-variant/20'
              }`}
              title="Exibir apenas entregas realizadas entre o dia 1 e 10 do mês"
            >
              <span className="material-symbols-outlined text-[16px]">calendar_today</span>
              <span>Início do Mês (01 - 10/Set)</span>
            </button>

            <button
              onClick={() => setSelectedPeriod('este_mes')}
              className={`px-3 py-1.5 rounded-xl font-label-md text-label-md font-bold transition-all shrink-0 ${
                selectedPeriod === 'este_mes'
                  ? 'bg-secondary text-on-secondary shadow-md'
                  : 'bg-surface-container hover:bg-surface-container-highest text-on-surface border border-outline-variant/20'
              }`}
            >
              Este Mês (Setembro)
            </button>

            <button
              onClick={() => setSelectedPeriod('finalizadas')}
              className={`px-3 py-1.5 rounded-xl font-label-md text-label-md font-bold transition-all shrink-0 ${
                selectedPeriod === 'finalizadas'
                  ? 'bg-secondary text-on-secondary shadow-md'
                  : 'bg-surface-container hover:bg-surface-container-highest text-on-surface border border-outline-variant/20'
              }`}
            >
              Concluídas
            </button>

            <button
              onClick={() => setSelectedPeriod('todas')}
              className={`px-3 py-1.5 rounded-xl font-label-md text-label-md font-bold transition-all shrink-0 ${
                selectedPeriod === 'todas'
                  ? 'bg-secondary text-on-secondary shadow-md'
                  : 'bg-surface-container hover:bg-surface-container-highest text-on-surface border border-outline-variant/20'
              }`}
            >
              Todas ({routes.length})
            </button>
          </div>

          {/* Carrier Filter */}
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] text-on-surface-variant font-semibold">Parceira:</span>
            <select
              value={carrierFilter}
              onChange={(e) => setCarrierFilter(e.target.value)}
              className="px-2.5 py-1.5 rounded-xl bg-surface-container border border-outline-variant/30 text-on-surface text-body-xs font-semibold focus:outline-none focus:border-secondary"
            >
              <option value="todas">Todas as Transportadoras</option>
              {carriers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* SEARCH RESULTS VIEW (If user typed a query) */}
      {searchResults !== null && (
        <div className="p-4 rounded-2xl bg-surface-container-high border-2 border-secondary/40 shadow-lg flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span className="font-label-lg font-bold text-on-surface flex items-center gap-1.5">
              <span className="material-symbols-outlined text-secondary text-[20px]">manage_search</span>
              <span>
                Resultados da Busca: <strong>{searchResults.length}</strong> encomenda(s) encontrada(s)
              </span>
            </span>
            <button
              onClick={() => setSearchTerm('')}
              className="text-body-xs text-secondary hover:underline font-semibold"
            >
              Limpar busca
            </button>
          </div>

          {searchResults.length === 0 ? (
            <div className="text-center py-6 text-on-surface-variant flex flex-col items-center gap-2">
              <span className="material-symbols-outlined text-[36px] text-outline">search_off</span>
              <p className="text-body-md">Nenhuma entrega encontrada para "{searchTerm}".</p>
              <span className="text-body-xs">Tente buscar por nome de rua, código do pedido ou transportadora.</span>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {searchResults.map(({ stop, route }) => (
                <div
                  key={`${route.id}-${stop.id}`}
                  className="p-3.5 rounded-xl bg-surface-container border border-outline-variant/25 hover:border-secondary/50 transition-all flex flex-col justify-between gap-2 shadow-sm"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-mono font-bold text-body-md text-secondary">
                          {stop.orderNumber}
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-surface-container-highest text-[11px] font-bold text-on-surface">
                          {stop.carrierName || route.companyName || 'Transportadora'}
                        </span>
                        <span className="text-[11px] font-mono text-outline font-semibold">
                          📅 {stop.completedDate || route.date}
                        </span>
                      </div>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        stop.status === 'entregue' ? 'bg-secondary/20 text-secondary' : 'bg-surface-container-highest text-outline'
                      }`}>
                        {stop.status === 'entregue' ? `Entregue às ${stop.completedAt}` : 'Pendente'}
                      </span>
                    </div>

                    <div className="mt-1.5">
                      <span className="font-bold text-on-surface text-body-md block">
                        {stop.clientName}
                      </span>
                      <p className="text-body-xs text-on-surface-variant truncate mt-0.5">
                        {stop.address}
                      </p>
                    </div>

                    {stop.receiverName && (
                      <div className="mt-2 text-[11px] text-secondary font-medium flex items-center gap-1 bg-secondary/10 p-1.5 rounded-lg">
                        <span className="material-symbols-outlined text-[14px]">how_to_reg</span>
                        <span>Recebido por: <strong>{stop.receiverName}</strong> ({stop.receiverDoc || 'Doc OK'})</span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-outline-variant/20 mt-1">
                    <span className="text-body-xs text-on-surface-variant font-mono">
                      Rota: {route.name}
                    </span>
                    <button
                      onClick={() => setSelectedProofStop({ stop, route })}
                      className="px-3 py-1.5 rounded-lg bg-secondary text-on-secondary font-label-sm font-bold text-body-xs flex items-center gap-1 shadow-sm hover:brightness-105 active:scale-95 transition-all"
                    >
                      <span className="material-symbols-outlined text-[14px]">verified</span>
                      <span>Ver Comprovante</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Period Cumulative Summary Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 p-3.5 rounded-2xl bg-surface-container-high border border-outline-variant/20 shadow-sm">
        <div className="flex flex-col">
          <span className="text-[11px] text-on-surface-variant font-semibold">Rotas Filtradas</span>
          <span className="text-headline-sm font-black text-on-surface mt-0.5">
            {periodStats.routesCount}
          </span>
          <span className="text-[10px] text-on-surface-variant">
            {selectedPeriod === 'inicio_mes' ? 'Início do mês (01-10)' : 'No período'}
          </span>
        </div>

        <div className="flex flex-col">
          <span className="text-[11px] text-secondary font-semibold flex items-center gap-1">
            <span className="material-symbols-outlined text-[14px]">inventory_2</span>
            Entregas Feitas
          </span>
          <span className="text-headline-sm font-black text-secondary mt-0.5">
            {periodStats.totalDelivered}
          </span>
          <span className="text-[10px] text-secondary/80 font-bold">100% Baixadas</span>
        </div>

        <div className="flex flex-col">
          <span className="text-[11px] text-on-surface-variant font-semibold">Km Total Rodado</span>
          <span className="text-headline-sm font-black text-on-surface mt-0.5">
            {periodStats.totalKm} km
          </span>
          <span className="text-[10px] text-on-surface-variant">Trajetos registrados</span>
        </div>

        <div className="flex flex-col">
          <span className="text-[11px] text-on-surface-variant font-semibold">Bruto Acumulado</span>
          <span className="text-headline-sm font-bold text-on-surface mt-0.5">
            R$ {periodStats.totalGross.toFixed(2)}
          </span>
          <span className="text-[10px] text-on-surface-variant">Diárias + Pacotes</span>
        </div>

        <div className="flex flex-col bg-secondary/15 p-2 rounded-xl border border-secondary/30 col-span-2 sm:col-span-1">
          <span className="text-[11px] text-secondary font-bold flex items-center gap-1">
            <span className="material-symbols-outlined text-[14px]">savings</span>
            Lucro Líquido Real
          </span>
          <span className="text-headline-sm font-black text-secondary mt-0.5">
            R$ {periodStats.totalNet.toFixed(2)}
          </span>
          <span className="text-[10px] text-secondary font-bold">Limpo no bolso</span>
        </div>
      </div>

      {/* LIST OF SAVED HISTORICAL ROUTES */}
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between text-body-sm">
          <span className="font-semibold text-on-surface">
            Exibindo {filteredRoutes.length} rota(s) salva(s)
          </span>
          <span className="text-body-xs text-on-surface-variant">
            Clique na rota para abrir as entregas e ver os comprovantes
          </span>
        </div>

        {filteredRoutes.length === 0 ? (
          <div className="p-8 rounded-2xl bg-surface-container border border-outline-variant/20 text-center flex flex-col items-center justify-center gap-2">
            <span className="material-symbols-outlined text-[40px] text-outline">history</span>
            <p className="font-bold text-on-surface">Nenhuma rota encontrada com os filtros atuais.</p>
            <button
              onClick={() => {
                setSelectedPeriod('todas');
                setCarrierFilter('todas');
              }}
              className="px-4 py-2 rounded-xl bg-secondary text-on-secondary font-bold text-body-sm mt-1"
            >
              Ver Todas as Rotas Salvas
            </button>
          </div>
        ) : (
          filteredRoutes.map((route) => {
            const financials = getRouteFinancials(route);
            const isExpanded = expandedRouteId === route.id;
            const isRouteActive = activeRouteId === route.id;
            const beginningOfMonth = isBeginningOfMonth(route);

            return (
              <div
                key={route.id}
                className={`rounded-2xl border transition-all overflow-hidden ${
                  isRouteActive
                    ? 'border-secondary bg-surface-container-high shadow-md ring-1 ring-secondary/30'
                    : 'border-outline-variant/25 bg-surface-container hover:border-outline-variant/50'
                }`}
              >
                {/* Route Main Header Accordion Toggle */}
                <div
                  onClick={() => setExpandedRouteId(isExpanded ? null : route.id)}
                  className="p-4 sm:p-5 cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-3 select-none"
                >
                  <div className="flex items-start sm:items-center gap-3 min-w-0">
                    <div
                      className={`w-11 h-11 rounded-2xl flex items-center justify-center font-bold text-lg shrink-0 shadow-sm ${
                        route.status === 'finalizada'
                          ? 'bg-secondary/20 text-secondary border border-secondary/30'
                          : 'bg-primary-container text-on-primary-container'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[22px]">
                        {route.status === 'finalizada' ? 'task_alt' : 'alt_route'}
                      </span>
                    </div>

                    <div className="flex flex-col min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-headline-sm text-headline-sm font-bold text-on-surface truncate">
                          {route.name}
                        </span>

                        {beginningOfMonth && (
                          <span className="px-2 py-0.5 rounded-full bg-primary/20 text-primary-fixed text-[11px] font-bold">
                            Início do Mês
                          </span>
                        )}

                        {route.companyName && (
                          <span className="px-2.5 py-0.5 rounded-full bg-surface-container-highest text-on-surface text-[11px] font-bold">
                            {route.companyName}
                          </span>
                        )}

                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                            route.status === 'finalizada'
                              ? 'bg-secondary/20 text-secondary'
                              : 'bg-amber-500/20 text-amber-300'
                          }`}
                        >
                          {route.status === 'finalizada'
                            ? `Finalizada ${route.completedAtTime ? `(${route.completedAtTime})` : ''}`
                            : 'Em Andamento'}
                        </span>
                      </div>

                      <div className="flex items-center gap-3 mt-1 text-body-xs text-on-surface-variant flex-wrap font-medium">
                        <span className="flex items-center gap-1 font-mono text-secondary font-bold">
                          <span className="material-symbols-outlined text-[15px]">event</span>
                          {route.date}
                        </span>
                        <span>•</span>
                        <span>{financials.deliveredCount} de {route.stops.length} entregas realizadas</span>
                        <span>•</span>
                        <span>{route.totalDistanceKm} km</span>
                        <span>•</span>
                        <span>Origem: {route.originAddress.split(',')[0]}</span>
                      </div>
                    </div>
                  </div>

                  {/* Right side financials badge and toggle */}
                  <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                    <div className="flex flex-col text-right">
                      <span className="text-[11px] text-on-surface-variant font-semibold">Lucro Líquido do Dia</span>
                      <span className="text-headline-sm font-extrabold text-secondary">
                        R$ {financials.netProfit.toFixed(2)}
                      </span>
                      <span className="text-[10px] text-on-surface-variant">
                        Bruto: R$ {financials.grossTotal.toFixed(2)}
                      </span>
                    </div>

                    <div className="p-1 rounded-full bg-surface-container-highest text-on-surface-variant">
                      <span className="material-symbols-outlined text-[20px] transition-transform duration-200">
                        {isExpanded ? 'expand_less' : 'expand_more'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* EXPANDED CONTENT: DELIVERY STOPS & PROOFS OF THIS ROUTE */}
                {isExpanded && (
                  <div className="border-t border-outline-variant/20 bg-surface-container-high/40 p-4 sm:p-5 flex flex-col gap-4 animate-in fade-in">
                    {/* Route Action Bar */}
                    <div className="flex items-center justify-between gap-2 flex-wrap pb-3 border-b border-outline-variant/20">
                      <div className="flex items-center gap-2">
                        <span className="text-label-md font-bold text-on-surface">
                          Encomendas Deste Romaneio ({route.stops.length} paradas)
                        </span>
                        {isRouteActive && (
                          <span className="px-2 py-0.5 rounded-full bg-secondary text-on-secondary text-[10px] font-bold uppercase">
                            Ativa no App
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2 flex-wrap">
                        <button
                          onClick={() => handleCopyRouteSummary(route)}
                          className="px-3 py-1.5 rounded-xl bg-surface-container hover:bg-surface-container-highest text-on-surface font-label-sm font-bold text-body-xs flex items-center gap-1 transition-colors border border-outline-variant/30"
                          title="Copiar relatório completo das entregas para WhatsApp"
                        >
                          <span className="material-symbols-outlined text-[16px]">
                            {copiedRouteId === route.id ? 'done' : 'share'}
                          </span>
                          <span>{copiedRouteId === route.id ? 'Copiado!' : 'Exportar Fechamento'}</span>
                        </button>

                        <button
                          onClick={() => {
                            onSelectRoute(route.id);
                            if (onOpenLiveExecution) onOpenLiveExecution();
                          }}
                          className="px-3.5 py-1.5 rounded-xl bg-secondary text-on-secondary font-label-sm font-bold text-body-xs flex items-center gap-1 shadow-sm hover:brightness-105 active:scale-95 transition-all"
                        >
                          <span className="material-symbols-outlined text-[16px]">visibility</span>
                          <span>Abrir no Modo Execução</span>
                        </button>
                      </div>
                    </div>

                    {/* Delivery Stops Grid / List */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {route.stops.map((stop) => (
                        <div
                          key={stop.id}
                          className="p-3.5 rounded-xl bg-surface-container border border-outline-variant/20 flex flex-col justify-between gap-2.5 shadow-sm hover:border-secondary/40 transition-colors"
                        >
                          <div className="flex items-start gap-3">
                            <div
                              className={`w-7 h-7 rounded-full flex items-center justify-center font-bold text-body-xs shrink-0 ${
                                stop.status === 'entregue'
                                  ? 'bg-secondary text-on-secondary'
                                  : 'bg-surface-container-highest text-outline'
                              }`}
                            >
                              {stop.status === 'entregue' ? (
                                <span className="material-symbols-outlined text-[16px]">check</span>
                              ) : (
                                stop.seq
                              )}
                            </div>

                            <div className="flex flex-col min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-mono font-bold text-body-sm text-secondary truncate">
                                  {stop.orderNumber}
                                </span>
                                <span className="text-[11px] font-bold text-secondary font-mono">
                                  {stop.completedAt ? `Entregue às ${stop.completedAt}` : 'Pendente'}
                                </span>
                              </div>

                              <span className="font-bold text-on-surface text-body-sm mt-0.5 truncate">
                                {stop.clientName}
                              </span>

                              <p className="text-body-xs text-on-surface-variant truncate mt-0.5">
                                {stop.address}
                              </p>

                              {/* POD Quick Info */}
                              {stop.receiverName && (
                                <div className="mt-2 p-2 rounded-lg bg-surface-container-high border border-outline-variant/20 flex flex-col gap-0.5 text-[11px]">
                                  <div className="flex items-center justify-between text-on-surface">
                                    <span className="text-on-surface-variant">Recebido por:</span>
                                    <span className="font-bold">{stop.receiverName}</span>
                                  </div>
                                  {stop.receiverDoc && (
                                    <div className="flex items-center justify-between text-on-surface-variant">
                                      <span>Documento:</span>
                                      <span className="font-mono font-semibold">{stop.receiverDoc}</span>
                                    </div>
                                  )}
                                  <div className="flex items-center justify-between text-secondary font-semibold pt-0.5">
                                    <span>Comprovante:</span>
                                    <span>{stop.proofPhoto ? '📸 Foto + Assinatura OK' : 'Assinatura Digital'}</span>
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>

                          {/* Stop Action Bar */}
                          <div className="flex items-center justify-between gap-2 pt-2 border-t border-outline-variant/15 mt-1">
                            <span className="text-body-xs font-semibold text-on-surface-variant font-mono">
                              Ganho: R$ {(stop.expectedEarnings || route.fixedFeePerDelivery || 10.0).toFixed(2)}
                            </span>

                            <button
                              onClick={() => setSelectedProofStop({ stop, route })}
                              className="px-3 py-1.5 rounded-lg bg-secondary/15 hover:bg-secondary/25 text-secondary font-label-sm font-bold text-body-xs flex items-center gap-1 transition-colors"
                            >
                              <span className="material-symbols-outlined text-[15px]">verified</span>
                              <span>Ver Comprovante Digital</span>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* DELIVERY PROOF MODAL (POD) */}
      <DriverDeliveryProofModal
        isOpen={Boolean(selectedProofStop)}
        onClose={() => setSelectedProofStop(null)}
        stop={selectedProofStop?.stop || null}
        route={selectedProofStop?.route || null}
      />
    </div>
  );
};
