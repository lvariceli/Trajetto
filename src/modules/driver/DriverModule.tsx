/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { ActiveTab, DriverCustomRoute, DriverExpense, DriverIncome } from '../../types';
import { DriverRoutesScreen } from '../../screens/DriverRoutesScreen';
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

      {currentTab === 'driver-entregas' && (
        <DriverExecutionScreen
          onNavigate={onNavigate}
          driverRoutes={driverRoutes}
          onUpdateDriverRoutes={onUpdateDriverRoutes}
          activeRouteId={activeDriverRouteId}
        />
      )}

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

      {currentTab === 'driver-perfil' && (
        <DriverProfileScreen
          onNavigate={onNavigate}
          onSwitchMode={onSwitchMode}
        />
      )}
    </>
  );
};
