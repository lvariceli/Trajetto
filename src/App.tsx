/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { ActiveTab, AppMode, Vehicle, RouteSummary, Driver, OperationalCostConfig, DriverCustomRoute, DriverExpense, DriverIncome } from './types';
import { INITIAL_VEHICLES, INITIAL_ROUTES, INITIAL_DRIVERS, INITIAL_OPERATIONAL_CONFIG, INITIAL_DRIVER_ROUTES, INITIAL_DRIVER_EXPENSES, INITIAL_DRIVER_INCOMES } from './constants/assets';
import { Header } from './components/Header';
import { BottomNav } from './components/BottomNav';
import { DashboardScreen } from './screens/DashboardScreen';
import { ImportScreen } from './screens/ImportScreen';
import { OptimizeScreen } from './screens/OptimizeScreen';
import { RoutesCockpitScreen } from './screens/RoutesCockpitScreen';
import { ActiveNavigationScreen } from './screens/ActiveNavigationScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { DriverOperationalCostScreen } from './screens/DriverOperationalCostScreen';
import { DriverRoutesScreen } from './screens/DriverRoutesScreen';
import { DriverExecutionScreen } from './screens/DriverExecutionScreen';
import { DriverFinanceScreen } from './screens/DriverFinanceScreen';
import { DriverProfileScreen } from './screens/DriverProfileScreen';

export default function App() {
  // App Mode: 'empresa' vs 'motorista'
  const [appMode, setAppMode] = useState<AppMode>(() => {
    try {
      const saved = localStorage.getItem('rotasmart_app_mode');
      return (saved === 'motorista' || saved === 'empresa') ? saved : 'empresa';
    } catch {
      return 'empresa';
    }
  });

  const [currentTab, setCurrentTab] = useState<ActiveTab>(() => {
    try {
      const savedMode = localStorage.getItem('rotasmart_app_mode');
      return savedMode === 'motorista' ? 'driver-rotas' : 'dashboard';
    } catch {
      return 'dashboard';
    }
  });

  const [currentHub, setCurrentHub] = useState<string>('CD São Paulo Central');
  const [vehicles, setVehicles] = useState<Vehicle[]>(INITIAL_VEHICLES);
  const [routes, setRoutes] = useState<RouteSummary[]>(INITIAL_ROUTES);
  const [selectedRouteId, setSelectedRouteId] = useState<string>('route-01');

  // Drivers state (Empresa view)
  const [drivers, setDrivers] = useState<Driver[]>(() => {
    try {
      const saved = localStorage.getItem('rotasmart_drivers');
      return saved ? JSON.parse(saved) : INITIAL_DRIVERS;
    } catch {
      return INITIAL_DRIVERS;
    }
  });

  // Operational cost configuration (Empresa view)
  const [operationalConfig, setOperationalConfig] = useState<OperationalCostConfig>(() => {
    try {
      const saved = localStorage.getItem('rotasmart_operational_config');
      return saved ? JSON.parse(saved) : INITIAL_OPERATIONAL_CONFIG;
    } catch {
      return INITIAL_OPERATIONAL_CONFIG;
    }
  });

  // Driver Mode Data: Routes, Expenses & Incomes
  const [driverRoutes, setDriverRoutes] = useState<DriverCustomRoute[]>(() => {
    try {
      const saved = localStorage.getItem('rotasmart_driver_routes');
      if (saved) {
        const parsed: DriverCustomRoute[] = JSON.parse(saved);
        // Ensure historical routes from assets (like 02/09/2026) are present if user had earlier session
        const missingInitial = INITIAL_DRIVER_ROUTES.filter(
          (ir) => !parsed.some((p) => p.id === ir.id)
        );
        if (missingInitial.length > 0) {
          return [...parsed, ...missingInitial];
        }
        return parsed;
      }
      return INITIAL_DRIVER_ROUTES;
    } catch {
      return INITIAL_DRIVER_ROUTES;
    }
  });

  const [driverExpenses, setDriverExpenses] = useState<DriverExpense[]>(() => {
    try {
      const saved = localStorage.getItem('rotasmart_driver_expenses');
      return saved ? JSON.parse(saved) : INITIAL_DRIVER_EXPENSES;
    } catch {
      return INITIAL_DRIVER_EXPENSES;
    }
  });

  const [driverIncomes, setDriverIncomes] = useState<DriverIncome[]>(() => {
    try {
      const saved = localStorage.getItem('rotasmart_driver_incomes');
      return saved ? JSON.parse(saved) : INITIAL_DRIVER_INCOMES;
    } catch {
      return INITIAL_DRIVER_INCOMES;
    }
  });

  const [activeDriverRouteId, setActiveDriverRouteId] = useState<string>('driver-route-01');

  // Persist appMode
  useEffect(() => {
    try {
      localStorage.setItem('rotasmart_app_mode', appMode);
    } catch {
      // ignore
    }
  }, [appMode]);

  // Persist drivers
  useEffect(() => {
    try {
      localStorage.setItem('rotasmart_drivers', JSON.stringify(drivers));
    } catch {
      // ignore
    }
  }, [drivers]);

  // Persist operational config
  useEffect(() => {
    try {
      localStorage.setItem('rotasmart_operational_config', JSON.stringify(operationalConfig));
    } catch {
      // ignore
    }
  }, [operationalConfig]);

  // Persist driver data
  useEffect(() => {
    try {
      localStorage.setItem('rotasmart_driver_routes', JSON.stringify(driverRoutes));
    } catch {
      // ignore
    }
  }, [driverRoutes]);

  useEffect(() => {
    try {
      localStorage.setItem('rotasmart_driver_expenses', JSON.stringify(driverExpenses));
    } catch {
      // ignore
    }
  }, [driverExpenses]);

  useEffect(() => {
    try {
      localStorage.setItem('rotasmart_driver_incomes', JSON.stringify(driverIncomes));
    } catch {
      // ignore
    }
  }, [driverIncomes]);

  // Toggle single vehicle active status
  const handleToggleVehicle = (id: string) => {
    setVehicles((prev) =>
      prev.map((v) => (v.id === id ? { ...v, active: !v.active } : v))
    );
  };

  // Toggle all vehicles
  const handleToggleAllVehicles = () => {
    const areAllActive = vehicles.every((v) => v.active);
    setVehicles((prev) => prev.map((v) => ({ ...v, active: !areAllActive })));
  };

  const selectedRoute =
    routes.find((r) => r.id === selectedRouteId) || routes[0];

  const handleNavigate = (tab: ActiveTab) => {
    setCurrentTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Switch between Empresa and Motorista modes
  const handleSwitchMode = (newMode: AppMode) => {
    setAppMode(newMode);
    if (newMode === 'motorista') {
      // If currently on an Empresa tab, switch to Driver default
      const empresaTabs = ['dashboard', 'importar-pedidos', 'otimizar-vrp', 'cockpit-rotas', 'motoristas-custos', 'configuracoes'];
      if (empresaTabs.includes(currentTab)) {
        setCurrentTab('driver-rotas');
      }
    } else {
      // If currently on a Driver tab, switch to Empresa default
      const driverTabs = ['driver-rotas', 'driver-entregas', 'driver-financeiro', 'driver-perfil'];
      if (driverTabs.includes(currentTab)) {
        setCurrentTab('dashboard');
      }
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-surface text-on-surface flex flex-col selection:bg-primary selection:text-on-primary">
      {/* Show header on standard tabs */}
      {currentTab !== 'navegacao-ativa' && (
        <Header
          currentHub={currentHub}
          onSelectHub={setCurrentHub}
          onNavigateTab={handleNavigate}
          appMode={appMode}
          onSwitchMode={handleSwitchMode}
        />
      )}

      {/* Main Content Area */}
      <main className={`flex-1 w-full flex flex-col ${currentTab !== 'navegacao-ativa' ? 'pt-16' : ''}`}>
        {/* ================= EMPRESA SCREENS ================= */}
        {currentTab === 'dashboard' && (
          <DashboardScreen
            onNavigate={handleNavigate}
            routes={routes}
            onSelectRoute={(id) => setSelectedRouteId(id)}
          />
        )}

        {currentTab === 'importar-pedidos' && (
          <ImportScreen onNavigate={handleNavigate} />
        )}

        {currentTab === 'otimizar-vrp' && (
          <OptimizeScreen
            onNavigate={handleNavigate}
            vehicles={vehicles}
            onToggleVehicle={handleToggleVehicle}
            onToggleAllVehicles={handleToggleAllVehicles}
          />
        )}

        {currentTab === 'cockpit-rotas' && (
          <RoutesCockpitScreen
            onNavigate={handleNavigate}
            selectedRoute={selectedRoute}
            allRoutes={routes}
            onSelectRouteId={setSelectedRouteId}
          />
        )}

        {currentTab === 'motoristas-custos' && (
          <DriverOperationalCostScreen
            onNavigate={handleNavigate}
            drivers={drivers}
            onUpdateDrivers={setDrivers}
            operationalConfig={operationalConfig}
            onUpdateOperationalConfig={setOperationalConfig}
          />
        )}

        {currentTab === 'configuracoes' && (
          <SettingsScreen
            onNavigate={handleNavigate}
            currentHub={currentHub}
          />
        )}

        {/* ================= MOTORISTA SCREENS ================= */}
        {currentTab === 'driver-rotas' && (
          <DriverRoutesScreen
            onNavigate={handleNavigate}
            driverRoutes={driverRoutes}
            onUpdateDriverRoutes={setDriverRoutes}
            activeRouteId={activeDriverRouteId}
            onSelectActiveRouteId={setActiveDriverRouteId}
            onSelectRouteId={setActiveDriverRouteId}
            driverExpenses={driverExpenses}
            onUpdateDriverExpenses={setDriverExpenses}
            driverIncomes={driverIncomes}
            onUpdateDriverIncomes={setDriverIncomes}
          />
        )}

        {currentTab === 'driver-entregas' && (
          <DriverExecutionScreen
            onNavigate={handleNavigate}
            driverRoutes={driverRoutes}
            onUpdateDriverRoutes={setDriverRoutes}
            activeRouteId={activeDriverRouteId}
          />
        )}

        {currentTab === 'driver-financeiro' && (
          <DriverFinanceScreen
            onNavigate={handleNavigate}
            driverExpenses={driverExpenses}
            onUpdateDriverExpenses={setDriverExpenses}
            driverIncomes={driverIncomes}
            onUpdateDriverIncomes={setDriverIncomes}
            driverRoutes={driverRoutes}
            activeRouteId={activeDriverRouteId}
          />
        )}

        {currentTab === 'driver-perfil' && (
          <DriverProfileScreen
            onNavigate={handleNavigate}
            onSwitchMode={handleSwitchMode}
          />
        )}

        {/* ================= SHARED GPS NAVIGATION ================= */}
        {currentTab === 'navegacao-ativa' && (
          <ActiveNavigationScreen
            onBack={() => handleNavigate(appMode === 'motorista' ? 'driver-entregas' : 'cockpit-rotas')}
          />
        )}
      </main>

      {/* Show Bottom Nav on all screens except full-screen GPS navigation */}
      {currentTab !== 'navegacao-ativa' && (
        <BottomNav
          currentTab={currentTab}
          onSelectTab={handleNavigate}
          appMode={appMode}
        />
      )}
    </div>
  );
}

