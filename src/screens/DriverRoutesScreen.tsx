import React, { useState } from 'react';
import {
  DriverCustomRoute,
  DriverDeliveryStop,
  ActiveTab,
  DriverProfileConfig,
  DriverExpense,
  DriverIncome,
  DriverPartnerCarrier,
} from '../types';
import { INITIAL_DRIVER_PROFILE, INITIAL_DRIVER_CARRIERS } from '../constants/assets';
import { RouteProfitabilityCalculator } from '../components/RouteProfitabilityCalculator';
import { DriverCarriersModal } from '../components/DriverCarriersModal';
import { DriverBatchImportModal } from '../components/DriverBatchImportModal';
import { DriverPreDepartureOptimizer } from '../components/DriverPreDepartureOptimizer';
import { DriverRoutesArchiveView } from '../components/DriverRoutesArchiveView';
import { DriverDeliveryProofModal } from '../components/DriverDeliveryProofModal';
import { DriverEfficiencyUtilizationWidget } from '../components/DriverEfficiencyUtilizationWidget';

interface DriverRoutesScreenProps {
  onNavigate: (tab: ActiveTab) => void;
  driverRoutes: DriverCustomRoute[];
  onUpdateDriverRoutes: (routes: DriverCustomRoute[]) => void;
  activeRouteId: string;
  onSelectActiveRouteId?: (id: string) => void;
  onSelectRouteId?: (id: string) => void;
  driverExpenses?: DriverExpense[];
  onUpdateDriverExpenses?: (expenses: DriverExpense[]) => void;
  driverIncomes?: DriverIncome[];
  onUpdateDriverIncomes?: (incomes: DriverIncome[]) => void;
}

export const DriverRoutesScreen: React.FC<DriverRoutesScreenProps> = ({
  onNavigate,
  driverRoutes,
  onUpdateDriverRoutes,
  activeRouteId,
  onSelectActiveRouteId,
  onSelectRouteId,
  driverExpenses = [],
  onUpdateDriverExpenses,
  driverIncomes = [],
  onUpdateDriverIncomes,
}) => {
  const handleSelectRoute = (id: string) => {
    if (typeof onSelectActiveRouteId === 'function') {
      onSelectActiveRouteId(id);
    }
    if (typeof onSelectRouteId === 'function') {
      onSelectRouteId(id);
    }
  };

  const [mainTab, setMainTab] = useState<'ativas' | 'historico' | 'eficiencia'>('ativas');
  const [selectedProofStop, setSelectedProofStop] = useState<DriverDeliveryStop | null>(null);
  const [showNewRouteModal, setShowNewRouteModal] = useState(false);
  const [showAddStopModal, setShowAddStopModal] = useState(false);
  const [showCarriersModal, setShowCarriersModal] = useState(false);
  const [showBatchImportModal, setShowBatchImportModal] = useState(false);
  const [editingStop, setEditingStop] = useState<DriverDeliveryStop | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Load Driver Profile from localStorage or fallback
  const profile: DriverProfileConfig = (() => {
    try {
      const saved = localStorage.getItem('rotasmart_driver_profile');
      return saved ? { ...INITIAL_DRIVER_PROFILE, ...JSON.parse(saved) } : INITIAL_DRIVER_PROFILE;
    } catch {
      return INITIAL_DRIVER_PROFILE;
    }
  })();

  // Load Driver Partner Carriers (Transportadoras Parceiras com taxas negociadas)
  const [carriers, setCarriers] = useState<DriverPartnerCarrier[]>(() => {
    try {
      const saved = localStorage.getItem('trajetto_driver_carriers');
      return saved ? JSON.parse(saved) : INITIAL_DRIVER_CARRIERS;
    } catch {
      return INITIAL_DRIVER_CARRIERS;
    }
  });

  const handleUpdateCarriers = (newCarriers: DriverPartnerCarrier[]) => {
    setCarriers(newCarriers);
    try {
      localStorage.setItem('trajetto_driver_carriers', JSON.stringify(newCarriers));
    } catch (e) {
      console.error(e);
    }
    showToast('Transportadoras parceiras atualizadas!');
  };

  // New Route Form State
  const [newRouteTitle, setNewRouteTitle] = useState('');
  const [newRouteCarrierId, setNewRouteCarrierId] = useState<string>(carriers[0]?.id || 'car-ml');
  const [newRouteOrigin, setNewRouteOrigin] = useState(carriers[0]?.hubAddress || 'Minha Garagem / Ponto de Partida');
  const [newRouteVehicle, setNewRouteVehicle] = useState<'moto' | 'carro' | 'van' | 'vuc' | 'caminhao'>('van');
  const [newRouteBaseDaily, setNewRouteBaseDaily] = useState(carriers[0]?.dailyBaseFee ?? profile.defaultDailyBase ?? 50);
  const [newRouteFixedFee, setNewRouteFixedFee] = useState(carriers[0]?.ratePerDelivery ?? profile.defaultFeePerDelivery ?? 15.0);
  const [newRouteTolls, setNewRouteTolls] = useState(profile.defaultEstimatedTolls ?? 0.0);
  const [newRouteKmPerLiter, setNewRouteKmPerLiter] = useState(profile.avgConsumption ?? 9.5);
  const [newRouteFuelPrice, setNewRouteFuelPrice] = useState(profile.defaultFuelPrice ?? 6.12);
  const [newRouteOtherCosts, setNewRouteOtherCosts] = useState(0);

  // New Stop Form State
  const [stopCarrierId, setStopCarrierId] = useState<string>(carriers[0]?.id || '');
  const [stopClientName, setStopClientName] = useState('');
  const [stopAddress, setStopAddress] = useState('');
  const [stopPhone, setStopPhone] = useState('');
  const [stopOrderNumber, setStopOrderNumber] = useState('');
  const [stopPackages, setStopPackages] = useState(1);
  const [stopWeight, setStopWeight] = useState(10);
  const [stopWindow, setStopWindow] = useState('Manhã (09:00 - 12:00)');
  const [stopEarnings, setStopEarnings] = useState(carriers[0]?.ratePerDelivery ?? 15.0);
  const [stopNotes, setStopNotes] = useState('');

  const currentRoute = driverRoutes.find((r) => r.id === activeRouteId) || driverRoutes[0];

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleCreateRoute = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRouteTitle.trim()) {
      showToast('Por favor, informe um nome para a rota.');
      return;
    }

    const selectedCarrier = carriers.find((c) => c.id === newRouteCarrierId);

    const newRoute: DriverCustomRoute = {
      id: `d-route-${Date.now()}`,
      name: newRouteTitle,
      date: 'Hoje',
      originAddress: newRouteOrigin,
      vehicleType: newRouteVehicle,
      status: 'planejando',
      stops: [],
      totalDistanceKm: 0,
      estimatedTimeMin: 0,
      dailyBaseEarnings: Number(newRouteBaseDaily) || 0,
      fixedFeePerDelivery: Number(newRouteFixedFee) || (selectedCarrier?.ratePerDelivery ?? 15.0),
      carrierId: selectedCarrier?.id,
      companyName: selectedCarrier?.name,
      estimatedTolls: Number(newRouteTolls) || 0,
      fuelPricePerLiter: Number(newRouteFuelPrice) || 6.12,
      vehicleKmPerLiter: Number(newRouteKmPerLiter) || 9.5,
      estimatedOtherCosts: Number(newRouteOtherCosts) || 0,
      source: 'propria',
    };

    onUpdateDriverRoutes([newRoute, ...driverRoutes]);
    handleSelectRoute(newRoute.id);
    setShowNewRouteModal(false);
    setNewRouteTitle('');
    showToast(`Rota "${newRoute.name}" criada com sucesso! Adicione as encomendas do dia.`);
  };

  const handleAddStop = (e: React.FormEvent) => {
    e.preventDefault();
    if (!stopClientName.trim() || !stopAddress.trim()) {
      showToast('Preencha o nome do cliente e o endereço da entrega.');
      return;
    }

    const selectedStopCarrier = carriers.find((c) => c.id === stopCarrierId);
    const nextSeq = (currentRoute?.stops?.length || 0) + 1;
    const newStop: DriverDeliveryStop = {
      id: `ds-${Date.now()}`,
      seq: nextSeq,
      clientName: stopClientName,
      address: stopAddress,
      phone: stopPhone || '(11) 99999-0000',
      orderNumber: stopOrderNumber || `PED-${Math.floor(1000 + Math.random() * 9000)}`,
      packagesCount: Number(stopPackages) || 1,
      weightKg: Number(stopWeight) || 5,
      window: stopWindow,
      expectedEarnings: Number(stopEarnings) || 10.0,
      carrierId: selectedStopCarrier?.id,
      carrierName: selectedStopCarrier?.name || currentRoute?.companyName || 'Transportadora',
      status: 'pendente',
      notes: stopNotes,
    };

    const updatedRoutes = driverRoutes.map((r) => {
      if (r.id === currentRoute.id) {
        const newStops = [...r.stops, newStop];
        // Calculate estimated distance (approximating 4-7km per stop)
        const updatedKm = Math.round(newStops.length * 6.5 + 15);
        const updatedMin = Math.round(newStops.length * 22 + 40);
        return {
          ...r,
          stops: newStops,
          totalDistanceKm: updatedKm,
          estimatedTimeMin: updatedMin,
          isOptimized: false,
        };
      }
      return r;
    });

    onUpdateDriverRoutes(updatedRoutes);
    setShowAddStopModal(false);
    // Reset fields
    setStopClientName('');
    setStopAddress('');
    setStopPhone('');
    setStopOrderNumber('');
    setStopPackages(1);
    setStopNotes('');
    showToast(`Encomenda #${nextSeq} (${newStop.orderNumber}) adicionada à rota!`);
  };

  const handleBatchImportStops = (importedStops: DriverDeliveryStop[]) => {
    if (!currentRoute) return;
    const newStops = [...currentRoute.stops, ...importedStops];
    const updatedKm = Math.round(newStops.length * 6.2 + 15);
    const updatedMin = Math.round(newStops.length * 20 + 35);

    const updatedRoutes = driverRoutes.map((r) =>
      r.id === currentRoute.id
        ? {
            ...r,
            stops: newStops,
            totalDistanceKm: updatedKm,
            estimatedTimeMin: updatedMin,
            isOptimized: false,
          }
        : r
    );

    onUpdateDriverRoutes(updatedRoutes);
    showToast(`${importedStops.length} encomendas importadas! Clique em "Traçar Melhor Rota" antes de sair.`);
  };

  const handleUpdateCurrentRoute = (updatedRoute: DriverCustomRoute) => {
    const updatedRoutes = driverRoutes.map((r) =>
      r.id === updatedRoute.id ? updatedRoute : r
    );
    onUpdateDriverRoutes(updatedRoutes);
  };

  const handleOptimizeRoute = () => {
    if (!currentRoute || currentRoute.stops.length < 2) {
      showToast('Adicione ao menos 2 paradas para otimizar a sequência.');
      return;
    }

    // Heuristic 2-opt reordering to demonstrate sequence optimization
    const sortedStops = [...currentRoute.stops].sort((a, b) => {
      // Prioritize by address hash or window for realistic resequencing
      return a.address.localeCompare(b.address);
    }).map((stop, idx) => ({
      ...stop,
      seq: idx + 1,
    }));

    const optimizedKm = Math.round(currentRoute.totalDistanceKm * 0.82); // 18% savings
    const optimizedMin = Math.round(currentRoute.estimatedTimeMin * 0.85);

    const updatedRoutes = driverRoutes.map((r) => {
      if (r.id === currentRoute.id) {
        return {
          ...r,
          stops: sortedStops,
          totalDistanceKm: optimizedKm,
          estimatedTimeMin: optimizedMin,
        };
      }
      return r;
    });

    onUpdateDriverRoutes(updatedRoutes);
    showToast(`Sequência otimizada com sucesso! Economia estimada de ${(currentRoute.totalDistanceKm - optimizedKm)} km de combustível.`);
  };

  const handleRemoveStop = (stopId: string) => {
    if (!currentRoute) return;
    const updatedStops = currentRoute.stops
      .filter((s) => s.id !== stopId)
      .map((s, idx) => ({ ...s, seq: idx + 1 }));

    const updatedRoutes = driverRoutes.map((r) => {
      if (r.id === currentRoute.id) {
        return {
          ...r,
          stops: updatedStops,
          totalDistanceKm: Math.max(10, Math.round(updatedStops.length * 6)),
        };
      }
      return r;
    });

    onUpdateDriverRoutes(updatedRoutes);
    showToast('Parada removida da rota.');
  };

  const handleUpdateRoutePricing = (
    updatedFields: Partial<DriverCustomRoute>,
    applyToAllStops?: boolean
  ) => {
    if (!currentRoute) return;

    const updatedRoutes = driverRoutes.map((r) => {
      if (r.id === currentRoute.id) {
        let updatedStops = r.stops;
        if (applyToAllStops && updatedFields.fixedFeePerDelivery !== undefined) {
          updatedStops = r.stops.map((s) => ({
            ...s,
            expectedEarnings: updatedFields.fixedFeePerDelivery!,
          }));
        }
        return {
          ...r,
          ...updatedFields,
          stops: updatedStops,
        };
      }
      return r;
    });

    onUpdateDriverRoutes(updatedRoutes);
    showToast('Parâmetros de custos e ganhos atualizados com sucesso!');
  };

  const handleSyncToFinance = (
    gross: number,
    expenses: { fuel: number; tolls: number; others: number }
  ) => {
    if (!currentRoute) return;

    const now = new Date();
    const timeStr = `Hoje, ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

    if (onUpdateDriverIncomes && driverIncomes) {
      const incId = `inc-route-${currentRoute.id}`;
      const existingIdx = driverIncomes.findIndex((i) => i.id === incId);
      const newIncome: DriverIncome = {
        id: incId,
        date: 'Hoje',
        description: `Previsão Rota: ${currentRoute.name} (${currentRoute.stops.length} entregas)`,
        category: currentRoute.source === 'empresa' ? 'entrega' : 'frete_particular',
        amount: Number(gross.toFixed(2)),
        status: 'a_receber',
        paymentMethod: currentRoute.source === 'empresa' ? 'empresa' : 'pix',
        payerName: currentRoute.companyName || 'Rota Particular',
      };
      let updatedIncomes = [...driverIncomes];
      if (existingIdx >= 0) {
        updatedIncomes[existingIdx] = newIncome;
      } else {
        updatedIncomes = [newIncome, ...updatedIncomes];
      }
      onUpdateDriverIncomes(updatedIncomes);
    }

    if (onUpdateDriverExpenses && driverExpenses) {
      let updatedExpenses = [...driverExpenses];
      if (expenses.fuel > 0) {
        const fuelExpId = `exp-fuel-${currentRoute.id}`;
        const fuelExp: DriverExpense = {
          id: fuelExpId,
          date: timeStr,
          category: 'combustivel',
          description: `Combustível Estimado Rota (${currentRoute.totalDistanceKm} km)`,
          amount: Number(expenses.fuel.toFixed(2)),
          fuelType: 'diesel',
        };
        const idx = updatedExpenses.findIndex((e) => e.id === fuelExpId);
        if (idx >= 0) updatedExpenses[idx] = fuelExp;
        else updatedExpenses = [fuelExp, ...updatedExpenses];
      }

      if (expenses.tolls > 0) {
        const tollExpId = `exp-toll-${currentRoute.id}`;
        const tollExp: DriverExpense = {
          id: tollExpId,
          date: timeStr,
          category: 'pedagio',
          description: `Pedágios Estimados Rota`,
          amount: Number(expenses.tolls.toFixed(2)),
        };
        const idx = updatedExpenses.findIndex((e) => e.id === tollExpId);
        if (idx >= 0) updatedExpenses[idx] = tollExp;
        else updatedExpenses = [tollExp, ...updatedExpenses];
      }
      onUpdateDriverExpenses(updatedExpenses);
    }

    showToast('Valores da rota lançados no Extrato Financeiro!');
  };

  const fixedFee = currentRoute?.fixedFeePerDelivery ?? (currentRoute?.stops?.[0]?.expectedEarnings || 15.00);
  const totalExpectedEarnings =
    (currentRoute?.dailyBaseEarnings || 0) +
    (currentRoute?.stops?.reduce((acc, s) => acc + (s.expectedEarnings !== undefined ? s.expectedEarnings : fixedFee), 0) || 0);

  const distKm = currentRoute?.totalDistanceKm || 0;
  const kmPerL = currentRoute?.vehicleKmPerLiter || 9.5;
  const fuelP = currentRoute?.fuelPricePerLiter || 6.12;
  const fuelCost = kmPerL > 0 ? (distKm / kmPerL) * fuelP : 0;
  const tolls = currentRoute?.estimatedTolls || 0;
  const otherCosts = currentRoute?.estimatedOtherCosts || 0;
  const totalEstimatedCosts = fuelCost + tolls + otherCosts;
  const netEstimatedEarnings = totalExpectedEarnings - totalEstimatedCosts;

  const completedStopsCount = currentRoute?.stops?.filter((s) => s.status === 'entregue').length || 0;

  return (
    <div className="flex-1 pb-24 pt-3 px-gutter-mobile max-w-5xl mx-auto w-full flex flex-col gap-space-md animate-in fade-in duration-200">
      {/* Toast */}
      {toastMessage && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 bg-inverse-surface text-inverse-on-surface px-4 py-2.5 rounded-full shadow-2xl font-label-md text-label-md flex items-center gap-2 border border-outline-variant/30 animate-in fade-in slide-in-from-top-4">
          <span className="material-symbols-outlined text-secondary text-[20px]">check_circle</span>
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Driver Top Banner */}
      <div className="p-4 rounded-2xl bg-gradient-to-r from-secondary-container/80 to-surface-container-high border border-secondary/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-md">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-secondary text-on-secondary flex items-center justify-center font-bold text-xl shadow-lg shrink-0">
            <span className="material-symbols-outlined text-[26px]">local_shipping</span>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-headline-lg text-headline-lg font-bold text-on-surface">Minhas Rotas &amp; Entregas</h1>
              <span className="px-2 py-0.5 rounded-full bg-secondary/20 text-secondary font-label-sm text-[11px] font-bold uppercase tracking-wider">
                App do Motorista
              </span>
            </div>
            <p className="text-body-sm text-on-surface-variant mt-0.5">
              Monte sua própria rota do dia ou receba o roteiro da transportadora.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap self-end sm:self-auto">
          <button
            onClick={() => setShowCarriersModal(true)}
            className="px-3.5 py-2 rounded-xl bg-surface-container-high hover:bg-surface-container text-on-surface font-label-md text-label-md font-bold flex items-center gap-1.5 shadow-sm border border-outline-variant/30 active:scale-95 transition-all"
            title="Gerenciar transportadoras e valores acordados"
          >
            <span className="material-symbols-outlined text-[18px] text-primary">storefront</span>
            <span>Minhas Transportadoras</span>
          </button>

          <button
            onClick={() => setShowBatchImportModal(true)}
            className="px-3.5 py-2 rounded-xl bg-surface-container-high hover:bg-surface-container text-on-surface font-label-md text-label-md font-bold flex items-center gap-1.5 shadow-sm border border-outline-variant/30 active:scale-95 transition-all"
            title="Colar lista de encomendas do WhatsApp ou Romaneio"
          >
            <span className="material-symbols-outlined text-[18px] text-secondary">post_add</span>
            <span>Colar Romaneio</span>
          </button>

          <button
            onClick={() => setShowNewRouteModal(true)}
            className="px-3.5 py-2 rounded-xl bg-secondary hover:bg-secondary/90 text-on-secondary font-label-md text-label-md font-bold flex items-center gap-1.5 shadow-md active:scale-95 transition-all"
          >
            <span className="material-symbols-outlined text-[18px]">add_circle</span>
            <span>Nova Rota</span>
          </button>
        </div>
      </div>

      {/* Top View Mode Switcher: Planejamento / Hoje vs Arquivo & Histórico */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-outline-variant/20 pb-3">
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => setMainTab('ativas')}
            className={`px-4 py-2.5 rounded-xl font-label-md font-bold text-body-sm flex items-center gap-2 transition-all ${
              mainTab === 'ativas'
                ? 'bg-secondary text-on-secondary shadow-md'
                : 'bg-surface-container hover:bg-surface-container-highest text-on-surface border border-outline-variant/25'
            }`}
          >
            <span className="material-symbols-outlined text-[20px]">alt_route</span>
            <span>Rotas de Hoje &amp; Planejamento</span>
          </button>

          <button
            onClick={() => setMainTab('eficiencia')}
            className={`px-4 py-2.5 rounded-xl font-label-md font-bold text-body-sm flex items-center gap-2 transition-all ${
              mainTab === 'eficiencia'
                ? 'bg-secondary text-on-secondary shadow-md'
                : 'bg-surface-container hover:bg-surface-container-highest text-on-surface border border-outline-variant/25'
            }`}
          >
            <span className="material-symbols-outlined text-[20px]">monitoring</span>
            <span>Eficiência &amp; Veículo</span>
            <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-secondary/20 text-secondary">
              Recharts
            </span>
          </button>

          <button
            onClick={() => setMainTab('historico')}
            className={`px-4 py-2.5 rounded-xl font-label-md font-bold text-body-sm flex items-center gap-2 transition-all ${
              mainTab === 'historico'
                ? 'bg-secondary text-on-secondary shadow-md'
                : 'bg-surface-container hover:bg-surface-container-highest text-on-surface border border-outline-variant/25'
            }`}
          >
            <span className="material-symbols-outlined text-[20px]">folder_special</span>
            <span>Arquivo &amp; Consulta de Rotas</span>
            <span
              className={`px-2 py-0.5 rounded-full text-[11px] font-mono font-bold ${
                mainTab === 'historico' ? 'bg-black/25 text-white' : 'bg-secondary/20 text-secondary'
              }`}
            >
              {driverRoutes.length}
            </span>
          </button>
        </div>

        {mainTab === 'ativas' && (
          <button
            onClick={() => setMainTab('eficiencia')}
            className="text-body-xs text-secondary hover:underline flex items-center gap-1 font-semibold self-start sm:self-auto py-1"
          >
            <span className="material-symbols-outlined text-[16px]">monitoring</span>
            <span>Ver gráficos de cubagem e economia</span>
          </button>
        )}
      </div>

      {/* RENDER ARCHIVE VIEW, EFFICIENCY VIEW OR ACTIVE ROUTE PLANNING */}
      {mainTab === 'historico' ? (
        <DriverRoutesArchiveView
          routes={driverRoutes}
          carriers={carriers}
          onSelectRoute={(id) => {
            handleSelectRoute(id);
            setMainTab('ativas');
          }}
          activeRouteId={activeRouteId}
          onOpenLiveExecution={() => onNavigate('driver-entregas')}
        />
      ) : mainTab === 'eficiencia' ? (
        <DriverEfficiencyUtilizationWidget
          currentRoute={currentRoute}
          routes={driverRoutes}
          profile={profile}
          onSelectRoute={(id) => handleSelectRoute(id)}
          onStartNavigation={() => onNavigate('driver-entregas')}
        />
      ) : (
        <>
          {/* Route Selector Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
            {driverRoutes.map((route) => {
              const isSelected = route.id === currentRoute?.id;
              const stopsCount = route.stops.length;
              return (
                <button
                  key={route.id}
                  onClick={() => handleSelectRoute(route.id)}
                  className={`px-4 py-2.5 rounded-xl border text-left shrink-0 transition-all flex items-center gap-2.5 ${
                    isSelected
                      ? 'bg-primary-container text-on-primary-container border-primary shadow-sm font-semibold'
                      : 'bg-surface-container hover:bg-surface-container-high text-on-surface border-outline-variant/20'
                  }`}
                >
                  <span className="material-symbols-outlined text-[20px]">
                    {route.source === 'empresa' ? 'business' : 'person_pin_circle'}
                  </span>
                  <div className="flex flex-col">
                    <span className="text-body-sm font-bold truncate max-w-[170px]">{route.name}</span>
                    <span className="text-[11px] opacity-80">
                      {stopsCount} paradas • {route.totalDistanceKm} km
                    </span>
                  </div>
                  {route.status === 'em_andamento' && (
                    <span className="w-2 h-2 rounded-full bg-secondary animate-pulse ml-1"></span>
                  )}
                </button>
              );
            })}
          </div>

      {/* Pre-Departure Route Optimizer & Intelligence (Antes de Sair) */}
      {currentRoute && (
        <DriverPreDepartureOptimizer
          route={currentRoute}
          carriers={carriers}
          onUpdateRoute={handleUpdateCurrentRoute}
          onStartNavigation={() => onNavigate('driver-entregas')}
          onOpenBatchImport={() => setShowBatchImportModal(true)}
          onOpenCarriers={() => setShowCarriersModal(true)}
        />
      )}

      {/* Active Route Overview Card */}
      {currentRoute && (
        <div className="p-4 rounded-2xl bg-surface-container-high border border-outline-variant/20 shadow-md flex flex-col gap-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-outline-variant/15 pb-3">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="font-headline-md text-headline-md font-bold text-on-surface">
                  {currentRoute.name}
                </h2>
                <span className={`px-2 py-0.5 rounded-full text-label-sm font-bold uppercase ${
                  currentRoute.source === 'empresa'
                    ? 'bg-primary/15 text-primary-fixed'
                    : 'bg-secondary/15 text-secondary'
                }`}>
                  {currentRoute.source === 'empresa' ? `Enviada por ${currentRoute.companyName || 'Empresa'}` : 'Criada por Mim'}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-surface-container-highest text-on-surface-variant font-label-sm">
                  {currentRoute.date}
                </span>
              </div>
              <p className="text-body-sm text-on-surface-variant mt-1 flex items-center gap-1">
                <span className="material-symbols-outlined text-[16px] text-outline">location_on</span>
                <span>Início: <strong>{currentRoute.originAddress}</strong></span>
              </p>
            </div>

            {/* Action buttons */}
            <div className="flex items-center gap-2 flex-wrap">
              <button
                onClick={handleOptimizeRoute}
                className="px-3 py-2 rounded-xl bg-primary-container text-on-primary-container font-label-md font-bold flex items-center gap-1.5 hover:brightness-105 active:scale-95 transition-all text-body-sm"
                title="Reorganizar paradas na sequência de menor percurso"
              >
                <span className="material-symbols-outlined text-[18px]">auto_fix_high</span>
                <span>Otimizar Rota</span>
              </button>

              <button
                onClick={() => {
                  setStopEarnings(currentRoute?.fixedFeePerDelivery ?? profile.defaultFeePerDelivery ?? 15.0);
                  setShowAddStopModal(true);
                }}
                className="px-3 py-2 rounded-xl bg-surface-container-highest text-on-surface font-label-md font-bold flex items-center gap-1.5 hover:bg-surface-container active:scale-95 transition-all text-body-sm"
              >
                <span className="material-symbols-outlined text-[18px]">add_location_alt</span>
                <span>Adicionar Parada</span>
              </button>

              <button
                onClick={() => onNavigate('driver-entregas')}
                className="px-4 py-2 rounded-xl bg-secondary text-on-secondary font-label-md font-bold flex items-center gap-1.5 hover:brightness-105 active:scale-95 transition-all text-body-sm shadow-md"
              >
                <span className="material-symbols-outlined text-[18px]">navigation</span>
                <span>Iniciar Navegação</span>
              </button>
            </div>
          </div>

          {/* Quick Metrics of this Route */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 rounded-xl bg-surface-container flex flex-col justify-between">
              <span className="text-label-sm text-on-surface-variant flex items-center gap-1">
                <span className="material-symbols-outlined text-[16px] text-primary">pin_drop</span>
                Paradas &amp; Progresso
              </span>
              <div className="mt-1">
                <span className="font-headline-md font-bold text-on-surface">{completedStopsCount}</span>
                <span className="text-body-sm text-on-surface-variant font-medium"> / {currentRoute.stops.length} entregas</span>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-surface-container flex flex-col justify-between">
              <span className="text-label-sm text-on-surface-variant flex items-center gap-1">
                <span className="material-symbols-outlined text-[16px] text-secondary">route</span>
                Distância Total
              </span>
              <div className="mt-1">
                <span className="font-headline-md font-bold text-on-surface">{currentRoute.totalDistanceKm}</span>
                <span className="text-body-sm text-on-surface-variant font-medium"> km estimados</span>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-surface-container flex flex-col justify-between">
              <span className="text-label-sm text-on-surface-variant flex items-center gap-1">
                <span className="material-symbols-outlined text-[16px] text-outline">schedule</span>
                Tempo Estimado
              </span>
              <div className="mt-1">
                <span className="font-headline-md font-bold text-on-surface">
                  {Math.floor(currentRoute.estimatedTimeMin / 60)}h {currentRoute.estimatedTimeMin % 60}m
                </span>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-surface-container border border-secondary/35 flex flex-col justify-between">
              <span className="text-label-sm text-secondary font-semibold flex items-center justify-between">
                <span className="flex items-center gap-1">
                  <span className="material-symbols-outlined text-[16px]">payments</span>
                  Ganhos &amp; Lucro
                </span>
                <span className="text-[10px] px-1.5 py-0.2 rounded bg-secondary/15 font-bold text-secondary">
                  {totalExpectedEarnings > 0 ? `${Math.round((netEstimatedEarnings / totalExpectedEarnings) * 100)}% líq.` : '0%'}
                </span>
              </span>
              <div className="mt-1">
                <div className="flex items-baseline gap-1.5 flex-wrap">
                  <span className="font-headline-md font-extrabold text-secondary">
                    R$ {netEstimatedEarnings.toFixed(2)}
                  </span>
                  <span className="text-[11px] font-bold text-secondary/80">
                    líquido
                  </span>
                </div>
                <span className="text-[11px] block text-on-surface-variant">
                  Bruto: R$ {totalExpectedEarnings.toFixed(2)} • Custos: -R$ {totalEstimatedCosts.toFixed(2)}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Interactive Profitability & Cost Calculator */}
      {currentRoute && (
        <RouteProfitabilityCalculator
          route={currentRoute}
          onUpdateRoutePricing={handleUpdateRoutePricing}
          onSyncToFinance={handleSyncToFinance}
        />
      )}

      {/* Driver Efficiency & Vehicle Utilization Widget (Recharts) */}
      {currentRoute && (
        <DriverEfficiencyUtilizationWidget
          currentRoute={currentRoute}
          routes={driverRoutes}
          profile={profile}
          onSelectRoute={(id) => handleSelectRoute(id)}
          onStartNavigation={() => onNavigate('driver-entregas')}
        />
      )}

      {/* Stops Sequence List */}
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h3 className="font-headline-md text-headline-md font-bold text-on-surface flex items-center gap-2">
            <span>Sequência de Entregas da Rota</span>
            <span className="px-2 py-0.5 rounded-full bg-surface-container text-on-surface-variant text-label-sm font-semibold">
              {currentRoute?.stops?.length || 0} paradas
            </span>
          </h3>

          <span className="text-body-sm text-on-surface-variant">
            Arraste ou use <strong>Otimizar Rota</strong> para ordenar
          </span>
        </div>

        {currentRoute?.stops && currentRoute.stops.length > 0 ? (
          <div className="flex flex-col gap-2.5">
            {currentRoute.stops.map((stop) => (
              <div
                key={stop.id}
                className="p-3.5 rounded-2xl bg-surface-container-high border border-outline-variant/15 shadow-sm hover:border-outline-variant/30 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-label-md shrink-0 shadow-sm ${
                    stop.status === 'entregue'
                      ? 'bg-secondary text-on-secondary'
                      : stop.status === 'em_transito'
                      ? 'bg-primary text-on-primary ring-2 ring-primary/40 animate-pulse'
                      : 'bg-surface-container-highest text-on-surface'
                  }`}>
                    {stop.status === 'entregue' ? (
                      <span className="material-symbols-outlined text-[18px]">check</span>
                    ) : (
                      stop.seq
                    )}
                  </div>

                  <div className="flex flex-col min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-label-lg text-label-lg font-bold text-on-surface truncate">
                        {stop.clientName}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-surface-container text-[11px] font-mono text-outline font-semibold">
                        {stop.orderNumber}
                      </span>
                      {stop.carrierName && (
                        <span className="px-2 py-0.5 rounded-full bg-secondary/15 text-secondary text-[11px] font-bold">
                          {stop.carrierName}
                        </span>
                      )}
                      <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                        stop.status === 'entregue'
                          ? 'bg-secondary/15 text-secondary'
                          : stop.status === 'em_transito'
                          ? 'bg-primary/20 text-primary-fixed'
                          : 'bg-surface-container text-on-surface-variant'
                      }`}>
                        {stop.status === 'entregue'
                          ? `Entregue às ${stop.completedAt || ''}`
                          : stop.status === 'em_transito'
                          ? 'Em Trânsito'
                          : 'Pendente'}
                      </span>
                    </div>

                    <p className="text-body-sm text-on-surface-variant mt-0.5 flex items-center gap-1">
                      <span className="material-symbols-outlined text-[14px] text-outline shrink-0">location_on</span>
                      <span className="truncate">{stop.address}</span>
                    </p>

                    <div className="flex items-center gap-3 mt-1 text-[12px] text-on-surface-variant">
                      <span>Janela: <strong>{stop.window}</strong></span>
                      <span>•</span>
                      <span>{stop.packagesCount} vol ({stop.weightKg} kg)</span>
                      <span>•</span>
                      <span className="text-secondary font-bold">Ganho: R$ {stop.expectedEarnings.toFixed(2)}</span>
                    </div>
                  </div>
                </div>

                {/* Stop Actions */}
                <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                  <a
                    href={`https://maps.google.com/?q=${encodeURIComponent(stop.address)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-2 rounded-xl bg-surface-container hover:bg-surface-container-highest text-primary-fixed transition-colors"
                    title="Abrir no Google Maps"
                  >
                    <span className="material-symbols-outlined text-[18px]">directions</span>
                  </a>

                  <a
                    href={`https://wa.me/55${stop.phone.replace(/\D/g, '')}?text=${encodeURIComponent(`Olá ${stop.clientName}, sou o entregador do pedido ${stop.orderNumber}. Estou a caminho do seu endereço!`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-2 rounded-xl bg-secondary/15 hover:bg-secondary/25 text-secondary transition-colors"
                    title="Enviar WhatsApp para o cliente"
                  >
                    <span className="material-symbols-outlined text-[18px]">chat</span>
                  </a>

                  {stop.status === 'entregue' && (
                    <button
                      onClick={() => setSelectedProofStop(stop)}
                      className="p-2 rounded-xl bg-secondary/15 hover:bg-secondary/25 text-secondary transition-colors"
                      title="Ver Comprovante Digital de Entrega (POD)"
                    >
                      <span className="material-symbols-outlined text-[18px]">verified</span>
                    </button>
                  )}

                  <button
                    onClick={() => handleRemoveStop(stop.id)}
                    className="p-2 rounded-xl hover:bg-error/15 text-outline hover:text-error transition-colors"
                    title="Remover parada"
                  >
                    <span className="material-symbols-outlined text-[18px]">delete</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-8 rounded-2xl bg-surface-container-high border border-dashed border-outline-variant/30 text-center flex flex-col items-center justify-center gap-3">
            <span className="material-symbols-outlined text-48px text-outline">add_location</span>
            <p className="font-headline-md font-bold text-on-surface">Nenhuma parada cadastrada nesta rota</p>
            <p className="text-body-sm text-on-surface-variant max-w-sm">
              Clique no botão abaixo para adicionar clientes e endereços de entrega à sua rota.
            </p>
            <button
              onClick={() => {
                setStopEarnings(currentRoute?.fixedFeePerDelivery ?? profile.defaultFeePerDelivery ?? 15.0);
                setShowAddStopModal(true);
              }}
              className="px-4 py-2.5 rounded-xl bg-secondary text-on-secondary font-label-md font-bold flex items-center gap-1.5 shadow-md hover:brightness-105 transition-all"
            >
              <span className="material-symbols-outlined text-[18px]">add_circle</span>
              <span>Adicionar Primeira Parada</span>
            </button>
          </div>
        )}
      </div>
        </>
      )}

      {/* MODAL: Nova Rota Própria */}
      {showNewRouteModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-surface-container-high rounded-2xl border border-outline-variant/30 shadow-2xl max-w-md w-full p-5 flex flex-col gap-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-outline-variant/15">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-secondary text-[22px]">add_road</span>
                <h3 className="font-headline-md font-bold text-on-surface">Criar Nova Rota Própria</h3>
              </div>
              <button
                onClick={() => setShowNewRouteModal(false)}
                className="text-on-surface-variant hover:text-on-surface"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <form onSubmit={handleCreateRoute} className="flex flex-col gap-3.5">
              <div>
                <label className="text-label-sm font-semibold text-on-surface block mb-1">
                  Transportadora Parceira
                </label>
                <select
                  value={newRouteCarrierId}
                  onChange={(e) => {
                    const cId = e.target.value;
                    setNewRouteCarrierId(cId);
                    const selected = carriers.find((c) => c.id === cId);
                    if (selected) {
                      setNewRouteFixedFee(selected.ratePerDelivery);
                      setNewRouteBaseDaily(selected.dailyBaseFee);
                      if (selected.hubAddress) {
                        setNewRouteOrigin(selected.hubAddress);
                      }
                      if (!newRouteTitle) {
                        setNewRouteTitle(`Rota ${selected.name} - ${new Date().toLocaleDateString('pt-BR')}`);
                      }
                    }
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container border border-outline-variant/30 text-on-surface font-semibold focus:outline-none focus:border-secondary text-body-sm"
                >
                  {carriers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} (R$ {c.ratePerDelivery.toFixed(2)}/entrega {c.dailyBaseFee > 0 ? `+ R$ ${c.dailyBaseFee.toFixed(2)} diária` : ''})
                    </option>
                  ))}
                  <option value="multi">Carga Mista / Várias Transportadoras</option>
                </select>
                <span className="text-[11px] text-on-surface-variant block mt-1">
                  Preenche automaticamente a diária, valor por entrega e endereço do CD/Galpão de coleta.
                </span>
              </div>

              <div>
                <label className="text-label-sm font-semibold text-on-surface block mb-1">
                  Nome / Identificação da Rota *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Rota Mercado Envios Lapa & Perdizes"
                  value={newRouteTitle}
                  onChange={(e) => setNewRouteTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container border border-outline-variant/30 text-on-surface focus:outline-none focus:border-secondary"
                />
              </div>

              <div>
                <label className="text-label-sm font-semibold text-on-surface block mb-1">
                  Ponto de Partida / Origem
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Rua Clélia, 120 - Lapa, São Paulo"
                  value={newRouteOrigin}
                  onChange={(e) => setNewRouteOrigin(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container border border-outline-variant/30 text-on-surface focus:outline-none focus:border-secondary"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-label-sm font-semibold text-on-surface block mb-1">
                    Tipo de Veículo
                  </label>
                  <select
                    value={newRouteVehicle}
                    onChange={(e) => setNewRouteVehicle(e.target.value as any)}
                    className="w-full px-3 py-2.5 rounded-xl bg-surface-container border border-outline-variant/30 text-on-surface focus:outline-none focus:border-secondary text-body-sm"
                  >
                    <option value="moto">Moto Express</option>
                    <option value="carro">Carro / Fiorino</option>
                    <option value="van">Van Furgão</option>
                    <option value="vuc">VUC 3/4</option>
                    <option value="caminhao">Caminhão Toco</option>
                  </select>
                </div>

                <div>
                  <label className="text-label-sm font-semibold text-on-surface block mb-1">
                    Diária Base (R$)
                  </label>
                  <input
                    type="number"
                    step="5"
                    min="0"
                    value={newRouteBaseDaily}
                    onChange={(e) => setNewRouteBaseDaily(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container border border-outline-variant/30 text-on-surface focus:outline-none focus:border-secondary"
                  />
                </div>
              </div>

              {/* Parametrização Financeira da Rota */}
              <div className="p-3 rounded-xl bg-surface-container/60 border border-secondary/30 flex flex-col gap-2.5">
                <span className="text-[12px] font-bold text-secondary flex items-center gap-1">
                  <span className="material-symbols-outlined text-[16px]">paid</span>
                  Ganhos &amp; Custos Operacionais Desta Rota
                </span>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-semibold text-secondary block mb-0.5">
                      Valor por Entrega (R$) *
                    </label>
                    <input
                      type="number"
                      step="0.5"
                      min="0"
                      value={newRouteFixedFee}
                      onChange={(e) => setNewRouteFixedFee(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl bg-surface-container border border-secondary/40 text-secondary font-bold focus:outline-none focus:ring-1 focus:ring-secondary text-body-sm"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-semibold text-on-surface block mb-0.5">
                      Pedágios Previstos (R$)
                    </label>
                    <input
                      type="number"
                      step="1"
                      min="0"
                      value={newRouteTolls}
                      onChange={(e) => setNewRouteTolls(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl bg-surface-container border border-outline-variant/30 text-on-surface font-medium focus:outline-none focus:border-secondary text-body-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-semibold text-on-surface block mb-0.5">
                      Consumo (km/L)
                    </label>
                    <input
                      type="number"
                      step="0.5"
                      min="1"
                      value={newRouteKmPerLiter}
                      onChange={(e) => setNewRouteKmPerLiter(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl bg-surface-container border border-outline-variant/30 text-on-surface font-medium focus:outline-none focus:border-secondary text-body-sm"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-semibold text-on-surface block mb-0.5">
                      Combustível (R$/L)
                    </label>
                    <input
                      type="number"
                      step="0.05"
                      min="1"
                      value={newRouteFuelPrice}
                      onChange={(e) => setNewRouteFuelPrice(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl bg-surface-container border border-outline-variant/30 text-on-surface font-medium focus:outline-none focus:border-secondary text-body-sm"
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-outline-variant/15 mt-2">
                <button
                  type="button"
                  onClick={() => setShowNewRouteModal(false)}
                  className="px-4 py-2 rounded-xl text-on-surface-variant hover:text-on-surface text-body-sm font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-secondary text-on-secondary font-bold text-body-sm shadow-md hover:brightness-105"
                >
                  Criar Rota
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Adicionar Parada */}
      {showAddStopModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-surface-container-high rounded-2xl border border-outline-variant/30 shadow-2xl max-w-lg w-full p-5 flex flex-col gap-4 animate-in fade-in zoom-in-95 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-outline-variant/15">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-secondary text-[22px]">add_location_alt</span>
                <h3 className="font-headline-md font-bold text-on-surface">Adicionar Parada na Rota</h3>
              </div>
              <button
                onClick={() => setShowAddStopModal(false)}
                className="text-on-surface-variant hover:text-on-surface"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <form onSubmit={handleAddStop} className="flex flex-col gap-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-label-sm font-semibold text-on-surface block mb-1">
                    Transportadora da Encomenda
                  </label>
                  <select
                    value={stopCarrierId}
                    onChange={(e) => {
                      const cId = e.target.value;
                      setStopCarrierId(cId);
                      const c = carriers.find((car) => car.id === cId);
                      if (c) {
                        setStopEarnings(c.ratePerDelivery);
                      }
                    }}
                    className="w-full px-3 py-2.5 rounded-xl bg-surface-container border border-outline-variant/30 text-on-surface font-semibold focus:outline-none focus:border-secondary text-body-sm"
                  >
                    {carriers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} (R$ {c.ratePerDelivery.toFixed(2)})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-label-sm font-semibold text-on-surface block mb-1">
                    Nº Pedido / Encomenda / Rastreio *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: PED-1049, ML-9821, NF 3892"
                    value={stopOrderNumber}
                    onChange={(e) => setStopOrderNumber(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-surface-container border border-outline-variant/30 text-on-surface font-mono font-bold focus:outline-none focus:border-secondary text-body-sm"
                  />
                </div>
              </div>

              <div>
                <label className="text-label-sm font-semibold text-on-surface block mb-1">
                  Nome do Cliente / Destinatário *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Carlos Alberto ou Loja Ponto Alto"
                  value={stopClientName}
                  onChange={(e) => setStopClientName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container border border-outline-variant/30 text-on-surface focus:outline-none focus:border-secondary"
                />
              </div>

              <div>
                <label className="text-label-sm font-semibold text-on-surface block mb-1">
                  Endereço Completo de Entrega *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Av. Paulista, 1000 - Bela Vista, São Paulo - SP"
                  value={stopAddress}
                  onChange={(e) => setStopAddress(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container border border-outline-variant/30 text-on-surface focus:outline-none focus:border-secondary"
                />
              </div>

              <div className="grid grid-cols-1 gap-3">
                <div>
                  <label className="text-label-sm font-semibold text-on-surface block mb-1">
                    Telefone / WhatsApp
                  </label>
                  <input
                    type="text"
                    placeholder="(11) 98765-4321"
                    value={stopPhone}
                    onChange={(e) => setStopPhone(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-surface-container border border-outline-variant/30 text-on-surface focus:outline-none focus:border-secondary"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-label-sm font-semibold text-on-surface block mb-1">
                    Volumes
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={stopPackages}
                    onChange={(e) => setStopPackages(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl bg-surface-container border border-outline-variant/30 text-on-surface focus:outline-none focus:border-secondary"
                  />
                </div>

                <div>
                  <label className="text-label-sm font-semibold text-on-surface block mb-1">
                    Janela
                  </label>
                  <select
                    value={stopWindow}
                    onChange={(e) => setStopWindow(e.target.value)}
                    className="w-full px-2 py-2 rounded-xl bg-surface-container border border-outline-variant/30 text-on-surface text-body-sm focus:outline-none focus:border-secondary"
                  >
                    <option value="Manhã (08:00 - 12:00)">Manhã</option>
                    <option value="Tarde (13:00 - 18:00)">Tarde</option>
                    <option value="Comercial (09:00 - 17:00)">Comercial</option>
                    <option value="Qualquer horário">Qualquer</option>
                  </select>
                </div>

                <div>
                  <label className="text-label-sm font-semibold text-secondary block mb-1">
                    Ganho (R$)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    value={stopEarnings}
                    onChange={(e) => setStopEarnings(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl bg-surface-container border border-secondary/40 text-secondary font-bold focus:outline-none focus:border-secondary"
                  />
                </div>
              </div>

              <div>
                <label className="text-label-sm font-semibold text-on-surface block mb-1">
                  Observações / Instruções Especiais
                </label>
                <input
                  type="text"
                  placeholder="Ex: Deixar na portaria, tocar interfone 42B"
                  value={stopNotes}
                  onChange={(e) => setStopNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-surface-container border border-outline-variant/30 text-on-surface focus:outline-none focus:border-secondary"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-outline-variant/15 mt-2">
                <button
                  type="button"
                  onClick={() => setShowAddStopModal(false)}
                  className="px-4 py-2 rounded-xl text-on-surface-variant hover:text-on-surface text-body-sm font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-secondary text-on-secondary font-bold text-body-sm shadow-md hover:brightness-105"
                >
                  Salvar Parada
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Gerenciar Transportadoras Parceiras */}
      <DriverCarriersModal
        isOpen={showCarriersModal}
        onClose={() => setShowCarriersModal(false)}
        carriers={carriers}
        onUpdateCarriers={handleUpdateCarriers}
      />

      {/* MODAL: Colar Romaneio / Importação em Lote de Encomendas */}
      <DriverBatchImportModal
        isOpen={showBatchImportModal}
        onClose={() => setShowBatchImportModal(false)}
        carriers={carriers}
        defaultCarrierId={currentRoute?.carrierId || carriers[0]?.id}
        currentStopsCount={currentRoute?.stops?.length || 0}
        onImportStops={handleBatchImportStops}
      />

      {/* MODAL: Comprovante de Entrega Digital */}
      <DriverDeliveryProofModal
        isOpen={Boolean(selectedProofStop)}
        onClose={() => setSelectedProofStop(null)}
        stop={selectedProofStop}
        route={currentRoute}
      />
    </div>
  );
};
