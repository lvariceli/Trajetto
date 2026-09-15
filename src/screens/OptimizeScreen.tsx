import React, { useState } from 'react';
import { ActiveTab, Vehicle } from '../types';

interface OptimizeScreenProps {
  onNavigate: (tab: ActiveTab) => void;
  vehicles: Vehicle[];
  onToggleVehicle: (id: string) => void;
  onToggleAllVehicles: () => void;
}

export const OptimizeScreen: React.FC<OptimizeScreenProps> = ({
  onNavigate,
  vehicles,
  onToggleVehicle,
  onToggleAllVehicles,
}) => {
  const [deliveryDate, setDeliveryDate] = useState('2026-09-15');
  const [selectedObjective, setSelectedObjective] = useState<'distance' | 'time' | 'balance' | 'sla'>('distance');
  const [returnToDepot, setReturnToDepot] = useState(true);
  const [respectWeightVolume, setRespectWeightVolume] = useState(true);
  const [respectTimeWindow, setRespectTimeWindow] = useState(true);
  const [isSolving, setIsSolving] = useState(false);
  const [solverDone, setSolverDone] = useState(false);

  const activeVehicles = vehicles.filter((v) => v.active);
  const totalWeight = activeVehicles.reduce((acc, v) => acc + v.maxWeightKg, 0);

  const handleStartOptimization = () => {
    setIsSolving(true);
    setTimeout(() => {
      setIsSolving(false);
      setSolverDone(true);
      setTimeout(() => {
        setSolverDone(false);
        onNavigate('cockpit-rotas');
      }, 1200);
    }, 1500);
  };

  return (
    <div className="flex flex-col w-full px-gutter-mobile gap-space-md max-w-5xl mx-auto pb-32 pt-2">
      {/* Top Cockpit Status / Header Block */}
      <section className="flex flex-col gap-space-2xs">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-space-xs">
            <span className="p-1.5 rounded-full bg-primary/10 text-primary flex items-center justify-center shadow-[0_0_12px_rgba(180,197,255,0.2)]">
              <span className="material-symbols-outlined text-[18px]">alt_route</span>
            </span>
            <span className="font-label-sm text-label-sm uppercase tracking-wider text-primary font-bold">
              Motor Heurístico VRP
            </span>
          </div>
          <span className="font-label-sm text-label-sm px-2 py-0.5 rounded-full bg-surface-container-high text-secondary flex items-center gap-1 border border-outline-variant/15">
            <span className="w-1.5 h-1.5 rounded-full bg-secondary animate-pulse"></span>
            OSRM Ready
          </span>
        </div>
        <h1 className="font-headline-xl text-headline-xl text-on-surface tracking-tight">
          Configurar Roteirização VRP
        </h1>
        <p className="font-body-md text-body-md text-on-surface-variant">
          Calibre a frota, restrições operacionais e dispare o cálculo multi-veículos.
        </p>
      </section>

      {/* Section 1 & 2: Origin & Delivery Date */}
      <div className="grid grid-cols-1 gap-space-sm">
        {/* Date Picker Card */}
        <div className="p-space-md rounded-2xl bg-surface-container-low flex flex-col gap-space-xs shadow-md border border-outline-variant/15">
          <div className="flex items-center justify-between">
            <label className="font-label-sm text-label-sm text-on-surface-variant flex items-center gap-1.5">
              <span className="material-symbols-outlined text-primary text-[16px]">calendar_today</span>
              1. DATA DAS ENTREGAS
            </label>
            <span className="font-label-sm text-label-sm text-primary font-bold">D+1 Operacional</span>
          </div>
          <div className="relative flex items-center">
            <input
              type="date"
              value={deliveryDate}
              onChange={(e) => setDeliveryDate(e.target.value)}
              className="w-full h-12 bg-surface-container-lowest rounded-full px-space-md font-headline-md text-headline-md text-on-surface focus:outline-none focus:bg-surface-container appearance-none transition-colors cursor-pointer border border-outline-variant/20"
            />
            <span className="absolute right-4 pointer-events-none material-symbols-outlined text-outline-variant text-[20px]">
              edit_calendar
            </span>
          </div>
        </div>

        {/* Hub Origin Selector Card */}
        <div className="p-space-md rounded-2xl bg-surface-container-low flex flex-col gap-space-xs shadow-md border border-outline-variant/15">
          <div className="flex items-center justify-between">
            <label className="font-label-sm text-label-sm text-on-surface-variant flex items-center gap-1.5">
              <span className="material-symbols-outlined text-tertiary text-[16px]">hub</span>
              2. ORIGEM / DEPÓSITO BASE
            </label>
            <span className="font-label-sm text-label-sm text-secondary flex items-center gap-1">
              <span className="material-symbols-outlined text-[12px]">check_circle</span>
              Hub Ativo
            </span>
          </div>
          <div className="flex items-center justify-between p-space-sm bg-surface-container rounded-xl cursor-pointer active:scale-[0.99] transition-transform border border-outline-variant/15">
            <div className="flex items-center gap-space-sm min-w-0">
              <div className="w-10 h-10 rounded-full bg-surface-container-highest flex items-center justify-center shrink-0 text-primary">
                <span className="material-symbols-outlined text-[20px]">warehouse</span>
              </div>
              <div className="flex flex-col min-w-0">
                <span className="font-headline-md text-headline-md text-on-surface truncate">CD São Paulo Sul</span>
                <span className="font-body-sm text-body-sm text-on-surface-variant truncate">
                  Av. das Nações Unidas, 12000 - Chácara Sto. Antônio
                </span>
              </div>
            </div>
            <span className="material-symbols-outlined text-outline-variant shrink-0">unfold_more</span>
          </div>
        </div>
      </div>

      {/* Section 3: Fleet & Vehicles Selection */}
      <section className="p-space-md rounded-2xl bg-surface-container-low flex flex-col gap-space-sm shadow-md border border-outline-variant/15">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <span className="material-symbols-outlined text-secondary text-[18px]">local_shipping</span>
            <h2 className="font-headline-md text-headline-md text-on-surface">3. Frota e Veículos Disponíveis</h2>
          </div>
          <button
            onClick={onToggleAllVehicles}
            className="font-label-sm text-label-sm text-primary hover:underline"
          >
            Alternar Todos
          </button>
        </div>

        {/* Vehicle Checklist */}
        <div className="flex flex-col gap-space-xs">
          {vehicles.map((v) => (
            <label
              key={v.id}
              onClick={() => onToggleVehicle(v.id)}
              className="flex items-center justify-between p-space-sm rounded-xl bg-surface-container hover:bg-surface-container-high transition-colors cursor-pointer border border-outline-variant/10"
            >
              <div className="flex items-center gap-space-sm min-w-0">
                <input
                  type="checkbox"
                  checked={v.active}
                  onChange={() => {}}
                  className="w-5 h-5 rounded accent-primary-container bg-surface-container-lowest cursor-pointer shrink-0"
                />
                <div className="flex flex-col min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="font-label-lg text-label-lg text-on-surface">{v.name}</span>
                    <span className="font-label-sm text-label-sm px-1.5 py-0.5 rounded-full bg-surface-container-highest text-on-surface-variant">
                      {v.plate}
                    </span>
                  </div>
                  <div className="flex items-center gap-space-xs text-on-surface-variant font-body-sm text-body-sm">
                    <span className="flex items-center gap-0.5">
                      <span className="material-symbols-outlined text-[13px]">weight</span>
                      {v.maxWeightKg.toLocaleString('pt-BR')} kg
                    </span>
                    <span>•</span>
                    <span className="flex items-center gap-0.5">
                      <span className="material-symbols-outlined text-[13px]">box_add</span>
                      {v.maxVolumeM3} m³
                    </span>
                  </div>
                </div>
              </div>
              <span
                className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                  v.active
                    ? 'bg-secondary shadow-[0_0_8px_rgba(78,222,163,0.5)]'
                    : 'bg-outline-variant'
                }`}
              ></span>
            </label>
          ))}
        </div>

        {/* Aggregate Capacity HUD Shelf */}
        <div className="mt-space-2xs p-space-sm rounded-xl bg-surface-container-highest flex items-center justify-between border border-outline-variant/20">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-primary text-[20px]">swap_driving_apps_wheel</span>
            <div className="flex flex-col">
              <span className="font-label-sm text-label-sm text-on-surface-variant">ATIVOS NA RODADA</span>
              <span className="font-headline-md text-headline-md text-on-surface">
                {activeVehicles.length} {activeVehicles.length === 1 ? 'veículo' : 'veículos'}
              </span>
            </div>
          </div>
          <div className="text-right">
            <span className="font-label-sm text-label-sm text-on-surface-variant">CAPACIDADE TOTAL</span>
            <div className="font-telemetry-num text-telemetry-num text-primary font-bold">
              {totalWeight.toLocaleString('pt-BR')} kg
            </div>
          </div>
        </div>
      </section>

      {/* Section 4: Optimization Objectives (Interactive Radio Cards) */}
      <section className="p-space-md rounded-2xl bg-surface-container-low flex flex-col gap-space-sm shadow-md border border-outline-variant/15">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <span className="material-symbols-outlined text-primary text-[18px]">flag</span>
            <h2 className="font-headline-md text-headline-md text-on-surface">4. Critério Principal de Otimização</h2>
          </div>
          <span className="font-label-sm text-label-sm text-tertiary">Algoritmo Genético</span>
        </div>

        <div className="grid grid-cols-1 gap-space-xs">
          {/* Option A: Distance */}
          <div
            onClick={() => setSelectedObjective('distance')}
            className={`flex items-start gap-space-sm p-space-sm rounded-xl cursor-pointer transition-all active:scale-[0.99] border ${
              selectedObjective === 'distance'
                ? 'bg-primary-container/20 border-primary/50'
                : 'bg-surface-container border-transparent hover:bg-surface-container-high'
            }`}
          >
            <input
              type="radio"
              name="vrp_objective"
              checked={selectedObjective === 'distance'}
              onChange={() => setSelectedObjective('distance')}
              className="mt-1 w-4 h-4 accent-primary"
            />
            <div className="flex flex-col min-w-0 flex-1">
              <div className="flex items-center justify-between">
                <span
                  className={`font-headline-md text-headline-md ${
                    selectedObjective === 'distance' ? 'text-primary-fixed' : 'text-on-surface'
                  }`}
                >
                  Menor Distância Total
                </span>
                <span className="material-symbols-outlined text-primary text-[18px]">straighten</span>
              </div>
              <p className="font-body-sm text-body-sm text-on-surface-variant mt-0.5">
                Minimiza quilometragem percorrida, desgaste de pneus e consumo direto de diesel.
              </p>
            </div>
          </div>

          {/* Option B: Time */}
          <div
            onClick={() => setSelectedObjective('time')}
            className={`flex items-start gap-space-sm p-space-sm rounded-xl cursor-pointer transition-all active:scale-[0.99] border ${
              selectedObjective === 'time'
                ? 'bg-primary-container/20 border-primary/50'
                : 'bg-surface-container border-transparent hover:bg-surface-container-high'
            }`}
          >
            <input
              type="radio"
              name="vrp_objective"
              checked={selectedObjective === 'time'}
              onChange={() => setSelectedObjective('time')}
              className="mt-1 w-4 h-4 accent-primary"
            />
            <div className="flex flex-col min-w-0 flex-1">
              <div className="flex items-center justify-between">
                <span
                  className={`font-headline-md text-headline-md ${
                    selectedObjective === 'time' ? 'text-primary-fixed' : 'text-on-surface'
                  }`}
                >
                  Menor Tempo Total
                </span>
                <span className="material-symbols-outlined text-outline-variant text-[18px]">schedule</span>
              </div>
              <p className="font-body-sm text-body-sm text-on-surface-variant mt-0.5">
                Prioriza vias expressas e contorna congestionamentos urbanos em horários de pico.
              </p>
            </div>
          </div>

          {/* Option C: Balance */}
          <div
            onClick={() => setSelectedObjective('balance')}
            className={`flex items-start gap-space-sm p-space-sm rounded-xl cursor-pointer transition-all active:scale-[0.99] border ${
              selectedObjective === 'balance'
                ? 'bg-primary-container/20 border-primary/50'
                : 'bg-surface-container border-transparent hover:bg-surface-container-high'
            }`}
          >
            <input
              type="radio"
              name="vrp_objective"
              checked={selectedObjective === 'balance'}
              onChange={() => setSelectedObjective('balance')}
              className="mt-1 w-4 h-4 accent-primary"
            />
            <div className="flex flex-col min-w-0 flex-1">
              <div className="flex items-center justify-between">
                <span
                  className={`font-headline-md text-headline-md ${
                    selectedObjective === 'balance' ? 'text-primary-fixed' : 'text-on-surface'
                  }`}
                >
                  Equilibrar Carga e Paradas
                </span>
                <span className="material-symbols-outlined text-outline-variant text-[18px]">balance</span>
              </div>
              <p className="font-body-sm text-body-sm text-on-surface-variant mt-0.5">
                Distribui equitativamente as paradas entre todos os motoristas sem sobrecarga.
              </p>
            </div>
          </div>

          {/* Option D: SLA */}
          <div
            onClick={() => setSelectedObjective('sla')}
            className={`flex items-start gap-space-sm p-space-sm rounded-xl cursor-pointer transition-all active:scale-[0.99] border ${
              selectedObjective === 'sla'
                ? 'bg-primary-container/20 border-primary/50'
                : 'bg-surface-container border-transparent hover:bg-surface-container-high'
            }`}
          >
            <input
              type="radio"
              name="vrp_objective"
              checked={selectedObjective === 'sla'}
              onChange={() => setSelectedObjective('sla')}
              className="mt-1 w-4 h-4 accent-primary"
            />
            <div className="flex flex-col min-w-0 flex-1">
              <div className="flex items-center justify-between">
                <span
                  className={`font-headline-md text-headline-md ${
                    selectedObjective === 'sla' ? 'text-primary-fixed' : 'text-on-surface'
                  }`}
                >
                  Priorizar Janelas Urgentes
                </span>
                <span className="material-symbols-outlined text-outline-variant text-[18px]">priority_high</span>
              </div>
              <p className="font-body-sm text-body-sm text-on-surface-variant mt-0.5">
                Entrega primeiro clientes VIP e contratos comerciais com multas por atraso.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Section 5: Advanced Parameters & Switches */}
      <section className="p-space-md rounded-2xl bg-surface-container-low flex flex-col gap-space-sm shadow-md border border-outline-variant/15">
        <div className="flex items-center gap-1.5">
          <span className="material-symbols-outlined text-tertiary text-[18px]">tune</span>
          <h2 className="font-headline-md text-headline-md text-on-surface">5. Parâmetros Avançados</h2>
        </div>

        <div className="flex flex-col gap-space-xs">
          {/* Toggle 1: Return to Depot */}
          <div className="flex items-center justify-between p-space-sm rounded-xl bg-surface-container border border-outline-variant/10">
            <div className="flex flex-col pr-space-sm">
              <span className="font-label-lg text-label-lg text-on-surface">Retornar ao Depósito no final?</span>
              <span className="font-body-sm text-body-sm text-on-surface-variant">Fecha o circuito VRP até o CD base</span>
            </div>
            <button
              role="switch"
              aria-checked={returnToDepot}
              onClick={() => setReturnToDepot(!returnToDepot)}
              className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full transition-colors duration-200 ${
                returnToDepot ? 'bg-secondary-container' : 'bg-surface-container-highest'
              }`}
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full shadow mt-1 ml-0.5 transition-transform duration-200 ${
                  returnToDepot
                    ? 'translate-x-6 bg-on-secondary-container'
                    : 'translate-x-1 bg-outline'
                }`}
              ></span>
            </button>
          </div>

          {/* Toggle 2: Weight & Volume */}
          <div className="flex items-center justify-between p-space-sm rounded-xl bg-surface-container border border-outline-variant/10">
            <div className="flex flex-col pr-space-sm">
              <span className="font-label-lg text-label-lg text-on-surface">Respeitar Limite de Peso e Volume</span>
              <span className="font-body-sm text-body-sm text-on-surface-variant">Bloqueia sobrecarga veicular estrita</span>
            </div>
            <button
              role="switch"
              aria-checked={respectWeightVolume}
              onClick={() => setRespectWeightVolume(!respectWeightVolume)}
              className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full transition-colors duration-200 ${
                respectWeightVolume ? 'bg-secondary-container' : 'bg-surface-container-highest'
              }`}
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full shadow mt-1 ml-0.5 transition-transform duration-200 ${
                  respectWeightVolume
                    ? 'translate-x-6 bg-on-secondary-container'
                    : 'translate-x-1 bg-outline'
                }`}
              ></span>
            </button>
          </div>

          {/* Toggle 3: Time Window */}
          <div className="flex items-center justify-between p-space-sm rounded-xl bg-surface-container border border-outline-variant/10">
            <div className="flex flex-col pr-space-sm">
              <span className="font-label-lg text-label-lg text-on-surface">Respeitar Janela de Horário</span>
              <span className="font-body-sm text-body-sm text-on-surface-variant">Cumpre estritamente faixa horária de entrega</span>
            </div>
            <button
              role="switch"
              aria-checked={respectTimeWindow}
              onClick={() => setRespectTimeWindow(!respectTimeWindow)}
              className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full transition-colors duration-200 ${
                respectTimeWindow ? 'bg-secondary-container' : 'bg-surface-container-highest'
              }`}
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full shadow mt-1 ml-0.5 transition-transform duration-200 ${
                  respectTimeWindow
                    ? 'translate-x-6 bg-on-secondary-container'
                    : 'translate-x-1 bg-outline'
                }`}
              ></span>
            </button>
          </div>
        </div>

        {/* Financial Matrix / Cost Telemetry */}
        <div className="mt-space-xs p-space-sm rounded-xl bg-surface-container-highest flex items-center justify-between border border-outline-variant/20">
          <div className="flex items-center gap-space-xs">
            <span className="material-symbols-outlined text-tertiary text-[20px]">payments</span>
            <div className="flex flex-col">
              <span className="font-label-sm text-label-sm text-on-surface-variant">CUSTO QUILOMÉTRICO</span>
              <span className="font-headline-md text-headline-md text-on-surface">
                R$ 1,45 <span className="font-body-sm text-body-sm text-outline">/ km</span>
              </span>
            </div>
          </div>
          <div className="text-right">
            <span className="font-label-sm text-label-sm text-on-surface-variant">HORA MOTORISTA</span>
            <div className="font-headline-md text-headline-md text-tertiary">
              R$ 25,00 <span className="font-body-sm text-body-sm text-outline">/ h</span>
            </div>
          </div>
        </div>
      </section>

      {/* Section 6: Real-Time Async Job Queue Card */}
      <section className="p-space-md rounded-2xl bg-surface-container-high flex flex-col gap-space-sm shadow-xl relative overflow-hidden border border-outline-variant/20">
        <div className="absolute -top-10 -right-10 w-32 h-32 bg-primary/10 rounded-full blur-2xl pointer-events-none"></div>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-space-xs">
            <span className="w-3 h-3 rounded-full bg-secondary animate-ping"></span>
            <span className="font-headline-md text-headline-md text-on-surface">Job Queue #VRP-8842</span>
          </div>
          <span className="font-label-sm text-label-sm px-2 py-0.5 rounded-full bg-primary/20 text-primary-fixed font-semibold">
            Processando
          </span>
        </div>

        {/* Progress Indicator */}
        <div className="flex flex-col gap-1.5">
          <div className="flex justify-between items-baseline">
            <span className="font-label-sm text-label-sm text-on-surface-variant">
              Etapa 2/3: Matriz OSRM Distance &amp; Duration
            </span>
            <span className="font-telemetry-num text-telemetry-num text-primary font-bold">82%</span>
          </div>
          <div className="w-full h-2.5 rounded-full bg-surface-container-lowest overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-primary-container to-secondary rounded-full transition-all duration-500 shadow-[0_0_10px_rgba(78,222,163,0.4)]"
              style={{ width: '82%' }}
            ></div>
          </div>
        </div>

        {/* Telemetry Badges */}
        <div className="grid grid-cols-2 gap-space-xs pt-space-2xs">
          <div className="p-space-xs rounded-xl bg-surface-container flex items-center gap-space-xs border border-outline-variant/10">
            <span className="material-symbols-outlined text-secondary text-[18px]">map</span>
            <div className="flex flex-col min-w-0">
              <span className="font-label-sm text-label-sm text-on-surface-variant">PONTOS GEO</span>
              <span className="font-label-md text-label-md text-on-surface truncate">1.210 OSM/Nom.</span>
            </div>
          </div>

          <div className="p-space-xs rounded-xl bg-surface-container flex items-center gap-space-xs border border-outline-variant/10">
            <span className="material-symbols-outlined text-tertiary text-[18px]">memory</span>
            <div className="flex flex-col min-w-0">
              <span className="font-label-sm text-label-sm text-on-surface-variant">LATÊNCIA OSRM</span>
              <span className="font-label-md text-label-md text-on-surface truncate">14ms / cluster</span>
            </div>
          </div>
        </div>

        <p className="font-body-sm text-body-sm text-on-surface-variant italic">
          "Calculando matriz de distância e tempo (OSRM Engine) com 1.210 pontos geocodificados via Nominatim/OSM."
        </p>
      </section>

      {/* Sticky / Anchored Main Action CTA Button */}
      <div className="sticky bottom-24 pt-2 z-20">
        <button
          onClick={handleStartOptimization}
          disabled={isSolving}
          className="w-full h-14 rounded-full bg-gradient-to-r from-primary-container to-inverse-primary text-on-primary-container font-headline-md text-headline-md flex items-center justify-center gap-space-xs shadow-[0_8px_24px_rgba(37,99,235,0.4)] active:scale-[0.98] transition-all disabled:opacity-80"
          id="start-vrp-btn"
        >
          {isSolving ? (
            <>
              <span className="material-symbols-outlined animate-spin text-[24px]">progress_activity</span>
              <span>Compilando Solver VRP...</span>
            </>
          ) : solverDone ? (
            <>
              <span className="material-symbols-outlined text-[24px]">done_all</span>
              <span>Matriz Despachada!</span>
            </>
          ) : (
            <>
              <span className="material-symbols-outlined text-[24px]">bolt</span>
              <span>Iniciar Otimização VRP</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};
