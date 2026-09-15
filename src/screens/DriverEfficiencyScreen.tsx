import React, { useState } from 'react';
import { DriverCustomRoute, ActiveTab, DriverProfileConfig } from '../types';
import { INITIAL_DRIVER_PROFILE } from '../constants/assets';
import { DriverEfficiencyUtilizationWidget } from '../components/DriverEfficiencyUtilizationWidget';
import { RouteProfitabilityCalculator } from '../components/RouteProfitabilityCalculator';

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

  const profile: DriverProfileConfig = (() => {
    try {
      const saved = localStorage.getItem('rotasmart_driver_profile');
      return saved ? { ...INITIAL_DRIVER_PROFILE, ...JSON.parse(saved) } : INITIAL_DRIVER_PROFILE;
    } catch {
      return INITIAL_DRIVER_PROFILE;
    }
  })();

  const [activeSubTab, setActiveSubTab] = useState<'eficiencia' | 'rentabilidade'>('eficiencia');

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

      {/* Sub Tabs */}
      <div className="flex items-center gap-2 border-b border-outline-variant/15 pb-2">
        <button
          onClick={() => setActiveSubTab('eficiencia')}
          className={`px-4 py-2 rounded-xl text-body-sm font-bold flex items-center gap-2 transition-all ${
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
          className={`px-4 py-2 rounded-xl text-body-sm font-bold flex items-center gap-2 transition-all ${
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
            onUpdateRoutePricing={() => {}}
            onSyncToFinance={() => onNavigate('driver-financeiro')}
          />
        )
      )}
    </div>
  );
};
