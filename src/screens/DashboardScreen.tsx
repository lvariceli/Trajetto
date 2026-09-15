import React, { useState } from 'react';
import { ActiveTab, RouteSummary } from '../types';

interface DashboardScreenProps {
  onNavigate: (tab: ActiveTab) => void;
  routes: RouteSummary[];
  onSelectRoute: (routeId: string) => void;
}

export const DashboardScreen: React.FC<DashboardScreenProps> = ({
  onNavigate,
  routes,
  onSelectRoute,
}) => {
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const handleDemoRefresh = () => {
    setIsRefreshing(true);
    setTimeout(() => {
      setIsRefreshing(false);
      setToastMessage('Dados de demonstração carregados com sucesso! 1.250 remessas');
      setTimeout(() => setToastMessage(null), 3000);
    }, 600);
  };

  return (
    <div className="flex flex-col w-full px-gutter-mobile space-y-space-md max-w-5xl mx-auto pb-28 pt-2">
      {/* Operational Status & Date Header */}
      <div className="flex items-center justify-between pt-space-xs">
        <div className="flex flex-col min-w-0">
          <div className="flex items-center gap-space-2xs text-on-surface-variant">
            <span className="material-symbols-outlined text-[16px] text-secondary">calendar_today</span>
            <span className="font-label-sm text-label-sm tracking-wider uppercase">Quarta-feira, 24 Outubro</span>
          </div>
          <div className="flex items-center gap-space-xs mt-0.5">
            <h1 className="font-headline-lg text-headline-lg text-on-surface font-bold">Cockpit do Dia</h1>
            <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-secondary/15 text-secondary font-label-sm text-label-sm font-semibold">
              Operação Estável
            </span>
          </div>
        </div>

        {/* Quick Demo Seed Action */}
        <button
          onClick={handleDemoRefresh}
          className="flex items-center gap-1.5 px-3 py-2 rounded-full bg-surface-container-high hover:bg-surface-container-highest text-primary font-label-sm text-label-sm transition-all active:scale-95 shadow-sm shrink-0 border border-outline-variant/20"
          id="btn-seed-demo"
        >
          <span className={`material-symbols-outlined text-[16px] ${isRefreshing ? 'animate-spin' : ''}`}>
            auto_fix_high
          </span>
          <span>Demo</span>
        </button>
      </div>

      {/* Simulation Banner */}
      <div className="relative overflow-hidden rounded-xl bg-surface-container-low p-space-md shadow-md flex items-center justify-between gap-space-sm border border-outline-variant/15">
        <div className="absolute -right-6 -bottom-6 w-24 h-24 rounded-full bg-primary/10 blur-xl pointer-events-none"></div>
        <div className="flex items-start gap-space-sm min-w-0">
          <div className="w-10 h-10 rounded-full bg-primary/15 text-primary flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[20px]">science</span>
          </div>
          <div className="flex flex-col min-w-0">
            <div className="font-headline-md text-headline-md text-on-surface font-semibold truncate">
              Ambiente de Simulação Ativo
            </div>
            <p className="font-body-sm text-body-sm text-on-surface-variant line-clamp-1">
              Atualize matrizes VRP e telemetria sintética com 1 clique.
            </p>
          </div>
        </div>
        <button
          onClick={handleDemoRefresh}
          className="h-10 px-3.5 rounded-full bg-primary-container text-on-primary-container font-label-md text-label-md flex items-center gap-1.5 shrink-0 shadow-sm hover:brightness-110 active:scale-95 transition-all"
        >
          <span className={`material-symbols-outlined text-[16px] ${isRefreshing ? 'animate-spin' : ''}`}>sync</span>
          <span>Recarregar</span>
        </button>
      </div>

      {/* Quick Action Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-space-xs">
        <button
          onClick={() => onNavigate('otimizar-vrp')}
          className="flex flex-col justify-between p-space-md rounded-xl bg-primary-container text-on-primary-container shadow-[0_8px_20px_-4px_rgba(37,99,235,0.4)] hover:brightness-105 active:scale-[0.98] transition-all min-h-[96px] text-left relative overflow-hidden group"
        >
          <div className="absolute -right-4 -bottom-4 w-16 h-16 rounded-full bg-white/10 group-hover:scale-125 transition-transform"></div>
          <div className="w-8 h-8 rounded-full bg-on-primary-container/20 flex items-center justify-center">
            <span className="material-symbols-outlined text-[20px] text-on-primary-container">bolt</span>
          </div>
          <div>
            <div className="font-headline-md text-headline-md font-bold leading-tight">Nova Rota</div>
            <div className="font-label-sm text-label-sm text-on-primary-container/80 mt-0.5">Otimização IA (VRP)</div>
          </div>
        </button>

        <button
          onClick={() => onNavigate('importar-pedidos')}
          className="flex flex-col justify-between p-space-md rounded-xl bg-surface-container hover:bg-surface-container-high text-on-surface shadow-md active:scale-[0.98] transition-all min-h-[96px] text-left border border-outline-variant/15"
        >
          <div className="w-8 h-8 rounded-full bg-surface-container-highest flex items-center justify-center text-secondary">
            <span className="material-symbols-outlined text-[20px]">upload_file</span>
          </div>
          <div>
            <div className="font-headline-md text-headline-md font-bold text-on-surface leading-tight">Importar Planilha</div>
            <div className="font-label-sm text-label-sm text-on-surface-variant mt-0.5">Formatos .xlsx, .csv</div>
          </div>
        </button>

        <button
          onClick={() => onNavigate('motoristas-custos')}
          className="flex flex-col justify-between p-space-md rounded-xl bg-surface-container hover:bg-surface-container-high text-on-surface shadow-md active:scale-[0.98] transition-all min-h-[96px] text-left border border-outline-variant/15"
        >
          <div className="w-8 h-8 rounded-full bg-surface-container-highest flex items-center justify-center text-primary-fixed">
            <span className="material-symbols-outlined text-[20px]">badge</span>
          </div>
          <div>
            <div className="font-headline-md text-headline-md font-bold text-on-surface leading-tight">Motoristas &amp; Custos</div>
            <div className="font-label-sm text-label-sm text-on-surface-variant mt-0.5">Combustível &amp; repasse</div>
          </div>
        </button>
      </div>

      {/* Field Indicators (Bento Grid) */}
      <div className="flex flex-col space-y-space-xs">
        <div className="flex items-center justify-between">
          <span className="font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant">Indicadores de Campo</span>
          <span className="font-label-sm text-label-sm text-secondary flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-secondary animate-pulse"></span> Tempo Real
          </span>
        </div>

        <div className="grid grid-cols-2 gap-space-xs">
          {/* Card 1: Entregas Hoje */}
          <div className="p-space-md rounded-xl bg-surface-container flex flex-col justify-between shadow-sm relative overflow-hidden border border-outline-variant/10">
            <div className="flex items-center justify-between text-on-surface-variant">
              <span className="font-label-sm text-label-sm">Entregas Hoje</span>
              <span className="material-symbols-outlined text-[18px] text-primary">local_shipping</span>
            </div>
            <div className="mt-2">
              <div className="font-telemetry-num text-telemetry-num text-on-surface font-extrabold tracking-tight">1.250</div>
              <div className="flex items-center gap-1 mt-1 text-secondary font-label-sm text-label-sm">
                <span className="material-symbols-outlined text-[14px]">trending_up</span>
                <span>+14.2% vs ontem</span>
              </div>
            </div>
          </div>

          {/* Card 2: Roteirizadas */}
          <div className="p-space-md rounded-xl bg-surface-container flex flex-col justify-between shadow-sm border border-outline-variant/10">
            <div className="flex items-center justify-between text-on-surface-variant">
              <span className="font-label-sm text-label-sm">Roteirizadas</span>
              <span className="material-symbols-outlined text-[18px] text-secondary">task_alt</span>
            </div>
            <div className="mt-2">
              <div className="font-telemetry-num text-telemetry-num text-on-surface font-extrabold tracking-tight">1.210</div>
              <div className="flex items-center gap-1.5 mt-1">
                <div className="flex-1 h-1.5 bg-surface-container-highest rounded-full overflow-hidden">
                  <div className="h-full bg-secondary rounded-full" style={{ width: '96.8%' }}></div>
                </div>
                <span className="font-label-sm text-label-sm text-secondary font-semibold">96.8%</span>
              </div>
            </div>
          </div>

          {/* Card 3: Em Fila / Prep */}
          <div className="p-space-md rounded-xl bg-surface-container flex flex-col justify-between shadow-sm border border-outline-variant/10">
            <div className="flex items-center justify-between text-on-surface-variant">
              <span className="font-label-sm text-label-sm">Em Fila / Prep</span>
              <span className="material-symbols-outlined text-[18px] text-tertiary">hourglass_top</span>
            </div>
            <div className="mt-2">
              <div className="font-telemetry-num text-telemetry-num text-tertiary font-extrabold tracking-tight">40</div>
              <span className="font-body-sm text-body-sm text-on-surface-variant">Despacho às 09:30</span>
            </div>
          </div>

          {/* Card 4: Não Alocadas */}
          <div 
            onClick={() => onNavigate('cockpit-rotas')}
            className="p-space-md rounded-xl bg-surface-container flex flex-col justify-between shadow-sm relative overflow-hidden border border-outline-variant/10 cursor-pointer hover:bg-surface-container-high transition-colors"
          >
            <div className="absolute top-0 right-0 w-12 h-12 bg-tertiary/10 rounded-bl-full pointer-events-none"></div>
            <div className="flex items-center justify-between text-tertiary">
              <span className="font-label-sm text-label-sm font-semibold">Não Alocadas</span>
              <span className="material-symbols-outlined text-[18px] text-tertiary animate-bounce">warning</span>
            </div>
            <div className="mt-2">
              <div className="font-telemetry-num text-telemetry-num text-tertiary font-extrabold tracking-tight">03</div>
              <span className="font-body-sm text-body-sm text-on-surface-variant line-clamp-1">Requer ajuste manual</span>
            </div>
          </div>

          {/* Card 5: Rotas / Veículos */}
          <div className="p-space-md rounded-xl bg-surface-container flex flex-col justify-between shadow-sm border border-outline-variant/10">
            <div className="flex items-center justify-between text-on-surface-variant">
              <span className="font-label-sm text-label-sm">Rotas / Veículos</span>
              <span className="material-symbols-outlined text-[18px] text-primary">minor_crash</span>
            </div>
            <div className="mt-2">
              <div className="flex items-baseline gap-1">
                <span className="font-telemetry-num text-telemetry-num text-on-surface font-extrabold">42</span>
                <span className="font-body-md text-body-md text-on-surface-variant">/ 38 ops</span>
              </div>
              <span className="font-body-sm text-body-sm text-secondary flex items-center gap-1 mt-1">
                <span className="w-1.5 h-1.5 rounded-full bg-secondary"></span> 4 em doca
              </span>
            </div>
          </div>

          {/* Card 6: KM & Tempo Est. */}
          <div className="p-space-md rounded-xl bg-surface-container flex flex-col justify-between shadow-sm border border-outline-variant/10">
            <div className="flex items-center justify-between text-on-surface-variant">
              <span className="font-label-sm text-label-sm">KM &amp; Tempo Est.</span>
              <span className="material-symbols-outlined text-[18px] text-outline">timelapse</span>
            </div>
            <div className="mt-2">
              <div className="font-headline-md text-headline-md text-on-surface font-extrabold tracking-tight">2.845 km</div>
              <span className="font-body-sm text-body-sm text-on-surface-variant">74h 20m alocadas</span>
            </div>
          </div>
        </div>
      </div>

      {/* Network Efficiency Chart */}
      <div className="p-space-md rounded-xl bg-surface-container-low shadow-sm flex flex-col space-y-space-xs border border-outline-variant/15">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-space-2xs">
            <span className="material-symbols-outlined text-[18px] text-primary">insights</span>
            <span className="font-headline-md text-headline-md font-bold text-on-surface">Eficiência da Malha</span>
          </div>
          <span className="font-label-sm text-label-sm text-secondary font-bold bg-secondary/15 px-2 py-0.5 rounded-full">-18.4% KM</span>
        </div>

        <div className="space-y-2 pt-1">
          <div>
            <div className="flex justify-between text-label-sm font-label-sm text-on-surface-variant mb-1">
              <span>Ocupação Volumétrica Média</span>
              <span className="text-on-surface font-semibold">84.2% (Meta 80%)</span>
            </div>
            <div className="h-2 w-full bg-surface-container-highest rounded-full overflow-hidden flex">
              <div className="h-full bg-primary rounded-full transition-all duration-700" style={{ width: '84.2%' }}></div>
            </div>
          </div>
          <div>
            <div className="flex justify-between text-label-sm font-label-sm text-on-surface-variant mb-1">
              <span>Economia de Trajeto vs. Rota Manual</span>
              <span className="text-secondary font-semibold">640 km poupados</span>
            </div>
            <div className="h-2 w-full bg-surface-container-highest rounded-full overflow-hidden flex">
              <div className="h-full bg-secondary rounded-full transition-all duration-700" style={{ width: '76%' }}></div>
            </div>
          </div>
        </div>
      </div>

      {/* Active Routes List */}
      <div className="flex flex-col space-y-space-xs pt-space-xs">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-space-2xs">
            <h2 className="font-headline-md text-headline-md font-bold text-on-surface">Rotas em Andamento</h2>
            <span className="w-5 h-5 rounded-full bg-surface-container-high text-on-surface font-label-sm text-label-sm flex items-center justify-center font-bold">
              3
            </span>
          </div>
          <button
            onClick={() => onNavigate('cockpit-rotas')}
            className="font-label-sm text-label-sm text-primary flex items-center gap-0.5 hover:underline"
          >
            Ver todas 42
            <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
          </button>
        </div>

        <div className="space-y-space-xs">
          {/* Rota 01 */}
          <div
            onClick={() => {
              onSelectRoute('route-01');
              onNavigate('cockpit-rotas');
            }}
            className="p-space-md rounded-xl bg-surface-container shadow-md flex flex-col space-y-space-xs border border-outline-variant/15 hover:border-primary/40 cursor-pointer transition-all active:scale-[0.99]"
          >
            <div className="flex items-start justify-between gap-space-xs">
              <div className="flex items-center gap-space-xs min-w-0">
                <div className="w-10 h-10 rounded-xl bg-primary-container/20 text-primary flex items-center justify-center font-telemetry-num text-headline-md font-extrabold shrink-0">
                  01
                </div>
                <div className="flex flex-col min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="font-headline-md text-headline-md font-bold text-on-surface truncate">Van 01</span>
                    <span className="font-label-sm text-label-sm text-on-surface-variant px-1.5 py-0.2 rounded bg-surface-container-highest">Sprinter</span>
                  </div>
                  <span className="font-body-sm text-body-sm text-on-surface-variant truncate">Motorista: Carlos Silveira</span>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-primary-container/20 text-primary font-label-sm text-label-sm font-semibold shrink-0 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse"></span>
                Em trânsito
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 py-1 bg-surface-container-low rounded-lg p-2 text-center">
              <div>
                <div className="font-label-sm text-label-sm text-on-surface-variant">Paradas</div>
                <div className="font-label-lg text-label-lg font-bold text-on-surface">32 un</div>
              </div>
              <div>
                <div className="font-label-sm text-label-sm text-on-surface-variant">Distância</div>
                <div className="font-label-lg text-label-lg font-bold text-on-surface">148 km</div>
              </div>
              <div>
                <div className="font-label-sm text-label-sm text-on-surface-variant">Ocupação</div>
                <div className="font-label-lg text-label-lg font-bold text-secondary">82.6%</div>
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex justify-between font-label-sm text-label-sm">
                <span className="text-on-surface-variant">Progresso da Viagem</span>
                <span className="text-on-surface font-semibold">18 / 32 entregues (56%)</span>
              </div>
              <div className="h-2 w-full bg-surface-container-highest rounded-full overflow-hidden flex">
                <div className="h-full bg-secondary rounded-full" style={{ width: '56.2%' }}></div>
              </div>
            </div>

            <div className="flex items-center justify-between pt-1 text-on-surface-variant text-body-sm font-body-sm">
              <span className="flex items-center gap-1 truncate">
                <span className="material-symbols-outlined text-[15px] text-outline">schedule</span>
                Próxima: Av. Paulista, 1240
              </span>
              <span className="text-primary font-semibold shrink-0">ETA 10:18</span>
            </div>
          </div>

          {/* Rota 02 */}
          <div
            onClick={() => {
              onSelectRoute('route-02');
              onNavigate('cockpit-rotas');
            }}
            className="p-space-md rounded-xl bg-surface-container shadow-md flex flex-col space-y-space-xs border border-outline-variant/15 hover:border-primary/40 cursor-pointer transition-all active:scale-[0.99]"
          >
            <div className="flex items-start justify-between gap-space-xs">
              <div className="flex items-center gap-space-xs min-w-0">
                <div className="w-10 h-10 rounded-xl bg-primary-container/20 text-primary flex items-center justify-center font-telemetry-num text-headline-md font-extrabold shrink-0">
                  02
                </div>
                <div className="flex flex-col min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="font-headline-md text-headline-md font-bold text-on-surface truncate">Van 02</span>
                    <span className="font-label-sm text-label-sm text-on-surface-variant px-1.5 py-0.2 rounded bg-surface-container-highest">Master</span>
                  </div>
                  <span className="font-body-sm text-body-sm text-on-surface-variant truncate">Motorista: Marcos Duarte</span>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-primary-container/20 text-primary font-label-sm text-label-sm font-semibold shrink-0 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse"></span>
                Em trânsito
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 py-1 bg-surface-container-low rounded-lg p-2 text-center">
              <div>
                <div className="font-label-sm text-label-sm text-on-surface-variant">Paradas</div>
                <div className="font-label-lg text-label-lg font-bold text-on-surface">28 un</div>
              </div>
              <div>
                <div className="font-label-sm text-label-sm text-on-surface-variant">Distância</div>
                <div className="font-label-lg text-label-lg font-bold text-on-surface">132 km</div>
              </div>
              <div>
                <div className="font-label-sm text-label-sm text-on-surface-variant">Ocupação</div>
                <div className="font-label-lg text-label-lg font-bold text-on-surface">75.0%</div>
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex justify-between font-label-sm text-label-sm">
                <span className="text-on-surface-variant">Progresso da Viagem</span>
                <span className="text-secondary font-semibold">22 / 28 entregues (78%)</span>
              </div>
              <div className="h-2 w-full bg-surface-container-highest rounded-full overflow-hidden flex">
                <div className="h-full bg-secondary rounded-full" style={{ width: '78.5%' }}></div>
              </div>
            </div>

            <div className="flex items-center justify-between pt-1 text-on-surface-variant text-body-sm font-body-sm">
              <span className="flex items-center gap-1 truncate">
                <span className="material-symbols-outlined text-[15px] text-outline">schedule</span>
                Próxima: Rua Augusta, 850
              </span>
              <span className="text-primary font-semibold shrink-0">ETA 10:05</span>
            </div>
          </div>

          {/* Rota 03 */}
          <div
            onClick={() => {
              onSelectRoute('route-03');
              onNavigate('navegacao-ativa');
            }}
            className="p-space-md rounded-xl bg-surface-container shadow-md flex flex-col space-y-space-xs border border-outline-variant/15 hover:border-tertiary/40 cursor-pointer transition-all active:scale-[0.99]"
          >
            <div className="flex items-start justify-between gap-space-xs">
              <div className="flex items-center gap-space-xs min-w-0">
                <div className="w-10 h-10 rounded-xl bg-tertiary/15 text-tertiary flex items-center justify-center font-telemetry-num text-headline-md font-extrabold shrink-0">
                  03
                </div>
                <div className="flex flex-col min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="font-headline-md text-headline-md font-bold text-on-surface truncate">VUC 01</span>
                    <span className="font-label-sm text-label-sm text-on-surface-variant px-1.5 py-0.2 rounded bg-surface-container-highest">Caminhão 3/4</span>
                  </div>
                  <span className="font-body-sm text-body-sm text-on-surface-variant truncate">Motorista: Robson Peixoto</span>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-tertiary/15 text-tertiary font-label-sm text-label-sm font-semibold shrink-0 flex items-center gap-1">
                <span className="material-symbols-outlined text-[14px]">departure_board</span>
                Saída 08:00
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 py-1 bg-surface-container-low rounded-lg p-2 text-center">
              <div>
                <div className="font-label-sm text-label-sm text-on-surface-variant">Paradas</div>
                <div className="font-label-lg text-label-lg font-bold text-on-surface">45 un</div>
              </div>
              <div>
                <div className="font-label-sm text-label-sm text-on-surface-variant">Distância</div>
                <div className="font-label-lg text-label-lg font-bold text-on-surface">195 km</div>
              </div>
              <div>
                <div className="font-label-sm text-label-sm text-on-surface-variant">Ocupação</div>
                <div className="font-label-lg text-label-lg font-bold text-secondary">91.0%</div>
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex justify-between font-label-sm text-label-sm">
                <span className="text-on-surface-variant">Status da Carga</span>
                <span className="text-tertiary font-semibold">Conferência finalizada (0/45)</span>
              </div>
              <div className="h-2 w-full bg-surface-container-highest rounded-full overflow-hidden flex">
                <div className="h-full bg-tertiary/40 rounded-full" style={{ width: '15%' }}></div>
              </div>
            </div>

            <div className="flex items-center justify-between pt-1 text-on-surface-variant text-body-sm font-body-sm">
              <span className="flex items-center gap-1 text-tertiary">
                <span className="material-symbols-outlined text-[15px]">lock_clock</span>
                Doca 04 liberada
              </span>
              <span className="text-on-surface-variant font-label-sm text-label-sm">Inicia em 15min</span>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Launch Driver Mode Float */}
      <div className="p-3 bg-surface-container-high/80 backdrop-blur-md rounded-2xl border border-outline-variant/20 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-full bg-secondary/15 text-secondary flex items-center justify-center">
            <span className="material-symbols-outlined text-[20px]">navigation</span>
          </div>
          <div>
            <div className="font-label-md text-label-md text-on-surface font-bold">Modo Direto ao Volante</div>
            <div className="font-body-sm text-body-sm text-on-surface-variant">Experiência tátil para motoristas em trânsito</div>
          </div>
        </div>
        <button
          onClick={() => onNavigate('navegacao-ativa')}
          className="px-3.5 py-2 rounded-full bg-secondary-container text-on-secondary-container font-label-sm text-label-sm font-bold active:scale-95 transition-transform shrink-0"
        >
          Abrir
        </button>
      </div>

      {/* Toast Feedback */}
      {toastMessage && (
        <div className="fixed bottom-24 inset-x-4 mx-auto max-w-sm p-3 rounded-xl bg-secondary-container text-on-secondary-container shadow-2xl flex items-center justify-between z-50 animate-in fade-in slide-in-from-bottom-4">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[20px]">check_circle</span>
            <span className="font-label-sm text-label-sm font-bold">{toastMessage}</span>
          </div>
        </div>
      )}
    </div>
  );
};
