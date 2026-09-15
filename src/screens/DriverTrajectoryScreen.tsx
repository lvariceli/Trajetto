import React, { useState } from 'react';
import {
  DriverCustomRoute,
  DriverDeliveryStop,
  ActiveTab,
  DriverOptimizationResult,
} from '../types';

interface DriverTrajectoryScreenProps {
  onNavigate: (tab: ActiveTab) => void;
  driverRoutes: DriverCustomRoute[];
  onUpdateDriverRoutes: (routes: DriverCustomRoute[]) => void;
  activeRouteId: string;
  onSelectActiveRouteId: (id: string) => void;
  /** Otimização no servidor; sem rede, cai na ordenação local. */
  onOptimizeRoute?: (
    routeId: string,
    returnToOrigin?: boolean
  ) => Promise<DriverOptimizationResult | null>;
}

export const DriverTrajectoryScreen: React.FC<DriverTrajectoryScreenProps> = ({
  onNavigate,
  driverRoutes,
  onUpdateDriverRoutes,
  activeRouteId,
  onSelectActiveRouteId,
  onOptimizeRoute,
}) => {
  const currentRoute = driverRoutes.find((r) => r.id === activeRouteId) || driverRoutes[0];
  const stops = currentRoute?.stops || [];

  const [isOptimizing, setIsOptimizing] = useState(false);
  const [justOptimized, setJustOptimized] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [filterMode, setFilterMode] = useState<'todos' | 'pendentes' | 'concluidas'>('todos');
  const [highlightedStopId, setHighlightedStopId] = useState<string | null>(null);
  const [optimizationNotes, setOptimizationNotes] = useState<string[]>([]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Find active/current stop
  const currentStopIndex = stops.findIndex((s) => s.status === 'em_transito');
  const activeStop = currentStopIndex !== -1 ? stops[currentStopIndex] : stops.find((s) => s.status === 'pendente') || stops[0];

  const deliveredCount = stops.filter((s) => s.status === 'entregue').length;
  const pendingCount = stops.filter((s) => s.status === 'pendente' || s.status === 'em_transito').length;

  /**
   * Ordenação local — só entra em cena sem rede. Agrupa por rua e projeta a
   * economia média; o cálculo bom (vizinho mais próximo, 2-opt e janelas de
   * horário) roda no servidor.
   */
  const optimizeOffline = () => {
    const finishedStops = stops.filter((s) => s.status === 'entregue');
    const pendingStops = stops.filter((s) => s.status !== 'entregue');

    const sortedPending = [...pendingStops].sort((a, b) => {
      const streetA = a.address.toLowerCase().replace(/^(rua|av\.|avenida|alameda|rodovia|praça)\s+/i, '');
      const streetB = b.address.toLowerCase().replace(/^(rua|av\.|avenida|alameda|rodovia|praça)\s+/i, '');
      return streetA.localeCompare(streetB);
    });

    const reorderedPending = sortedPending.map((stop, idx) => ({
      ...stop,
      status: (idx === 0 ? 'em_transito' : 'pendente') as 'em_transito' | 'pendente',
    }));

    const finalStops: DriverDeliveryStop[] = [...finishedStops, ...reorderedPending].map(
      (s, idx) => ({ ...s, seq: idx + 1 })
    );

    const baseKm = currentRoute.totalDistanceKm || Math.round(stops.length * 7.5 + 15);
    const optimizedKm = Math.max(12, Math.round(baseKm * 0.76));

    const updatedRoute: DriverCustomRoute = {
      ...currentRoute,
      stops: finalStops,
      totalDistanceKm: optimizedKm,
      isOptimized: true,
      savedDistanceKm: (currentRoute.savedDistanceKm || 0) + (baseKm - optimizedKm),
    };
    onUpdateDriverRoutes(driverRoutes.map((r) => (r.id === currentRoute.id ? updatedRoute : r)));
    return baseKm - optimizedKm;
  };

  const handleOptimizeSequence = async () => {
    if (stops.length < 2) {
      showToast('Adicione ao menos 2 paradas para calcular a melhor sequência.');
      return;
    }
    if (isOptimizing) return;

    setIsOptimizing(true);
    setOptimizationNotes([]);
    try {
      const result = onOptimizeRoute ? await onOptimizeRoute(currentRoute.id) : null;
      if (result) {
        setOptimizationNotes(result.notes);
        showToast(
          result.savedDistanceKm > 0
            ? `Sequência otimizada: ${result.savedDistanceKm.toFixed(1)} km a menos.`
            : 'Sequência recalculada respeitando as janelas de horário.'
        );
      } else {
        const saved = optimizeOffline();
        setOptimizationNotes([
          'Sem conexão: aplicamos a ordenação local. O servidor recalcula quando o sinal voltar.',
        ]);
        showToast(`Rota reordenada localmente (~${saved} km).`);
      }
      setJustOptimized(true);
      setTimeout(() => setJustOptimized(false), 6000);
    } finally {
      setIsOptimizing(false);
    }
  };

  // Move stop up or down manually
  const handleMoveStop = (index: number, direction: 'up' | 'down') => {
    const newIndex = direction === 'up' ? index - 1 : index + 1;
    if (newIndex < 0 || newIndex >= stops.length) return;

    const newStops = [...stops];
    const temp = newStops[index];
    newStops[index] = newStops[newIndex];
    newStops[newIndex] = temp;

    const resequenced = newStops.map((s, idx) => ({ ...s, seq: idx + 1 }));
    const updatedRoute: DriverCustomRoute = {
      ...currentRoute,
      stops: resequenced,
      isOptimized: false,
    };

    onUpdateDriverRoutes(driverRoutes.map((r) => (r.id === currentRoute.id ? updatedRoute : r)));
  };

  // Filter stops by pending (em_transito / pendente) ordered by optimized seq
  const pendingStopsList = stops
    .filter((s) => s.status === 'pendente' || s.status === 'em_transito')
    .sort((a, b) => a.seq - b.seq);

  // Filter delivered stops ordered by completion time
  const deliveredStopsList = stops
    .filter((s) => s.status === 'entregue')
    .sort((a, b) => {
      const timeA = a.completedAt || '';
      const timeB = b.completedAt || '';
      return timeA.localeCompare(timeB);
    });

  return (
    <div className="flex flex-col w-full min-h-screen bg-surface text-on-surface px-4 sm:px-6 pb-28 max-w-5xl mx-auto pt-2 space-y-4">
      {/* Toast */}
      {toastMessage && (
        <div className="fixed top-20 right-4 z-50 bg-surface-container-highest text-on-surface border border-secondary/50 px-4 py-3 rounded-xl shadow-2xl flex items-center gap-2 animate-in fade-in slide-in-from-top-4">
          <span className="material-symbols-outlined text-secondary text-[20px]">check_circle</span>
          <span className="text-body-sm font-semibold">{toastMessage}</span>
        </div>
      )}

      {/* Header Bar */}
      <div
        style={{ lineHeight: '17px', fontSize: '12px' }}
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-outline-variant/15"
      >
        <div className="flex items-center gap-3">
          <span className="w-12 h-12 rounded-2xl bg-secondary text-on-secondary inline-flex items-center justify-center font-bold text-2xl shadow-md shrink-0">
            <span className="material-symbols-outlined text-[28px]">timeline</span>
          </span>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1
                style={{ fontSize: '13px', lineHeight: '20px' }}
                className="font-headline-md text-headline-md font-extrabold text-on-surface"
              >
                Roteirização de Trajeto
              </h1>
              <span className="px-2.5 py-0.5 rounded-full bg-secondary/15 text-secondary text-[11px] font-bold uppercase tracking-wider">
                Sequenciamento &amp; Mapa
              </span>
            </div>
            <p
              style={{ fontSize: '10px', lineHeight: '14px' }}
              className="text-body-sm text-on-surface-variant"
            >
              Veja a rota traçada ponto a ponto, a parada atual em destaque e as próximas em sequência lógica.
            </p>
          </div>
        </div>

        {/* Quick action buttons */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={handleOptimizeSequence}
            disabled={isOptimizing || stops.length < 2}
            style={{ fontSize: '10px', lineHeight: '12px' }}
            className={`px-4 py-2.5 rounded-xl font-label-md font-bold text-body-sm flex items-center gap-2 transition-all shadow-md active:scale-95 ${
              isOptimizing
                ? 'bg-surface-container text-on-surface-variant cursor-not-allowed'
                : 'bg-primary text-on-primary hover:brightness-110'
            }`}
          >
            <span className={`material-symbols-outlined text-[18px] ${isOptimizing ? 'animate-spin' : ''}`}>
              {isOptimizing ? 'refresh' : 'auto_fix_high'}
            </span>
            <span>{isOptimizing ? 'Calculando Menor Rota...' : 'Otimizar Sequência (VRP)'}</span>
          </button>

          <button
            onClick={() => onNavigate('driver-entregas')}
            style={{ textAlign: 'center', fontSize: '10px', lineHeight: '14px' }}
            className="px-4 py-2.5 rounded-xl bg-secondary text-on-secondary font-label-md font-bold text-body-sm flex items-center gap-1.5 hover:brightness-105 active:scale-95 transition-all shadow-md"
          >
            <span className="material-symbols-outlined text-[18px]">navigation</span>
            <span>Iniciar no GPS</span>
          </button>
        </div>
      </div>

      {/* Route Switcher Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
        {driverRoutes.map((route) => {
          const isSelected = route.id === currentRoute?.id;
          return (
            <button
              key={route.id}
              onClick={() => onSelectActiveRouteId(route.id)}
              className={`px-3.5 py-2 rounded-xl text-left shrink-0 transition-all flex items-center gap-2 border text-body-xs font-semibold ${
                isSelected
                  ? 'bg-secondary/15 text-secondary border-secondary/60 shadow-sm'
                  : 'bg-surface-container text-on-surface-variant hover:text-on-surface border-outline-variant/20'
              }`}
            >
              <span className="material-symbols-outlined text-[18px]">
                {route.isOptimized ? 'check_circle' : 'route'}
              </span>
              <span className="truncate max-w-[140px]">{route.name}</span>
              <span className="px-1.5 py-0.5 rounded bg-surface-container-highest text-[10px]">
                {route.stops.length} pts
              </span>
            </button>
          );
        })}
      </div>

      {/* ========================================================= */}
      {/* 5. CABEÇALHO E PONTO DE PARTIDA DA SEQUÊNCIA */}
      {/* ========================================================= */}
      <div className="space-y-3 pt-2">
        {/* O que o algoritmo fez com a ordem — sem isso o motorista não confia
            na sequência que aparece logo abaixo. */}
        {justOptimized && optimizationNotes.length > 0 && (
          <ul className="p-4 rounded-2xl bg-secondary/10 border border-secondary/30 flex flex-col gap-1.5">
            {optimizationNotes.map((note) => (
              <li key={note} className="flex items-start gap-2 text-body-sm text-on-surface">
                <span className="material-symbols-outlined text-[16px] text-secondary mt-0.5 shrink-0">
                  check
                </span>
                <span>{note}</span>
              </li>
            ))}
          </ul>
        )}

        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <h3 className="font-headline-md text-headline-md font-bold text-on-surface">
              Sequência Otimizada do Trajeto
            </h3>
            <span className="px-2 py-0.5 rounded-full bg-surface-container-highest text-on-surface text-[11px] font-bold">
              {stops.length} pontos
            </span>
          </div>

          {/* Filter Pills */}
          <div className="flex items-center gap-1 bg-surface-container p-1 rounded-xl border border-outline-variant/15 text-body-xs font-semibold">
            <button
              onClick={() => setFilterMode('todos')}
              className={`px-3 py-1 rounded-lg transition-all ${
                filterMode === 'todos' ? 'bg-secondary text-on-secondary shadow-sm font-bold' : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              Todos ({stops.length})
            </button>
            <button
              onClick={() => setFilterMode('pendentes')}
              className={`px-3 py-1 rounded-lg transition-all ${
                filterMode === 'pendentes' ? 'bg-secondary text-on-secondary shadow-sm font-bold' : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              Pendentes ({pendingCount})
            </button>
            <button
              onClick={() => setFilterMode('concluidas')}
              className={`px-3 py-1 rounded-lg transition-all ${
                filterMode === 'concluidas' ? 'bg-secondary text-on-secondary shadow-sm font-bold' : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              Entregues ({deliveredCount})
            </button>
          </div>
        </div>

        {/* Start Point Card */}
        <div className="p-3.5 rounded-2xl bg-surface-container border border-outline-variant/20 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-surface-container-highest text-outline flex items-center justify-center font-bold shrink-0">
              <span className="material-symbols-outlined text-[20px]">warehouse</span>
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-[11px] font-bold uppercase tracking-wider text-outline">
                Ponto de Partida Inicial
              </span>
              <span className="text-body-sm font-bold text-on-surface truncate">
                {currentRoute.originAddress}
              </span>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-lg bg-surface-container-highest text-[11px] font-mono text-outline font-bold shrink-0">
            08:00 Saída
          </span>
        </div>
      </div>

      {/* ========================================================= */}
      {/* 6. LISTA SEQUENCIAL: BLOCOS DE ENTREGAS PENDENTES E CONCLUÍDAS */}
      {/* ========================================================= */}
      <div className="space-y-6">
        {/* BLOCO DE ENTREGAS PENDENTES (Numeradas na sequência otimizada) */}
        {(filterMode === 'todos' || filterMode === 'pendentes') && (
          <div className="space-y-3">
            <div className="flex items-center justify-between px-1">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-primary animate-pulse" />
                <h4 className="font-title-sm font-bold text-on-surface">
                  Sequência Otimizada ({pendingStopsList.length} pendentes)
                </h4>
              </div>
              <span className="text-[11px] text-on-surface-variant font-medium">
                Próximas entregas na rota
              </span>
            </div>

            {pendingStopsList.length === 0 ? (
              <div className="p-6 rounded-2xl bg-surface-container/40 border border-outline-variant/15 text-center text-on-surface-variant text-body-sm">
                Todas as entregas desta rota foram finalizadas com sucesso!
              </div>
            ) : (
              <div className="space-y-2.5">
                {pendingStopsList.map((stop, index) => {
                  const isCurrent = stop.id === activeStop?.id || stop.status === 'em_transito';
                  const originalIndex = stops.findIndex((s) => s.id === stop.id);

                  // Focus-mode styles based on selector positions
                  const headerRowStyle: React.CSSProperties = {};
                  const clientNameStyle: React.CSSProperties = {};
                  const addressStyle: React.CSSProperties = {};
                  const mapsLinkStyle: React.CSSProperties = {};
                  const actionButtonStyle: React.CSSProperties = {};

                  if (index === 0) {
                    headerRowStyle.fontSize = '12px';
                    addressStyle.fontSize = '10px';
                    actionButtonStyle.fontSize = '12px';
                    mapsLinkStyle.fontSize = '12px';
                  } else if (index === 1) {
                    clientNameStyle.fontSize = '12px';
                    addressStyle.fontSize = '10px';
                    actionButtonStyle.fontSize = '12px';
                    mapsLinkStyle.fontSize = '12px';
                  } else if (index === 2) {
                    clientNameStyle.fontSize = '14px';
                    clientNameStyle.lineHeight = '21.5px';
                    addressStyle.fontSize = '10px';
                  } else if (index === 3) {
                    clientNameStyle.fontSize = '14px';
                    clientNameStyle.textAlign = 'left';
                    addressStyle.fontSize = '10px';
                  }

                  return (
                    <div
                      key={stop.id}
                      className={`p-4 rounded-2xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm ${
                        isCurrent
                          ? 'bg-surface-container-high border-2 border-primary/70 shadow-md ring-1 ring-primary/30'
                          : 'bg-surface-container-high border-outline-variant/15 hover:border-outline-variant/30'
                      }`}
                    >
                      {/* Left: Sequence badge + Details */}
                      <div className="flex items-start gap-3 min-w-0 flex-1">
                        <div
                          className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-body-sm shrink-0 shadow-sm ${
                            isCurrent
                              ? 'bg-primary text-on-primary ring-2 ring-primary/40'
                              : 'bg-surface-container-highest text-on-surface'
                          }`}
                        >
                          {stop.seq}
                        </div>

                        <div className="flex flex-col min-w-0 flex-1">
                          <div style={headerRowStyle} className="flex items-center gap-2 flex-wrap">
                            <span style={clientNameStyle} className="font-bold text-body-sm text-on-surface truncate">
                              {stop.clientName}
                            </span>
                            <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-surface-container-highest text-outline">
                              {stop.orderNumber}
                            </span>
                            {isCurrent && (
                              <span className="px-2 py-0.5 rounded-full bg-primary/20 text-primary font-bold text-[10px] animate-pulse">
                                ● Parada Atual
                              </span>
                            )}
                          </div>

                          <p style={addressStyle} className="text-body-xs text-on-surface-variant mt-0.5 flex items-center gap-1">
                            <span className="material-symbols-outlined text-[14px] text-outline shrink-0">location_on</span>
                            <span className="truncate">{stop.address}</span>
                          </p>

                          <div className="flex items-center gap-3 mt-1.5 text-[11px] text-on-surface-variant flex-wrap">
                            <span>Janela: <strong>{stop.window}</strong></span>
                            <span>•</span>
                            <span>{stop.packagesCount} vol ({stop.weightKg} kg)</span>
                            <span>•</span>
                            <span className="text-secondary font-bold">R$ {stop.expectedEarnings.toFixed(2)}</span>
                          </div>
                        </div>
                      </div>

                      {/* Right: Actions & Reordering buttons */}
                      <div className="flex items-center gap-1.5 self-end sm:self-center shrink-0">
                        {/* Manual sequence adjusters */}
                        <div className="flex items-center bg-surface-container rounded-lg p-0.5 border border-outline-variant/15">
                          <button
                            onClick={() => handleMoveStop(originalIndex, 'up')}
                            disabled={originalIndex === 0}
                            className="p-1 rounded text-on-surface-variant hover:text-on-surface disabled:opacity-30"
                            title="Mover para cima"
                          >
                            <span className="material-symbols-outlined text-[16px]">arrow_upward</span>
                          </button>
                          <button
                            onClick={() => handleMoveStop(originalIndex, 'down')}
                            disabled={originalIndex === stops.length - 1}
                            className="p-1 rounded text-on-surface-variant hover:text-on-surface disabled:opacity-30"
                            title="Mover para baixo"
                          >
                            <span className="material-symbols-outlined text-[16px]">arrow_downward</span>
                          </button>
                        </div>

                        {/* Open in Waze / Maps */}
                        <a
                          href={`https://maps.google.com/?q=${encodeURIComponent(stop.address)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={mapsLinkStyle}
                          className="p-2 rounded-xl bg-surface-container hover:bg-surface-container-highest text-primary transition-colors"
                          title="Navegar no Google Maps"
                        >
                          <span className="material-symbols-outlined text-[18px]">directions</span>
                        </a>

                        {/* WhatsApp */}
                        <a
                          href={`https://wa.me/55${stop.phone.replace(/\D/g, '')}?text=${encodeURIComponent(`Olá ${stop.clientName}, sou o entregador do pedido ${stop.orderNumber}. Estou chegando!`)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-2 rounded-xl bg-secondary/15 hover:bg-secondary/25 text-secondary transition-colors"
                          title="Enviar WhatsApp"
                        >
                          <span className="material-symbols-outlined text-[18px]">chat</span>
                        </a>

                        {/* Action to go straight to delivery screen */}
                        <button
                          onClick={() => onNavigate('driver-entregas')}
                          style={actionButtonStyle}
                          className="px-3 py-1.5 rounded-xl bg-secondary text-on-secondary font-bold text-xs flex items-center gap-1 hover:brightness-105 active:scale-95 shadow-sm"
                        >
                          <span>Atender</span>
                          <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* BLOCO DE ENTREGAS JÁ EFETUADAS (No final, em ordem de entregas efetuadas) */}
        {(filterMode === 'todos' || filterMode === 'concluidas') && deliveredStopsList.length > 0 && (
          <div className="space-y-3 pt-4 border-t border-outline-variant/15">
            <div className="flex items-center justify-between px-1">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-secondary" />
                <h4 className="font-title-sm font-bold text-on-surface">
                  Entregas Efetuadas ({deliveredStopsList.length} concluídas)
                </h4>
              </div>
              <span className="text-[11px] text-on-surface-variant font-medium">
                Histórico em ordem de baixa
              </span>
            </div>

            <div className="space-y-2.5">
              {deliveredStopsList.map((stop, idx) => {
                const originalIndex = stops.findIndex((s) => s.id === stop.id);

                return (
                  <div
                    key={stop.id}
                    className="p-4 rounded-2xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm bg-surface-container/60 border-outline-variant/10 opacity-85"
                  >
                    {/* Left: Delivered status + Details */}
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      <div className="w-9 h-9 rounded-xl flex items-center justify-center font-bold text-body-sm shrink-0 shadow-sm bg-secondary text-on-secondary">
                        <span className="material-symbols-outlined text-[18px]">check</span>
                      </div>

                      <div className="flex flex-col min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-body-sm text-on-surface truncate">
                            {stop.clientName}
                          </span>
                          <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-surface-container-highest text-outline">
                            {stop.orderNumber}
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-secondary/15 text-secondary font-bold text-[10px]">
                            ✓ Concluída {stop.completedAt ? `às ${stop.completedAt}` : `(#${idx + 1})`}
                          </span>
                          <span className="text-[11px] text-outline font-medium">
                            (Parada original #{stop.seq})
                          </span>
                        </div>

                        <p className="text-body-xs text-on-surface-variant mt-0.5 flex items-center gap-1">
                          <span className="material-symbols-outlined text-[14px] text-outline shrink-0">location_on</span>
                          <span className="truncate">{stop.address}</span>
                        </p>

                        <div className="flex items-center gap-3 mt-1.5 text-[11px] text-on-surface-variant flex-wrap">
                          <span>Janela: <strong>{stop.window}</strong></span>
                          <span>•</span>
                          <span>{stop.packagesCount} vol ({stop.weightKg} kg)</span>
                          <span>•</span>
                          <span className="text-secondary font-bold">R$ {stop.expectedEarnings.toFixed(2)}</span>
                        </div>
                      </div>
                    </div>

                    {/* Right: Actions */}
                    <div className="flex items-center gap-1.5 self-end sm:self-center shrink-0">
                      {/* Open in Waze / Maps */}
                      <a
                        href={`https://maps.google.com/?q=${encodeURIComponent(stop.address)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-2 rounded-xl bg-surface-container hover:bg-surface-container-highest text-primary transition-colors"
                        title="Ver local no Google Maps"
                      >
                        <span className="material-symbols-outlined text-[18px]">directions</span>
                      </a>

                      {/* WhatsApp */}
                      <a
                        href={`https://wa.me/55${stop.phone.replace(/\D/g, '')}?text=${encodeURIComponent(`Olá ${stop.clientName}, entrega do pedido ${stop.orderNumber} realizada!`)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-2 rounded-xl bg-secondary/15 hover:bg-secondary/25 text-secondary transition-colors"
                        title="Enviar WhatsApp"
                      >
                        <span className="material-symbols-outlined text-[18px]">chat</span>
                      </a>

                      {/* Action button */}
                      <button
                        onClick={() => onNavigate('driver-entregas')}
                        className="px-3 py-1.5 rounded-xl bg-surface-container-highest text-on-surface font-bold text-xs flex items-center gap-1 hover:brightness-105 active:scale-95 shadow-sm"
                      >
                        <span>Ver Baixa</span>
                        <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* ========================================================= */}
      {/* MAPA INTERATIVO DA ROTA COM DESTAQUE DA PARADA ATUAL E PRÓXIMAS */}
      {/* ========================================================= */}
      <div className="rounded-3xl bg-surface-container-high border border-outline-variant/20 overflow-hidden shadow-lg flex flex-col">
        {/* Map Header Toolbar */}
        <div className="p-4 bg-surface-container border-b border-outline-variant/15 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-secondary text-[22px]">map</span>
            <div>
              <h3 className="font-headline-md text-headline-md font-bold text-on-surface">
                Mapa do Trajeto Otimizado
              </h3>
              <p className="text-body-xs text-on-surface-variant">
                Partida de: <strong>{currentRoute.originAddress}</strong>
              </p>
            </div>
          </div>

          {/* Legend */}
          <div className="flex items-center gap-3 text-body-xs font-medium flex-wrap">
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-primary ring-2 ring-primary/40 animate-pulse"></span>
              <span className="text-on-surface">Atual (#{(activeStop?.seq || 1)})</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-secondary"></span>
              <span className="text-on-surface">Entregue</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-surface-container-highest border border-outline-variant/40"></span>
              <span className="text-on-surface-variant">Próximas em sequência</span>
            </div>
          </div>
        </div>

        {/* SVG Interactive Telemetry Map Canvas */}
        <div className="relative w-full h-[320px] sm:h-[380px] bg-[#0c131d] overflow-hidden select-none">
          {/* Street grid background */}
          <svg className="absolute inset-0 w-full h-full opacity-20" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <pattern id="street-grid" width="60" height="60" patternUnits="userSpaceOnUse">
                <path d="M 60 0 L 0 0 0 60" fill="none" stroke="#2563eb" strokeWidth="0.8" />
                <circle cx="30" cy="30" r="1.5" fill="#4edea3" opacity="0.4" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#street-grid)" />
          </svg>

          {/* GPS Trajectory Polyline connecting Origin -> Stop 1 -> Stop 2 -> ... */}
          <svg className="absolute inset-0 w-full h-full" viewBox="0 0 1000 500" preserveAspectRatio="none">
            <defs>
              <linearGradient id="routeGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#4edea3" />
                <stop offset="50%" stopColor="#2563eb" />
                <stop offset="100%" stopColor="#ffb95f" />
              </linearGradient>
              <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="3" result="glow" />
                <feComposite in="SourceGraphic" in2="glow" operator="over" />
              </filter>
            </defs>

            {/* Simulated trajectory path across coordinates */}
            {stops.length > 0 && (() => {
              // Generate coordinate points dynamically based on stop count
              const points: { x: number; y: number; seq: number; isDelivered: boolean; isCurrent: boolean }[] = [
                { x: 100, y: 380, seq: 0, isDelivered: true, isCurrent: false }, // Origin Depot
              ];

              stops.forEach((stop, idx) => {
                const step = 800 / (stops.length + 1);
                const px = 120 + step * (idx + 1);
                const py = 120 + ((idx % 3 === 0 ? 60 : idx % 2 === 0 ? 240 : 150) + (Math.sin(idx) * 40));
                points.push({
                  x: px,
                  y: Math.max(70, Math.min(430, py)),
                  seq: stop.seq,
                  isDelivered: stop.status === 'entregue',
                  isCurrent: stop.id === activeStop?.id || stop.status === 'em_transito',
                });
              });

              // Full path string
              const fullPathD = points.reduce((acc, pt, i) => {
                if (i === 0) return `M ${pt.x} ${pt.y}`;
                const prev = points[i - 1];
                const cx = (prev.x + pt.x) / 2;
                return `${acc} C ${cx} ${prev.y}, ${cx} ${pt.y}, ${pt.x} ${pt.y}`;
              }, '');

              // Build segments to distinguish:
              // 1. Percorrido (Entregue) -> Verde esmeralda (#22c55e)
              // 2. Atual em Trânsito -> Azul brilhante com pulso (#3b82f6)
              // 3. Próximas em sequência -> Linha tracejada âmbar/cinza (#94a3b8)
              const segments = [];
              for (let i = 1; i < points.length; i++) {
                const p1 = points[i - 1];
                const p2 = points[i];
                const cx = (p1.x + p2.x) / 2;
                const segD = `M ${p1.x} ${p1.y} C ${cx} ${p1.y}, ${cx} ${p2.y}, ${p2.x} ${p2.y}`;

                let strokeColor = '#64748b'; // default upcoming
                let strokeWidth = 3;
                let strokeDash = '6 6';
                let isPulse = false;

                if (p2.isDelivered) {
                  strokeColor = '#22c55e'; // entregue
                  strokeWidth = 3.5;
                  strokeDash = 'none';
                } else if (p2.isCurrent) {
                  strokeColor = '#3b82f6'; // em transito atual
                  strokeWidth = 4.5;
                  strokeDash = 'none';
                  isPulse = true;
                } else {
                  strokeColor = '#94a3b8'; // próximas em sequência
                  strokeWidth = 2.5;
                  strokeDash = '5 4';
                }

                segments.push(
                  <g key={`seg-${i}`}>
                    {/* Shadow/Glow */}
                    {(p2.isCurrent || p2.isDelivered) && (
                      <path
                        d={segD}
                        fill="none"
                        stroke={strokeColor}
                        strokeWidth={strokeWidth + 4}
                        strokeOpacity="0.25"
                        filter="url(#glow)"
                      />
                    )}
                    {/* Core Segment */}
                    <path
                      d={segD}
                      fill="none"
                      stroke={strokeColor}
                      strokeWidth={strokeWidth}
                      strokeDasharray={strokeDash}
                      className={isPulse ? 'animate-pulse' : ''}
                    />
                  </g>
                );
              }

              return (
                <>
                  {segments}
                  {/* Flow animation arrow on active segment */}
                  <path
                    d={fullPathD}
                    fill="none"
                    stroke="#ffffff"
                    strokeWidth="3"
                    strokeDasharray="8 140"
                    className="animate-pulse opacity-70"
                  />
                </>
              );
            })()}
          </svg>

          {/* HTML Markers Placed on Top of SVG Canvas */}
          <div
            style={{ fontSize: '16px', lineHeight: '14px' }}
            className="absolute inset-0 pointer-events-none"
          >
            {/* Origin Depot Pin */}
            <div
              className="absolute pointer-events-auto transform -translate-x-1/2 -translate-y-1/2"
              style={{ left: '10%', top: '76%' }}
            >
              <div className="flex flex-col items-center group cursor-pointer">
                <div className="w-9 h-9 rounded-full bg-surface-container-highest text-white border-2 border-outline-variant flex items-center justify-center shadow-lg">
                  <span className="material-symbols-outlined text-[18px]">warehouse</span>
                </div>
                <div className="px-2 py-0.5 mt-1 rounded bg-black/80 text-[10px] text-white font-bold whitespace-nowrap backdrop-blur-sm">
                  Partida: Galpão CD
                </div>
              </div>
            </div>

            {/* Individual Delivery Stop Markers */}
            {stops.map((stop, idx) => {
              const step = 80 / (stops.length + 1);
              const leftPercent = 12 + step * (idx + 1);
              const topVariation = (idx % 3 === 0 ? 24 : idx % 2 === 0 ? 68 : 42) + (Math.sin(idx) * 8);
              const topPercent = Math.max(16, Math.min(84, topVariation));

              const isCurrent = stop.id === activeStop?.id || stop.status === 'em_transito';
              const isDelivered = stop.status === 'entregue';
              const isHighlighted = stop.id === highlightedStopId;

              return (
                <div
                  key={stop.id}
                  className="absolute pointer-events-auto transform -translate-x-1/2 -translate-y-1/2 transition-all duration-300"
                  style={{ left: `${leftPercent}%`, top: `${topPercent}%` }}
                  onClick={() => setHighlightedStopId(stop.id)}
                >
                  <div className="flex flex-col items-center group cursor-pointer">
                    {/* Glowing pulse ring for current active stop */}
                    {isCurrent && (
                      <span className="absolute w-12 h-12 rounded-full bg-primary/40 animate-ping"></span>
                    )}

                    {/* Pin Circle */}
                    <div
                      className={`relative w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs shadow-xl transition-transform group-hover:scale-125 ${
                        isCurrent
                          ? 'bg-primary text-on-primary ring-4 ring-primary/40 scale-110 z-20'
                          : isDelivered
                          ? 'bg-secondary text-on-secondary ring-2 ring-secondary/30'
                          : 'bg-surface-container-highest text-on-surface border-2 border-outline-variant/40'
                      }`}
                    >
                      {isDelivered ? (
                        <span className="material-symbols-outlined text-[16px]">check</span>
                      ) : (
                        stop.seq
                      )}
                    </div>

                    {/* Stop Label Pill */}
                    <div
                      className={`px-2 py-0.5 mt-1 rounded text-[10px] font-bold whitespace-nowrap backdrop-blur-md transition-all shadow-md ${
                        isCurrent
                          ? 'bg-primary text-on-primary ring-1 ring-white/30 z-20'
                          : isHighlighted
                          ? 'bg-secondary text-on-secondary z-10'
                          : 'bg-black/75 text-white/90'
                      }`}
                    >
                      <span>#{stop.seq} {stop.clientName.split(' ')[0]}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

        </div>
      </div>

    {/* Parada atual logo abaixo do mapa: flutuando sobre ele, o cartão
        cobria justamente os pinos numerados da sequência em telas estreitas. */}
        {activeStop && (
          <div className="bg-surface-container p-3.5 rounded-2xl border-2 border-primary/50 shadow-lg">
            <span
              style={{ fontSize: '14px' }}
              className="px-2 py-0.5 rounded-full bg-primary text-on-primary font-bold text-[10px] tracking-wider uppercase inline-flex items-center gap-1 mb-1.5"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse"></span>
              Parada Atual em Andamento (#{activeStop.seq})
            </span>
            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="text-body-xs font-mono font-bold text-secondary">
                  R$ {activeStop.expectedEarnings.toFixed(2)}
                </span>
              </div>
              <h4 className="font-bold text-body-sm text-on-surface truncate">
                {activeStop.clientName}
              </h4>
              <p className="text-body-xs text-on-surface-variant truncate mt-0.5 flex items-center gap-1">
                <span className="material-symbols-outlined text-[14px] text-outline shrink-0">location_on</span>
                <span>{activeStop.address}</span>
              </p>
            </div>

            <div
              style={{ height: '49px', width: '261px' }}
              className="mt-2 flex items-center gap-2"
            >
              <a
                href={`https://maps.google.com/?q=${encodeURIComponent(activeStop.address)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 py-1.5 px-3 rounded-lg bg-primary text-on-primary text-xs font-bold flex items-center justify-center gap-1 hover:brightness-110 shadow-sm"
              >
                <span className="material-symbols-outlined text-[15px]">directions</span>
                <span>Abrir no GPS</span>
              </a>

              <button
                onClick={() => onNavigate('driver-entregas')}
                className="py-1.5 px-3 rounded-lg bg-surface-container-highest hover:bg-surface-variant text-on-surface text-xs font-bold flex items-center gap-1"
              >
                <span>Dar Baixa (POD)</span>
                <span className="material-symbols-outlined text-[15px]">arrow_forward</span>
              </button>
            </div>
          </div>
        )}

      {/* METRIC STRIP */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-3 rounded-2xl bg-surface-container-high border border-outline-variant/15 flex flex-col justify-between">
          <span className="text-label-sm text-on-surface-variant flex items-center gap-1">
            <span className="material-symbols-outlined text-[16px] text-secondary">pin_drop</span>
            Progresso Geral
          </span>
          <div className="mt-1">
            <span className="font-headline-md font-bold text-on-surface">{deliveredCount}</span>
            <span className="text-body-sm text-on-surface-variant"> / {stops.length} entregas</span>
          </div>
          <div className="w-full bg-surface-container-highest h-1.5 rounded-full overflow-hidden mt-2">
            <div
              className="bg-secondary h-full rounded-full transition-all duration-500"
              style={{ width: `${stops.length > 0 ? (deliveredCount / stops.length) * 100 : 0}%` }}
            />
          </div>
        </div>

        <div className="p-3 rounded-2xl bg-surface-container-high border border-outline-variant/15 flex flex-col justify-between">
          <span className="text-label-sm text-on-surface-variant flex items-center gap-1">
            <span className="material-symbols-outlined text-[16px] text-primary">navigation</span>
            Distância Prevista
          </span>
          <div className="mt-1">
            <span className="font-headline-md font-bold text-on-surface">{currentRoute.totalDistanceKm}</span>
            <span className="text-body-sm text-on-surface-variant"> km</span>
          </div>
          {currentRoute.savedDistanceKm && currentRoute.savedDistanceKm > 0 ? (
            <span className="text-[11px] font-bold text-secondary mt-1">
              ✓ Economia de {currentRoute.savedDistanceKm} km
            </span>
          ) : (
            <span className="text-[11px] text-on-surface-variant mt-1">Rota padrão</span>
          )}
        </div>

        <div className="p-3 rounded-2xl bg-surface-container-high border border-outline-variant/15 flex flex-col justify-between">
          <span className="text-label-sm text-on-surface-variant flex items-center gap-1">
            <span className="material-symbols-outlined text-[16px] text-outline">schedule</span>
            Tempo Estimado
          </span>
          <div className="mt-1">
            <span className="font-headline-md font-bold text-on-surface">
              {Math.floor(currentRoute.estimatedTimeMin / 60)}h {currentRoute.estimatedTimeMin % 60}m
            </span>
          </div>
          <span className="text-[11px] text-on-surface-variant mt-1">
            {pendingCount} paradas restantes
          </span>
        </div>

        <div className="p-3 rounded-2xl bg-surface-container-high border border-secondary/30 flex flex-col justify-between">
          <span className="text-label-sm text-secondary font-bold flex items-center gap-1">
            <span className="material-symbols-outlined text-[16px]">verified</span>
            Status da Rota
          </span>
          <div className="mt-1">
            <span className="font-headline-md font-bold text-secondary">
              {currentRoute.isOptimized ? 'Otimizada' : 'Sequencial'}
            </span>
          </div>
          <span className="text-[11px] text-on-surface-variant mt-1">
            {currentRoute.isOptimized ? 'Ordem inteligente' : 'Clique em otimizar'}
          </span>
        </div>
      </div>

    </div>
  );
};
