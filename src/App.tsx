/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { Suspense, lazy, useEffect, useState } from 'react';

import { BottomNav } from './components/BottomNav';
import { DriverHeader } from './components/DriverHeader';
import { Header } from './components/Header';
import { INITIAL_DRIVERS, INITIAL_OPERATIONAL_CONFIG, INITIAL_ROUTES, INITIAL_VEHICLES } from './constants/assets';
import { DriverModule } from './modules/driver/DriverModule';
import { DriverDataProvider } from './state/DriverDataProvider';
import type { ActiveTab, AppMode, Driver, OperationalCostConfig, RouteSummary, Vehicle } from './types';

// A visão de gestão é secundária neste produto: sai do bundle inicial para que
// o app do motorista abra rápido no celular. A navegação GPS ocupa a tela
// inteira e também só é carregada quando acionada.
const EmpresaModule = lazy(() =>
  import('./modules/empresa/EmpresaModule').then((m) => ({ default: m.EmpresaModule }))
);
const ActiveNavigationScreen = lazy(() =>
  import('./screens/ActiveNavigationScreen').then((m) => ({ default: m.ActiveNavigationScreen }))
);

const RouteFallback: React.FC = () => (
  <div className="flex-1 flex items-center justify-center py-24">
    <span className="material-symbols-outlined text-[28px] text-primary animate-spin">
      progress_activity
    </span>
  </div>
);

const DRIVER_TABS: ActiveTab[] = [
  'driver-inicio',
  'driver-rotas',
  'driver-trajeto',
  'driver-entregas',
  'driver-financeiro',
  'driver-eficiencia',
  'driver-custos',
  'driver-perfil',
];

const EMPRESA_TABS: ActiveTab[] = [
  'dashboard',
  'importar-pedidos',
  'otimizar-vrp',
  'cockpit-rotas',
  'motoristas-custos',
  'configuracoes',
];

/** Lê o modo do app a partir da URL (`?mode=motorista`, `#motorista`). */
const getModeFromUrl = (): { mode: AppMode | null; isStandalone: boolean } => {
  if (typeof window === 'undefined') return { mode: null, isStandalone: false };

  const params = new URLSearchParams(window.location.search);
  const queryMode = params.get('mode');
  const standalone = params.get('standalone') === 'true' || params.get('pwa') === 'true';
  if (queryMode === 'motorista' || queryMode === 'empresa') {
    return { mode: queryMode, isStandalone: standalone };
  }

  const hash = window.location.hash.toLowerCase().replace('#', '');
  if (hash.includes('motorista') || hash.includes('driver')) {
    return { mode: 'motorista', isStandalone: hash.includes('standalone') };
  }
  if (hash.includes('empresa')) {
    return { mode: 'empresa', isStandalone: false };
  }

  return { mode: null, isStandalone: false };
};

export default function App() {
  const initialUrlInfo = getModeFromUrl();
  const isStandaloneDriver = initialUrlInfo.isStandalone;

  // O Trajetto Driver é o produto principal: sem indicação explícita em
  // contrário, o app abre direto na visão do motorista.
  const [appMode, setAppMode] = useState<AppMode>(() => {
    if (initialUrlInfo.mode) return initialUrlInfo.mode;
    try {
      const saved = localStorage.getItem('trajetto_app_mode');
      return saved === 'empresa' ? 'empresa' : 'motorista';
    } catch {
      return 'motorista';
    }
  });

  const [currentTab, setCurrentTab] = useState<ActiveTab>(() =>
    (initialUrlInfo.mode ?? 'motorista') === 'empresa' ? 'dashboard' : 'driver-inicio'
  );

  /* -------------------- estado da visão Empresa (secundária) --------------- */

  const [currentHub, setCurrentHub] = useState<string>('CD São Paulo Central');
  const [vehicles, setVehicles] = useState<Vehicle[]>(INITIAL_VEHICLES);
  const [routes] = useState<RouteSummary[]>(INITIAL_ROUTES);
  const [selectedRouteId, setSelectedRouteId] = useState<string>('route-01');

  const [drivers, setDrivers] = useState<Driver[]>(() => {
    try {
      const saved = localStorage.getItem('rotasmart_drivers');
      return saved ? JSON.parse(saved) : INITIAL_DRIVERS;
    } catch {
      return INITIAL_DRIVERS;
    }
  });

  const [operationalConfig, setOperationalConfig] = useState<OperationalCostConfig>(() => {
    try {
      const saved = localStorage.getItem('rotasmart_operational_config');
      return saved ? JSON.parse(saved) : INITIAL_OPERATIONAL_CONFIG;
    } catch {
      return INITIAL_OPERATIONAL_CONFIG;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('trajetto_app_mode', appMode);
    } catch {
      // armazenamento indisponível (aba anônima): segue em memória
    }
  }, [appMode]);

  useEffect(() => {
    try {
      localStorage.setItem('rotasmart_drivers', JSON.stringify(drivers));
    } catch {
      // idem
    }
  }, [drivers]);

  useEffect(() => {
    try {
      localStorage.setItem('rotasmart_operational_config', JSON.stringify(operationalConfig));
    } catch {
      // idem
    }
  }, [operationalConfig]);

  useEffect(() => {
    const handleUrlChange = () => {
      const urlInfo = getModeFromUrl();
      if (urlInfo.mode && urlInfo.mode !== appMode) {
        setAppMode(urlInfo.mode);
        setCurrentTab(urlInfo.mode === 'motorista' ? 'driver-inicio' : 'dashboard');
      }
    };

    window.addEventListener('hashchange', handleUrlChange);
    window.addEventListener('popstate', handleUrlChange);
    return () => {
      window.removeEventListener('hashchange', handleUrlChange);
      window.removeEventListener('popstate', handleUrlChange);
    };
  }, [appMode]);

  const handleToggleVehicle = (id: string) => {
    setVehicles((prev) => prev.map((v) => (v.id === id ? { ...v, active: !v.active } : v)));
  };

  const handleToggleAllVehicles = () => {
    const areAllActive = vehicles.every((v) => v.active);
    setVehicles((prev) => prev.map((v) => ({ ...v, active: !areAllActive })));
  };

  const handleNavigate = (tab: ActiveTab) => {
    setCurrentTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSwitchMode = (newMode: AppMode) => {
    setAppMode(newMode);
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('mode', newMode);
      window.history.replaceState({}, '', url.toString());
    } catch {
      // idem
    }

    if (newMode === 'motorista' && EMPRESA_TABS.includes(currentTab)) {
      setCurrentTab('driver-inicio');
    } else if (newMode === 'empresa' && DRIVER_TABS.includes(currentTab)) {
      setCurrentTab('dashboard');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const showChrome = currentTab !== 'navegacao-ativa';

  return (
    <div className="min-h-screen bg-surface text-on-surface flex flex-col selection:bg-primary selection:text-on-primary">
      {/* ================= MOTORISTA (produto principal) ================= */}
      {appMode === 'motorista' ? (
        <DriverDataProvider>
          {showChrome && (
            <DriverHeader
              currentHub={currentHub}
              onSelectHub={setCurrentHub}
              onNavigateTab={handleNavigate}
              onSwitchMode={isStandaloneDriver ? undefined : handleSwitchMode}
            />
          )}

          <main className={`flex-1 w-full flex flex-col ${showChrome ? 'pt-16' : ''}`}>
            {showChrome ? (
              <DriverModule
                currentTab={currentTab}
                onNavigate={handleNavigate}
                onSwitchMode={isStandaloneDriver ? undefined : handleSwitchMode}
                isStandalone={isStandaloneDriver}
              />
            ) : (
              <Suspense fallback={<RouteFallback />}>
                <ActiveNavigationScreen onBack={() => handleNavigate('driver-entregas')} />
              </Suspense>
            )}
          </main>

          {showChrome && (
            <BottomNav currentTab={currentTab} onSelectTab={handleNavigate} appMode={appMode} />
          )}
        </DriverDataProvider>
      ) : (
        /* ================= EMPRESA (visão secundária) ================= */
        <>
          {showChrome && (
            <Header
              currentHub={currentHub}
              onSelectHub={setCurrentHub}
              onNavigateTab={handleNavigate}
              appMode={appMode}
              onSwitchMode={handleSwitchMode}
            />
          )}

          <main className={`flex-1 w-full flex flex-col ${showChrome ? 'pt-16' : ''}`}>
            {showChrome ? (
              <Suspense fallback={<RouteFallback />}>
              <EmpresaModule
                currentTab={currentTab}
                onNavigate={handleNavigate}
                currentHub={currentHub}
                routes={routes}
                selectedRouteId={selectedRouteId}
                onSelectRouteId={setSelectedRouteId}
                vehicles={vehicles}
                onToggleVehicle={handleToggleVehicle}
                onToggleAllVehicles={handleToggleAllVehicles}
                drivers={drivers}
                onUpdateDrivers={setDrivers}
                operationalConfig={operationalConfig}
                onUpdateOperationalConfig={setOperationalConfig}
              />
              </Suspense>
            ) : (
              <Suspense fallback={<RouteFallback />}>
                <ActiveNavigationScreen onBack={() => handleNavigate('cockpit-rotas')} />
              </Suspense>
            )}
          </main>

          {showChrome && (
            <BottomNav currentTab={currentTab} onSelectTab={handleNavigate} appMode={appMode} />
          )}
        </>
      )}
    </div>
  );
}
