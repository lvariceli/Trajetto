/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Módulo completo do motorista (Trajetto Driver).
 *
 * Roda dentro da aplicação combinada ou de forma 100% autônoma (PWA standalone).
 * Todos os dados vêm do `DriverDataProvider`, que fala com a API e mantém o
 * cache offline — as telas não sabem se estão online.
 */

import React, { Suspense, lazy } from 'react';

import { DriverExecutionScreen } from '../../screens/DriverExecutionScreen';
import { DriverRoutesScreen } from '../../screens/DriverRoutesScreen';
import { useDriverData } from '../../state/DriverDataProvider';
import type { ActiveTab, AppMode } from '../../types';

// Rotas e Entregas são as telas do dia a dia e entram no bundle principal. As
// demais — que carregam Recharts e formulários longos — só são baixadas quando
// o motorista abre a aba, poupando dados na primeira abertura em 4G.
const DriverDashboardScreen = lazy(() =>
  import('../../screens/DriverDashboardScreen').then((m) => ({ default: m.DriverDashboardScreen }))
);
const DriverTrajectoryScreen = lazy(() =>
  import('../../screens/DriverTrajectoryScreen').then((m) => ({ default: m.DriverTrajectoryScreen }))
);
const DriverEfficiencyScreen = lazy(() =>
  import('../../screens/DriverEfficiencyScreen').then((m) => ({ default: m.DriverEfficiencyScreen }))
);
const DriverFinanceScreen = lazy(() =>
  import('../../screens/DriverFinanceScreen').then((m) => ({ default: m.DriverFinanceScreen }))
);
const DriverVehicleCostScreen = lazy(() =>
  import('../../screens/DriverVehicleCostScreen').then((m) => ({
    default: m.DriverVehicleCostScreen,
  }))
);
const DriverProfileScreen = lazy(() =>
  import('../../screens/DriverProfileScreen').then((m) => ({ default: m.DriverProfileScreen }))
);

const ScreenFallback: React.FC = () => (
  <div className="flex-1 flex items-center justify-center py-24">
    <span className="material-symbols-outlined text-[28px] text-primary animate-spin">
      progress_activity
    </span>
  </div>
);

export interface DriverModuleProps {
  currentTab: ActiveTab;
  onNavigate: (tab: ActiveTab) => void;
  onSwitchMode?: (mode: AppMode) => void;
  isStandalone?: boolean;
}

export const DriverModule: React.FC<DriverModuleProps> = ({
  currentTab,
  onNavigate,
  onSwitchMode,
}) => {
  const {
    routes,
    setRoutes,
    expenses,
    setExpenses,
    incomes,
    setIncomes,
    carriers,
    saveCarriers,
    profile,
    saveProfile,
    activeRouteId,
    selectRoute,
    optimizeRoute,
    loading,
  } = useDriverData();

  const currentRouteId = activeRouteId ?? routes[0]?.id ?? '';

  if (loading && routes.length === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center gap-3 py-24">
        <span className="material-symbols-outlined text-[32px] text-primary animate-spin">
          progress_activity
        </span>
        <p className="font-body-md text-body-md text-on-surface-variant">
          Carregando sua operação…
        </p>
      </div>
    );
  }

  return (
    <Suspense fallback={<ScreenFallback />}>
      {/* 1. Início: resumo do dia, rotas abertas e arquivo de comprovantes */}
      {currentTab === 'driver-inicio' && <DriverDashboardScreen onNavigate={onNavigate} />}

      {/* 2. Rotas: cadastro limpo (nome, partida, destinos) e escolha da rota */}
      {currentTab === 'driver-rotas' && (
        <DriverRoutesScreen
          onNavigate={onNavigate}
          driverRoutes={routes}
          onUpdateDriverRoutes={setRoutes}
          activeRouteId={currentRouteId}
          onSelectActiveRouteId={selectRoute}
          onSelectRouteId={selectRoute}
          driverExpenses={expenses}
          onUpdateDriverExpenses={setExpenses}
          driverIncomes={incomes}
          onUpdateDriverIncomes={setIncomes}
          carriers={carriers}
          onUpdateCarriers={saveCarriers}
          profile={profile}
        />
      )}

      {/* 3. Trajeto: roteirização, sequência otimizada e mapa */}
      {currentTab === 'driver-trajeto' && (
        <DriverTrajectoryScreen
          onNavigate={onNavigate}
          driverRoutes={routes}
          onUpdateDriverRoutes={setRoutes}
          activeRouteId={currentRouteId}
          onSelectActiveRouteId={selectRoute}
          onOptimizeRoute={optimizeRoute}
        />
      )}

      {/* 5. Eficiência: cubagem, economia de km e pacing horário */}
      {currentTab === 'driver-eficiencia' && (
        <DriverEfficiencyScreen
          onNavigate={onNavigate}
          driverRoutes={routes}
          activeRouteId={currentRouteId}
          onSelectActiveRouteId={selectRoute}
        />
      )}

      {/* 4. Execução: baixa com POD, insucesso e navegação GPS */}
      {currentTab === 'driver-entregas' && (
        <DriverExecutionScreen
          onNavigate={onNavigate}
          driverRoutes={routes}
          onUpdateDriverRoutes={setRoutes}
          activeRouteId={currentRouteId}
        />
      )}

      {/* 6. Financeiro: despesas, recebimentos e fechamento PIX */}
      {currentTab === 'driver-financeiro' && (
        <DriverFinanceScreen
          onNavigate={onNavigate}
          driverExpenses={expenses}
          onUpdateDriverExpenses={setExpenses}
          driverIncomes={incomes}
          onUpdateDriverIncomes={setIncomes}
          driverRoutes={routes}
          activeRouteId={currentRouteId}
        />
      )}

      {/* 7. Custo operacional do veículo */}
      {currentTab === 'driver-custos' && <DriverVehicleCostScreen onNavigate={onNavigate} />}

      {/* 8. Perfil, veículo, PIX e transportadoras parceiras */}
      {currentTab === 'driver-perfil' && (
        <DriverProfileScreen
          onNavigate={onNavigate}
          onSwitchMode={onSwitchMode}
          profile={profile}
          onSaveProfile={saveProfile}
        />
      )}
    </Suspense>
  );
};
