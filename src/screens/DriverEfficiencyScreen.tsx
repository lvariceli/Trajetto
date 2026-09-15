import React, { useState } from 'react';
import { DriverCustomRoute, ActiveTab, DriverExpense, DriverIncome } from '../types';
import { LazyEfficiencyWidget as DriverEfficiencyUtilizationWidget } from '../components/LazyEfficiencyWidget';
import { RouteProfitabilityCalculator } from '../components/RouteProfitabilityCalculator';
import { useDriverData } from '../state/DriverDataProvider';

interface DriverEfficiencyScreenProps {
  onNavigate: (tab: ActiveTab) => void;
  driverRoutes: DriverCustomRoute[];
  activeRouteId: string;
  onSelectActiveRouteId: (id: string) => void;
}

export const DriverEfficiencyScreen: React.FC<DriverEfficiencyScreenProps> = ({
  onNavigate,
  driverRoutes,
  activeRouteId,
  onSelectActiveRouteId,
}) => {
  const currentRoute = driverRoutes.find((r) => r.id === activeRouteId) || driverRoutes[0];

  // O perfil (consumo, preço do combustível, taxas) vem da API pelo provider,
  // para os gráficos usarem exatamente os mesmos parâmetros do financeiro.
  const { profile, setRoutes, setIncomes, setExpenses } = useDriverData();

  const [activeSubTab, setActiveSubTab] = useState<'eficiencia' | 'rentabilidade'>('eficiencia');
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(null), 3000);
  };

  /** Ajustes de taxa, diária e combustível são gravados na rota pela API. */
  const handleUpdateRoutePricing = (
    updatedFields: Partial<DriverCustomRoute>,
    applyToAllStops?: boolean
  ) => {
    if (!currentRoute) return;
    setRoutes((routes) =>
      routes.map((route) => {
        if (route.id !== currentRoute.id) return route;
        const stops =
          applyToAllStops && updatedFields.fixedFeePerDelivery !== undefined
            ? route.stops.map((stop) => ({
                ...stop,
                expectedEarnings: updatedFields.fixedFeePerDelivery as number,
              }))
            : route.stops;
        return { ...route, ...updatedFields, stops };
      })
    );
    showToast('Parâmetros de ganhos e custos atualizados.');
  };

  /**
   * Joga a projeção da rota para o financeiro como previsão, para o motorista
   * comparar depois com o que a transportadora realmente pagou.
   */
  const handleSyncToFinance = (
    gross: number,
    costs: { fuel: number; tolls: number; others: number }
  ) => {
    if (!currentRoute) return;
    const date = currentRoute.dateIso ?? new Date().toISOString().slice(0, 10);

    const income: DriverIncome = {
      id: `inc-route-${currentRoute.id}`,
      date,
      description: `Previsão da rota ${currentRoute.name} (${currentRoute.stops.length} entregas)`,
      category: currentRoute.source === 'empresa' ? 'entrega' : 'frete_particular',
      amount: Number(gross.toFixed(2)),
      status: 'a_receber',
      paymentMethod: currentRoute.source === 'empresa' ? 'empresa' : 'pix',
      payerName: currentRoute.companyName || 'Rota particular',
      referenceRouteId: currentRoute.id,
    };
    setIncomes((incomes) => [income, ...incomes.filter((i) => i.id !== income.id)]);

    const projected: DriverExpense[] = [
      costs.fuel > 0 && {
        id: `exp-fuel-${currentRoute.id}`,
        date,
        category: 'combustivel' as const,
        description: `Combustível estimado da rota (${currentRoute.totalDistanceKm.toFixed(1)} km)`,
        amount: Number(costs.fuel.toFixed(2)),
        routeId: currentRoute.id,
      },
      costs.tolls > 0 && {
        id: `exp-toll-${currentRoute.id}`,
        date,
        category: 'pedagio' as const,
        description: 'Pedágios previstos da rota',
        amount: Number(costs.tolls.toFixed(2)),
        routeId: currentRoute.id,
      },
      costs.others > 0 && {
        id: `exp-other-${currentRoute.id}`,
        date,
        category: 'outros' as const,
        description: 'Outros custos previstos da rota',
        amount: Number(costs.others.toFixed(2)),
        routeId: currentRoute.id,
      },
    ].filter(Boolean) as DriverExpense[];

    const projectedIds = new Set(projected.map((e) => e.id));
    setExpenses((expenses) => [...projected, ...expenses.filter((e) => !projectedIds.has(e.id))]);

    showToast('Projeção enviada para o Financeiro.');
    onNavigate('driver-financeiro');
  };

  return (
    <div className="flex flex-col w-full min-h-screen bg-surface text-on-surface px-4 sm:px-6 pb-28 max-w-5xl mx-auto pt-2 space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-outline-variant/15">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-secondary text-on-secondary flex items-center justify-center font-bold text-2xl shadow-md shrink-0">
            <span className="material-symbols-outlined text-[28px]">monitoring</span>
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="font-headline-md text-headline-md font-extrabold text-on-surface">
                Eficiência &amp; Rentabilidade
              </h1>
              <span className="px-2.5 py-0.5 rounded-full bg-secondary/15 text-secondary text-[11px] font-bold uppercase tracking-wider">
                Desempenho da Frota
              </span>
            </div>
            <p className="text-body-sm text-on-surface-variant">
              Análise detalhada de ocupação volumétrica (m³), peso útil, consumo de combustível e margem de lucro por km rodado.
            </p>
          </div>
        </div>

        {/* Action to Go to Routes */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => onNavigate('driver-trajeto')}
            className="px-4 py-2.5 rounded-xl bg-surface-container-high hover:bg-surface-container text-on-surface font-label-md font-bold text-body-sm flex items-center gap-1.5 border border-outline-variant/30"
          >
            <span className="material-symbols-outlined text-[18px] text-secondary">timeline</span>
            <span>Ver Trajeto no Mapa</span>
          </button>
        </div>
      </div>

      {toast && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 bg-inverse-surface text-inverse-on-surface px-4 py-2.5 rounded-full shadow-2xl font-label-md text-label-md flex items-center gap-2 border border-outline-variant/30">
          <span className="material-symbols-outlined text-secondary text-[20px]">check_circle</span>
          {toast}
        </div>
      )}

      {/* Sub Tabs — rolagem própria para não empurrar a página em 390px */}
      <div className="flex items-center gap-2 border-b border-outline-variant/15 pb-2 overflow-x-auto no-scrollbar -mx-4 px-4">
        <button
          onClick={() => setActiveSubTab('eficiencia')}
          className={`px-4 min-h-[44px] rounded-xl text-body-sm font-bold flex items-center gap-2 shrink-0 whitespace-nowrap transition-all ${
            activeSubTab === 'eficiencia'
              ? 'bg-secondary text-on-secondary shadow-md'
              : 'bg-surface-container text-on-surface-variant hover:text-on-surface'
          }`}
        >
          <span className="material-symbols-outlined text-[18px]">equalizer</span>
          <span>Cubagem &amp; Ocupação (Recharts)</span>
        </button>

        <button
          onClick={() => setActiveSubTab('rentabilidade')}
          className={`px-4 min-h-[44px] rounded-xl text-body-sm font-bold flex items-center gap-2 shrink-0 whitespace-nowrap transition-all ${
            activeSubTab === 'rentabilidade'
              ? 'bg-secondary text-on-secondary shadow-md'
              : 'bg-surface-container text-on-surface-variant hover:text-on-surface'
          }`}
        >
          <span className="material-symbols-outlined text-[18px]">calculate</span>
          <span>Calculadora de Rentabilidade</span>
        </button>
      </div>

      {/* Content */}
      {activeSubTab === 'eficiencia' ? (
        currentRoute && (
          <DriverEfficiencyUtilizationWidget
            currentRoute={currentRoute}
            routes={driverRoutes}
            profile={profile}
            onSelectRoute={(id) => onSelectActiveRouteId(id)}
            onStartNavigation={() => onNavigate('driver-entregas')}
          />
        )
      ) : (
        currentRoute && (
          <RouteProfitabilityCalculator
            route={currentRoute}
            onUpdateRoutePricing={handleUpdateRoutePricing}
            onSyncToFinance={handleSyncToFinance}
          />
        )
      )}
    </div>
  );
};
