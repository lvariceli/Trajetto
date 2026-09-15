import React, { useState } from 'react';
import { ActiveTab, RouteSummary, RouteStop } from '../types';
import { ASSETS, UNASSIGNED_DELIVERIES } from '../constants/assets';

interface RoutesCockpitScreenProps {
  onNavigate: (tab: ActiveTab) => void;
  selectedRoute: RouteSummary;
  allRoutes: RouteSummary[];
  onSelectRouteId: (id: string) => void;
}

export const RoutesCockpitScreen: React.FC<RoutesCockpitScreenProps> = ({
  onNavigate,
  selectedRoute,
  allRoutes,
  onSelectRouteId,
}) => {
  const [trafficActive, setTrafficActive] = useState(true);
  const [showVehicleSelect, setShowVehicleSelect] = useState(false);
  const [showUnassignedDetails, setShowUnassignedDetails] = useState(true);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isReoptimizing, setIsReoptimizing] = useState(false);
  const [stops, setStops] = useState<RouteStop[]>(selectedRoute.stops);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 2500);
  };

  const handleReoptimize = () => {
    setIsReoptimizing(true);
    showToast('Recalculando melhor trajeto e janelas de entrega...');
    setTimeout(() => {
      setIsReoptimizing(false);
      showToast('Rota 01 reotimizada: -4.2 km economizados!');
    }, 1300);
  };

  const handleMoveStop = (index: number, direction: 'up' | 'down') => {
    if (index === 0) return; // Don't move depot
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 1 || targetIndex >= stops.length) return;

    const updated = [...stops];
    const temp = updated[index];
    updated[index] = updated[targetIndex];
    updated[targetIndex] = temp;
    setStops(updated);
    showToast(`Sequência manual de paradas reordenada: ${temp.name}`);
  };

  return (
    <div className="flex flex-col w-full relative max-w-5xl mx-auto pb-32">
      {/* Map Interactive Section */}
      <div className="relative w-full h-[480px] bg-surface-container-lowest overflow-hidden border-b border-outline-variant/20">
        {/* Map Canvas with direct URL from HTML */}
        <div
          className="absolute inset-0 w-full h-full bg-cover bg-center opacity-45 scale-105 transition-transform duration-700"
          style={{ backgroundImage: `url('${ASSETS.mapCockpit}')` }}
        ></div>
        <div className="absolute inset-0 bg-gradient-to-t from-surface via-transparent to-surface-container-lowest/80 pointer-events-none"></div>

        {/* Vector Map Grid & Roads Overlay */}
        <svg
          className="absolute inset-0 w-full h-full pointer-events-none stroke-outline-variant/30"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <linearGradient id="neonRoute" x1="0%" x2="100%" y1="0%" y2="100%">
              <stop offset="0%" stopColor="#2563eb" />
              <stop offset="50%" stopColor="#b4c5ff" />
              <stop offset="100%" stopColor="#4edea3" />
            </linearGradient>
            <filter id="routeGlow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="3.5" result="glow" />
              <feMerge>
                <feMergeNode in="glow" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Road Grid Decor */}
          <path d="M -20 120 C 80 140, 160 80, 240 100 S 360 210, 480 190" fill="none" strokeWidth="2" className="opacity-20" />
          <path d="M 40 -10 C 90 80, 120 220, 150 360" fill="none" strokeWidth="2" className="opacity-20" />
          <path d="M 280 0 C 270 120, 290 280, 320 420" fill="none" strokeWidth="2" className="opacity-20" />

          {/* Active Animated GPS Neon Polyline */}
          <path
            d="M 64 88 C 110 95, 145 145, 128 190 S 210 260, 248 222 S 230 330, 295 315"
            fill="none"
            filter="url(#routeGlow)"
            stroke="url(#neonRoute)"
            strokeDasharray="10 4"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="4.5"
          />

          {/* Arrow markers along track */}
          <circle cx="98" cy="142" r="3.5" className="fill-primary animate-ping" />
          <circle cx="188" cy="235" r="3.5" className="fill-secondary animate-pulse" />
        </svg>

        {/* Map Waypoint Pins */}
        {/* Pin 0: CD Origem */}
        <div
          onClick={() => showToast('Depósito Central: CD São Paulo Sul')}
          className="absolute left-[54px] top-[74px] -translate-x-1/2 -translate-y-1/2 flex flex-col items-center group cursor-pointer transition-transform duration-200 active:scale-95 z-10"
        >
          <div className="w-10 h-10 rounded-full bg-surface-container-highest shadow-[0_0_20px_rgba(37,99,235,0.4)] flex items-center justify-center text-primary-fixed border border-primary/40">
            <span className="material-symbols-outlined text-[20px]">warehouse</span>
          </div>
          <span className="mt-1 px-2 py-0.5 rounded-full bg-surface-container-highest/90 text-primary-fixed font-label-sm text-label-sm shadow-md backdrop-blur-sm">
            CD SP Sul
          </span>
        </div>

        {/* Pin 1: Mercado Bom Preço */}
        <div
          onClick={() => showToast('Parada #01: Mercado Bom Preço (ETA 08:35)')}
          className="absolute left-[138px] top-[195px] -translate-x-1/2 -translate-y-1/2 flex flex-col items-center cursor-pointer transition-transform duration-200 active:scale-95 z-10"
        >
          <div className="relative w-8 h-8 rounded-full bg-primary-container text-on-primary-container font-headline-md text-headline-md flex items-center justify-center shadow-[0_4px_16px_rgba(37,99,235,0.6)]">
            <span>1</span>
            <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-tertiary"></span>
          </div>
          <span className="mt-1 px-1.5 py-0.5 rounded-full bg-surface-container/90 text-on-surface font-label-sm text-label-sm shadow backdrop-blur-sm truncate max-w-[85px]">
            M. Bom Preço
          </span>
        </div>

        {/* Pin 2: Farmácia Central */}
        <div
          onClick={() => showToast('Parada #02: Farmácia Central (ETA 09:10)')}
          className="absolute left-[248px] top-[228px] -translate-x-1/2 -translate-y-1/2 flex flex-col items-center cursor-pointer transition-transform duration-200 active:scale-95 z-10"
        >
          <div className="w-8 h-8 rounded-full bg-secondary text-on-secondary font-headline-md text-headline-md flex items-center justify-center shadow-[0_4px_16px_rgba(78,222,163,0.5)]">
            <span>2</span>
          </div>
          <span className="mt-1 px-1.5 py-0.5 rounded-full bg-surface-container/90 text-on-surface font-label-sm text-label-sm shadow backdrop-blur-sm truncate max-w-[85px]">
            Farm. Central
          </span>
        </div>

        {/* Pin 3: Padaria Real */}
        <div
          onClick={() => showToast('Parada #03: Padaria Real (ETA 09:42)')}
          className="absolute left-[300px] top-[320px] -translate-x-1/2 -translate-y-1/2 flex flex-col items-center cursor-pointer transition-transform duration-200 active:scale-95 z-10"
        >
          <div className="w-8 h-8 rounded-full bg-primary-container text-on-primary-container font-headline-md text-headline-md flex items-center justify-center shadow-[0_4px_16px_rgba(37,99,235,0.6)]">
            <span>3</span>
          </div>
          <span className="mt-1 px-1.5 py-0.5 rounded-full bg-surface-container/90 text-on-surface font-label-sm text-label-sm shadow backdrop-blur-sm truncate max-w-[85px]">
            Padaria Real
          </span>
        </div>

        {/* Floating Map Controls HUD */}
        <div className="absolute top-4 right-4 flex flex-col gap-2 z-20">
          {/* Vehicle selector */}
          <div className="relative">
            <button
              onClick={() => setShowVehicleSelect(!showVehicleSelect)}
              aria-label="Filtro de Veículo"
              className="h-11 px-3.5 rounded-full bg-surface-container/90 backdrop-blur-md text-primary-fixed shadow-[0_4px_16px_rgba(0,0,0,0.5)] flex items-center gap-2 active:scale-95 transition-all border border-outline-variant/30"
            >
              <span className="material-symbols-outlined text-[18px]">local_shipping</span>
              <span className="font-label-sm text-label-sm">{selectedRoute.vehicleName}</span>
              <span className="material-symbols-outlined text-[16px] text-outline">unfold_more</span>
            </button>

            {showVehicleSelect && (
              <div className="absolute right-0 top-full mt-1.5 w-48 bg-surface-container-high rounded-xl shadow-2xl p-1.5 border border-outline-variant/30 z-30">
                {allRoutes.map((r) => (
                  <button
                    key={r.id}
                    onClick={() => {
                      onSelectRouteId(r.id);
                      setShowVehicleSelect(false);
                      showToast(`Visualizando Rota ${r.routeNumber} (${r.vehicleName})`);
                    }}
                    className={`w-full text-left px-3 py-2 rounded-lg text-body-sm flex items-center justify-between ${
                      r.id === selectedRoute.id ? 'bg-primary-container text-on-primary-container font-bold' : 'text-on-surface hover:bg-surface-container-highest'
                    }`}
                  >
                    <span>{r.vehicleName} ({r.vehicleModel})</span>
                    {r.id === selectedRoute.id && <span className="material-symbols-outlined text-[16px]">check</span>}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-col rounded-full bg-surface-container/90 backdrop-blur-md shadow-[0_4px_16px_rgba(0,0,0,0.5)] overflow-hidden border border-outline-variant/30">
            <button
              onClick={() => {
                setTrafficActive(!trafficActive);
                showToast(trafficActive ? 'Camada de trânsito desativada' : 'Camada de trânsito em tempo real ativada');
              }}
              aria-label="Alternar Camada de Tráfego"
              className={`w-11 h-11 flex items-center justify-center transition-colors active:scale-90 ${
                trafficActive ? 'text-secondary' : 'text-outline'
              }`}
            >
              <span className="material-symbols-outlined text-[20px]">traffic</span>
            </button>

            <div className="h-px w-6 mx-auto bg-surface-container-highest"></div>

            <button
              onClick={() => showToast('Centralizando no próximo ponto de parada (Stop #01)...')}
              aria-label="Centralizar Mapa"
              className="w-11 h-11 flex items-center justify-center text-on-surface-variant hover:text-on-surface transition-colors active:scale-90"
            >
              <span className="material-symbols-outlined text-[20px]">my_location</span>
            </button>
          </div>
        </div>

        {/* Map Status Badge (Traffic Live Indicator) */}
        <div className="absolute top-4 left-4 z-20">
          <div className="px-3 py-1.5 rounded-full bg-surface-container-low/90 backdrop-blur-md flex items-center gap-2 shadow-lg border border-outline-variant/20">
            <span className="w-2 h-2 rounded-full bg-secondary animate-pulse"></span>
            <span className="font-label-sm text-label-sm text-secondary">
              Tráfego Moderado (Via Dutra fluindo)
            </span>
          </div>
        </div>
      </div>

      {/* Bottom Sheet / Operational Dispatch Cockpit */}
      <div className="relative w-full -mt-6 z-30 rounded-t-3xl bg-surface-container shadow-[0_-12px_36px_rgba(0,0,0,0.65)] px-gutter-mobile pt-3 pb-12 flex flex-col gap-4 border-t border-outline-variant/30">
        {/* Draggable Pill Handle */}
        <div className="w-12 h-1.5 rounded-full bg-outline-variant/60 mx-auto cursor-grab active:cursor-grabbing"></div>

        {/* Route Active Header */}
        <div className="flex items-start justify-between gap-2 pt-1">
          <div className="flex flex-col min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-headline-lg text-headline-lg text-on-surface truncate">
                Rota {selectedRoute.routeNumber} — {selectedRoute.vehicleName}
              </span>
              <span className="px-2 py-0.5 rounded-full bg-secondary/15 text-secondary font-label-sm text-label-sm shrink-0 font-semibold">
                Em Rota
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-on-surface-variant mt-0.5">
              <span className="material-symbols-outlined text-[16px] text-primary">badge</span>
              <span className="font-body-md text-body-md truncate">
                Motorista: <strong className="text-on-surface font-label-lg text-label-lg">{selectedRoute.driverName}</strong>
              </span>
              <span className="text-outline text-body-sm">•</span>
              <span className="font-label-sm text-label-sm text-outline">Placa {selectedRoute.plate}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <a
              href={`tel:${selectedRoute.driverPhone.replace(/\D/g, '')}`}
              aria-label="Ligar para motorista"
              className="w-10 h-10 rounded-full bg-surface-container-high flex items-center justify-center text-primary-fixed shrink-0 hover:bg-surface-container-highest transition-colors active:scale-90 border border-outline-variant/20"
              title="Ligar para o motorista"
            >
              <span className="material-symbols-outlined text-[20px]">phone_in_talk</span>
            </a>

            <button
              onClick={() => onNavigate('navegacao-ativa')}
              className="px-3 py-2 rounded-full bg-primary-container text-on-primary-container font-label-sm text-label-sm flex items-center gap-1 active:scale-95 shadow-md"
              title="Abrir navegação ativa do motorista"
            >
              <span className="material-symbols-outlined text-[16px]">navigation</span>
              <span>Motorista</span>
            </button>
          </div>
        </div>

        {/* Route Primary Telemetry Metrics Pill Grid */}
        <div className="grid grid-cols-3 gap-2">
          {/* Deliveries Metric */}
          <div className="p-3 rounded-2xl bg-surface-container-low flex flex-col gap-0.5 border border-outline-variant/10">
            <div className="flex items-center gap-1 text-outline">
              <span className="material-symbols-outlined text-[16px]">inventory_2</span>
              <span className="font-label-sm text-label-sm uppercase">Entregas</span>
            </div>
            <div className="flex items-baseline gap-1">
              <span className="font-telemetry-num text-telemetry-num text-on-surface">{selectedRoute.totalStops}</span>
              <span className="font-label-sm text-label-sm text-secondary font-bold">
                {selectedRoute.completedStops} concluídas
              </span>
            </div>
          </div>

          {/* Distance & ETA Metric */}
          <div className="p-3 rounded-2xl bg-surface-container-low flex flex-col gap-0.5 border border-outline-variant/10">
            <div className="flex items-center gap-1 text-outline">
              <span className="material-symbols-outlined text-[16px]">schedule</span>
              <span className="font-label-sm text-label-sm uppercase">Distância/ETA</span>
            </div>
            <div className="flex items-baseline gap-1">
              <span className="font-telemetry-num text-telemetry-num text-on-surface">
                {selectedRoute.totalDistanceKm}
              </span>
              <span className="font-label-sm text-label-sm text-on-surface-variant">km</span>
            </div>
            <span className="font-label-sm text-label-sm text-outline truncate">
              {selectedRoute.estimatedDuration} est.
            </span>
          </div>

          {/* Payload & Cost Metric */}
          <div className="p-3 rounded-2xl bg-surface-container-low flex flex-col gap-0.5 border border-outline-variant/10">
            <div className="flex items-center gap-1 text-outline">
              <span className="material-symbols-outlined text-[16px]">payments</span>
              <span className="font-label-sm text-label-sm uppercase">Custo Est.</span>
            </div>
            <div className="flex items-baseline">
              <span className="font-telemetry-num text-telemetry-num text-tertiary">
                R${selectedRoute.estimatedCostBrl}
              </span>
            </div>
            <span className="font-label-sm text-label-sm text-outline">
              {selectedRoute.occupancyPercent}% ocupação
            </span>
          </div>
        </div>

        {/* Payload Capacity Progress Bar */}
        <div className="flex flex-col gap-1.5 p-3 rounded-2xl bg-surface-container-low border border-outline-variant/10">
          <div className="flex items-center justify-between text-label-sm font-label-sm">
            <span className="text-on-surface-variant flex items-center gap-1.5">
              <span className="material-symbols-outlined text-[15px] text-primary">scale</span>
              Carga Embarcada: {selectedRoute.loadedWeightKg.toLocaleString('pt-BR')} kg / {selectedRoute.capacityWeightKg.toLocaleString('pt-BR')} kg
            </span>
            <span className="text-secondary font-headline-md text-headline-md font-bold">
              {selectedRoute.occupancyPercent}%
            </span>
          </div>
          <div className="w-full h-2 rounded-full bg-surface-container-highest overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-primary-container via-primary to-secondary"
              style={{ width: `${selectedRoute.occupancyPercent}%` }}
            ></div>
          </div>
        </div>

        {/* Action Buttons Bar */}
        <div className="grid grid-cols-3 gap-2">
          {/* Reoptimize */}
          <button
            onClick={handleReoptimize}
            disabled={isReoptimizing}
            className="h-14 px-2 rounded-2xl bg-primary-container text-on-primary-container flex flex-col items-center justify-center gap-0.5 active:scale-95 transition-all shadow-[0_4px_16px_rgba(37,99,235,0.35)]"
            id="btn-reoptimize"
          >
            <span className={`material-symbols-outlined text-[20px] ${isReoptimizing ? 'animate-spin' : ''}`}>
              auto_mode
            </span>
            <span className="font-label-sm text-label-sm font-bold text-center leading-none">Reotimizar</span>
          </button>

          {/* Export */}
          <button
            onClick={() => showToast('Exportando Manifesto (PDF / Excel) da Van 01...')}
            className="h-14 px-2 rounded-2xl bg-surface-container-high text-on-surface flex flex-col items-center justify-center gap-0.5 active:scale-95 transition-all hover:bg-surface-container-highest border border-outline-variant/15"
            id="btn-export"
          >
            <span className="material-symbols-outlined text-[20px] text-on-surface-variant">file_download</span>
            <span className="font-label-sm text-label-sm font-bold text-center leading-none">Exportar</span>
          </button>

          {/* Share */}
          <button
            onClick={() => showToast(`Rota despachada diretamente para o app do ${selectedRoute.driverName}.`)}
            className="h-14 px-2 rounded-2xl bg-surface-container-high text-on-surface flex flex-col items-center justify-center gap-0.5 active:scale-95 transition-all hover:bg-surface-container-highest border border-outline-variant/15"
            id="btn-share"
          >
            <span className="material-symbols-outlined text-[20px] text-secondary">send_to_mobile</span>
            <span className="font-label-sm text-label-sm font-bold text-center leading-none">Compartilhar</span>
          </button>
        </div>

        {/* Collapsible Alert: Unassigned Deliveries Notification */}
        <div className="p-3.5 rounded-2xl bg-error-container/40 flex flex-col gap-2 transition-all border border-error/30" id="alert-unassigned">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-error">
              <span className="material-symbols-outlined text-[20px]">warning</span>
              <span className="font-headline-md text-headline-md text-error font-bold">2 Entregas Não Alocadas</span>
            </div>
            <button
              onClick={() => setShowUnassignedDetails(!showUnassignedDetails)}
              aria-label="Expandir detalhes"
              className="text-on-surface-variant hover:text-on-surface p-1"
            >
              <span className="material-symbols-outlined text-[20px]">
                {showUnassignedDetails ? 'expand_more' : 'expand_less'}
              </span>
            </button>
          </div>

          {showUnassignedDetails && (
            <>
              <p className="font-body-md text-body-md text-on-error-container">
                Pedidos #10041 e #10048 excedem janela horária ou capacidade da frota atual.
              </p>
              <div className="flex flex-col gap-1.5 pt-1 text-body-sm text-on-error-container/90">
                {UNASSIGNED_DELIVERIES.map((u) => (
                  <div key={u.orderNumber} className="p-2 rounded-xl bg-surface-container-lowest/50 flex justify-between items-center">
                    <div>
                      <span className="font-bold font-mono">{u.orderNumber}</span> - {u.client} ({u.weightKg} kg)
                      <div className="text-error text-label-sm">{u.reason}</div>
                    </div>
                  </div>
                ))}
              </div>
              <div className="flex items-center justify-end gap-3 pt-1">
                <button
                  onClick={() => {
                    showToast('Reprocessando com parâmetros relaxados...');
                    onNavigate('otimizar-vrp');
                  }}
                  className="font-label-sm text-label-sm text-error uppercase font-bold hover:underline"
                >
                  Reprocessar VRP
                </button>
                <button
                  onClick={() => showToast('Abrindo fila de redistribuição da frota...')}
                  className="px-3 py-1.5 rounded-full bg-error text-on-error font-label-sm text-label-sm font-bold active:scale-95 transition-transform"
                >
                  Ver Detalhes
                </button>
              </div>
            </>
          )}
        </div>

        {/* Sequenced Manifest Header */}
        <div className="flex items-center justify-between mt-2">
          <div className="flex items-center gap-2">
            <span className="font-headline-md text-headline-md text-on-surface font-bold">Sequência de Paradas</span>
            <span className="px-2 py-0.5 rounded-full bg-surface-container-highest text-on-surface-variant font-label-sm text-label-sm">
              Reordenação Ativa
            </span>
          </div>
          <span className="font-label-sm text-label-sm text-outline">{stops.length} paradas</span>
        </div>

        {/* Sequenced Stops List */}
        <div className="flex flex-col gap-2.5">
          {stops.map((stop, idx) => {
            const isOrigin = stop.isHub;
            return (
              <div
                key={stop.id}
                className={`p-3.5 rounded-2xl flex items-start gap-2.5 transition-all shadow-sm group border ${
                  isOrigin
                    ? 'bg-surface-container-low border-outline-variant/15'
                    : 'bg-surface-container-high hover:bg-surface-container-highest border-outline-variant/20'
                }`}
              >
                {/* Reordering Controls */}
                {!isOrigin && (
                  <div className="flex flex-col items-center justify-center gap-1 text-outline shrink-0 pt-1">
                    <button
                      onClick={() => handleMoveStop(idx, 'up')}
                      disabled={idx <= 1}
                      className="hover:text-primary disabled:opacity-20 active:scale-90"
                      title="Mover para cima"
                    >
                      <span className="material-symbols-outlined text-[16px]">arrow_upward</span>
                    </button>
                    <button
                      onClick={() => handleMoveStop(idx, 'down')}
                      disabled={idx === stops.length - 1}
                      className="hover:text-primary disabled:opacity-20 active:scale-90"
                      title="Mover para baixo"
                    >
                      <span className="material-symbols-outlined text-[16px]">arrow_downward</span>
                    </button>
                  </div>
                )}

                {/* Sequence Badge */}
                <div
                  className={`w-8 h-8 rounded-full font-headline-md text-headline-md flex items-center justify-center shrink-0 ${
                    isOrigin
                      ? 'bg-surface-container-highest text-primary-fixed'
                      : stop.status === 'prioritario'
                      ? 'bg-primary-container text-on-primary-container'
                      : 'bg-surface-container-highest text-primary-fixed'
                  }`}
                >
                  {isOrigin ? (
                    <span className="material-symbols-outlined text-[18px]">warehouse</span>
                  ) : (
                    String(stop.seq).padStart(2, '0')
                  )}
                </div>

                {/* Stop Details */}
                <div className="flex flex-col flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-headline-md text-headline-md text-on-surface truncate">
                      {stop.name}
                    </span>
                    {stop.status === 'prioritario' && (
                      <span className="px-2 py-0.5 rounded-full bg-tertiary/20 text-tertiary font-label-sm text-label-sm shrink-0 font-bold">
                        Prioritário
                      </span>
                    )}
                    {stop.status === 'no_horario' && (
                      <span className="px-2 py-0.5 rounded-full bg-secondary/15 text-secondary font-label-sm text-label-sm shrink-0 font-bold">
                        No Horário
                      </span>
                    )}
                    {stop.status === 'pendente' && (
                      <span className="px-2 py-0.5 rounded-full bg-surface-container-highest text-on-surface-variant font-label-sm text-label-sm shrink-0">
                        Pendente
                      </span>
                    )}
                    {isOrigin && (
                      <span className="font-label-sm text-label-sm text-secondary bg-secondary/10 px-2 py-0.5 rounded-full font-bold">
                        {stop.window}
                      </span>
                    )}
                  </div>

                  <span className="font-body-sm text-body-sm text-on-surface-variant truncate">
                    {stop.address}
                  </span>

                  {!isOrigin && (
                    <div className="flex items-center flex-wrap gap-2 mt-2 pt-2 bg-surface-container/50 px-2 py-1.5 rounded-xl border border-outline-variant/10">
                      <span className="flex items-center gap-1 font-label-sm text-label-sm text-primary font-bold">
                        <span className="material-symbols-outlined text-[14px]">alarm</span>
                        ETA {stop.eta}
                      </span>
                      <span className="text-outline text-label-sm">•</span>
                      <span className="font-label-sm text-label-sm text-on-surface-variant">
                        Pedido {stop.orderNumber}
                      </span>
                      <span className="text-outline text-label-sm">•</span>
                      <span className="font-label-sm text-label-sm text-on-surface-variant">
                        {stop.weightKg} kg
                      </span>
                      <span className="text-outline text-label-sm">•</span>
                      <span className="font-label-sm text-label-sm text-outline">
                        Janela: {stop.window}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Floating Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-24 left-4 right-4 z-50 flex items-center justify-between p-3.5 rounded-2xl bg-primary text-on-primary shadow-2xl animate-in fade-in slide-in-from-bottom-3 max-w-md mx-auto">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[20px]">check_circle</span>
            <span className="font-label-md text-label-md">{toastMessage}</span>
          </div>
        </div>
      )}
    </div>
  );
};
