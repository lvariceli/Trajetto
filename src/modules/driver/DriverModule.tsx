/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { ActiveTab, DriverCustomRoute, DriverExpense, DriverIncome } from '../../types';
import { DriverRoutesScreen } from '../../screens/DriverRoutesScreen';
import { DriverTrajectoryScreen } from '../../screens/DriverTrajectoryScreen';
import { DriverEfficiencyScreen } from '../../screens/DriverEfficiencyScreen';
import { DriverExecutionScreen } from '../../screens/DriverExecutionScreen';
import { DriverFinanceScreen } from '../../screens/DriverFinanceScreen';
import { DriverProfileScreen } from '../../screens/DriverProfileScreen';

export interface DriverModuleProps {
  currentTab: ActiveTab;
  onNavigate: (tab: ActiveTab) => void;
  driverRoutes: DriverCustomRoute[];
  onUpdateDriverRoutes: React.Dispatch<React.SetStateAction<DriverCustomRoute[]>>;
  activeDriverRouteId: string;
  onSelectActiveRouteId: (id: string) => void;
  driverExpenses: DriverExpense[];
  onUpdateDriverExpenses: React.Dispatch<React.SetStateAction<DriverExpense[]>>;
  driverIncomes: DriverIncome[];
  onUpdateDriverIncomes: React.Dispatch<React.SetStateAction<DriverIncome[]>>;
  onSwitchMode?: (mode: 'empresa' | 'motorista') => void;
  isStandalone?: boolean;
}

/**
 * Módulo Completo do Motorista (Trajetto Driver).
 * Pode rodar dentro da aplicação combinada ou de forma 100% autônoma (Standalone PWA).
 */
export const DriverModule: React.FC<DriverModuleProps> = ({
  currentTab,
  onNavigate,
  driverRoutes,
  onUpdateDriverRoutes,
  activeDriverRouteId,
  onSelectActiveRouteId,
  driverExpenses,
  onUpdateDriverExpenses,
  driverIncomes,
  onUpdateDriverIncomes,
  onSwitchMode,
  isStandalone = false,
}) => {
  return (
    <>
      {/* 1. Rotas: Cadastrar novas rotas de forma clean e gerenciar lista */}
      {currentTab === 'driver-rotas' && (
        <DriverRoutesScreen
          onNavigate={onNavigate}
          driverRoutes={driverRoutes}
          onUpdateDriverRoutes={onUpdateDriverRoutes}
          activeRouteId={activeDriverRouteId}
          onSelectActiveRouteId={onSelectActiveRouteId}
          onSelectRouteId={onSelectActiveRouteId}
          driverExpenses={driverExpenses}
          onUpdateDriverExpenses={onUpdateDriverExpenses}
          driverIncomes={driverIncomes}
          onUpdateDriverIncomes={onUpdateDriverIncomes}
        />
      )}

      {/* 2. Trajeto / Roteirização: Sequenciamento de paradas e mapa interativo */}
      {currentTab === 'driver-trajeto' && (
        <DriverTrajectoryScreen
          onNavigate={onNavigate}
          driverRoutes={driverRoutes}
          onUpdateDriverRoutes={onUpdateDriverRoutes}
          activeRouteId={activeDriverRouteId}
          onSelectActiveRouteId={onSelectActiveRouteId}
        />
      )}

      {/* 3. Eficiência: Gráficos de Ocupação volumétrica (m3), carga e calculadora */}
      {currentTab === 'driver-eficiencia' && (
        <DriverEfficiencyScreen
          onNavigate={onNavigate}
          driverRoutes={driverRoutes}
          activeRouteId={activeDriverRouteId}
          onSelectActiveRouteId={onSelectActiveRouteId}
        />
      )}

      {/* 4. Entregas em Campo: Baixa rápida, canhotos e comprovantes */}
      {currentTab === 'driver-entregas' && (
        <DriverExecutionScreen
          onNavigate={onNavigate}
          driverRoutes={driverRoutes}
          onUpdateDriverRoutes={onUpdateDriverRoutes}
          activeRouteId={activeDriverRouteId}
        />
      )}

      {/* 5. Financeiro: Despesas, recebimentos e lucros líquidos */}
      {currentTab === 'driver-financeiro' && (
        <DriverFinanceScreen
          onNavigate={onNavigate}
          driverExpenses={driverExpenses}
          onUpdateDriverExpenses={onUpdateDriverExpenses}
          driverIncomes={driverIncomes}
          onUpdateDriverIncomes={onUpdateDriverIncomes}
          driverRoutes={driverRoutes}
          activeRouteId={activeDriverRouteId}
        />
      )}

      {/* 6. Perfil / PIX */}
      {currentTab === 'driver-perfil' && (
        <DriverProfileScreen
          onNavigate={onNavigate}
          onSwitchMode={onSwitchMode}
        />
      )}
    </>
  );
};
