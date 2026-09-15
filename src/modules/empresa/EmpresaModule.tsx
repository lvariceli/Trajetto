/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { ActiveTab, Vehicle, RouteSummary, Driver, OperationalCostConfig } from '../../types';
import { DashboardScreen } from '../../screens/DashboardScreen';
import { ImportScreen } from '../../screens/ImportScreen';
import { OptimizeScreen } from '../../screens/OptimizeScreen';
import { RoutesCockpitScreen } from '../../screens/RoutesCockpitScreen';
import { DriverOperationalCostScreen } from '../../screens/DriverOperationalCostScreen';
import { SettingsScreen } from '../../screens/SettingsScreen';

export interface EmpresaModuleProps {
  currentTab: ActiveTab;
  onNavigate: (tab: ActiveTab) => void;
  currentHub: string;
  routes: RouteSummary[];
  selectedRouteId: string;
  onSelectRouteId: (id: string) => void;
  vehicles: Vehicle[];
  onToggleVehicle: (id: string) => void;
  onToggleAllVehicles: () => void;
  drivers: Driver[];
  onUpdateDrivers: React.Dispatch<React.SetStateAction<Driver[]>>;
  operationalConfig: OperationalCostConfig;
  onUpdateOperationalConfig: React.Dispatch<React.SetStateAction<OperationalCostConfig>>;
}

/**
 * Módulo de Gestão da Empresa (Torre de Controle Logístico, Roteirização VRP, Frota e Custos).
 * Isolado estruturalmente para fácil manutenção, desacoplamento ou futura migração/exportação.
 */
export const EmpresaModule: React.FC<EmpresaModuleProps> = ({
  currentTab,
  onNavigate,
  currentHub,
  routes,
  selectedRouteId,
  onSelectRouteId,
  vehicles,
  onToggleVehicle,
  onToggleAllVehicles,
  drivers,
  onUpdateDrivers,
  operationalConfig,
  onUpdateOperationalConfig,
}) => {
  const selectedRoute = routes.find((r) => r.id === selectedRouteId) || routes[0];

  return (
    <>
      {currentTab === 'dashboard' && (
        <DashboardScreen
          onNavigate={onNavigate}
          routes={routes}
          onSelectRoute={onSelectRouteId}
        />
      )}

      {currentTab === 'importar-pedidos' && (
        <ImportScreen onNavigate={onNavigate} />
      )}

      {currentTab === 'otimizar-vrp' && (
        <OptimizeScreen
          onNavigate={onNavigate}
          vehicles={vehicles}
          onToggleVehicle={onToggleVehicle}
          onToggleAllVehicles={onToggleAllVehicles}
        />
      )}

      {currentTab === 'cockpit-rotas' && (
        <RoutesCockpitScreen
          onNavigate={onNavigate}
          selectedRoute={selectedRoute}
          allRoutes={routes}
          onSelectRouteId={onSelectRouteId}
        />
      )}

      {currentTab === 'motoristas-custos' && (
        <DriverOperationalCostScreen
          onNavigate={onNavigate}
          drivers={drivers}
          onUpdateDrivers={onUpdateDrivers}
          operationalConfig={operationalConfig}
          onUpdateOperationalConfig={onUpdateOperationalConfig}
        />
      )}

      {currentTab === 'configuracoes' && (
        <SettingsScreen
          onNavigate={onNavigate}
          currentHub={currentHub}
        />
      )}
    </>
  );
};
