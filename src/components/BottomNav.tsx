import React from 'react';
import { ActiveTab, AppMode } from '../types';

interface BottomNavProps {
  currentTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  appMode?: AppMode;
}

export const BottomNav: React.FC<BottomNavProps> = ({ currentTab, onSelectTab, appMode = 'empresa' }) => {
  if (appMode === 'motorista') {
    // Cada frente do trabalho tem o seu próprio ícone: o motorista não deve
    // precisar caçar o financeiro dentro da tela de rotas. São mais itens do
    // que cabem em 390px, então a barra rola na horizontal e a aba ativa é
    // trazida para a área visível automaticamente.
    const driverTabs: Array<{ tab: ActiveTab; icon: string; label: string; title: string }> = [
      { tab: 'driver-inicio', icon: 'space_dashboard', label: 'Início', title: 'Resumo do dia e histórico de rotas' },
      { tab: 'driver-rotas', icon: 'add_road', label: 'Rotas', title: 'Cadastrar e escolher a rota do dia' },
      { tab: 'driver-trajeto', icon: 'route', label: 'Trajeto', title: 'Roteirização, sequência otimizada e mapa' },
      { tab: 'driver-entregas', icon: 'checklist', label: 'Entregas', title: 'Execução e baixa com comprovante' },
      { tab: 'driver-financeiro', icon: 'payments', label: 'Financeiro', title: 'Diária, despesas e fechamento PIX' },
      { tab: 'driver-eficiencia', icon: 'monitoring', label: 'Eficiência', title: 'Cubagem, economia de km e rentabilidade' },
      { tab: 'driver-custos', icon: 'build', label: 'Veículo', title: 'Custo operacional e manutenção' },
      { tab: 'driver-perfil', icon: 'person', label: 'Perfil', title: 'Perfil, veículo e chave PIX' },
    ];

    return (
      <nav className="fixed bottom-0 inset-x-0 z-40 pb-safe bg-surface-container-low/95 backdrop-blur-xl shadow-[0_-8px_30px_rgba(0,0,0,0.5)] border-t border-secondary/20">
        <div className="flex items-stretch gap-1 px-2 max-w-3xl mx-auto overflow-x-auto no-scrollbar scroll-smooth">
          {driverTabs.map(({ tab, icon, label, title }) => {
            const isActive = currentTab === tab;
            return (
              <button
                key={tab}
                ref={(node) => {
                  if (isActive && node) {
                    node.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
                  }
                }}
                onClick={() => onSelectTab(tab)}
                aria-current={isActive ? 'page' : undefined}
                title={title}
                className={`flex flex-col items-center justify-center gap-0.5 shrink-0 min-w-[64px] min-h-[56px] px-1 py-2 rounded-2xl transition-all active:scale-95 ${
                  isActive
                    ? 'text-secondary font-bold bg-secondary/10'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                <span className="material-symbols-outlined text-[24px]">{icon}</span>
                <span className="font-label-sm text-[11px] leading-tight">{label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    );
  }

  return (
    <nav className="fixed bottom-0 inset-x-0 z-40 pb-safe bg-surface-container-low/95 backdrop-blur-xl shadow-[0_-8px_30px_rgba(0,0,0,0.5)] border-t border-outline-variant/15">
      <div className="flex justify-around items-center h-20 px-1 max-w-lg mx-auto">
        {/* Tab 1: Início */}
        <button
          onClick={() => onSelectTab('dashboard')}
          aria-current={currentTab === 'dashboard' ? 'page' : undefined}
          className={`flex flex-col items-center justify-center gap-0.5 min-w-[48px] h-14 transition-all ${
            currentTab === 'dashboard'
              ? 'text-primary-fixed font-bold'
              : 'text-on-surface-variant hover:text-on-surface'
          }`}
          title="Cockpit do Dia"
        >
          <span className="material-symbols-outlined text-[22px]">dashboard</span>
          <span className="font-label-sm text-[11px] leading-tight">Início</span>
        </button>

        {/* Tab 2: Importar */}
        <button
          onClick={() => onSelectTab('importar-pedidos')}
          aria-current={currentTab === 'importar-pedidos' ? 'page' : undefined}
          className={`flex flex-col items-center justify-center gap-0.5 min-w-[48px] h-14 transition-all ${
            currentTab === 'importar-pedidos'
              ? 'text-primary-fixed font-bold'
              : 'text-on-surface-variant hover:text-on-surface'
          }`}
          title="Importar Pedidos"
        >
          <span className="material-symbols-outlined text-[22px]">upload_file</span>
          <span className="font-label-sm text-[11px] leading-tight">Importar</span>
        </button>

        {/* Tab 3: Motoristas & Custos */}
        <button
          onClick={() => onSelectTab('motoristas-custos')}
          aria-current={currentTab === 'motoristas-custos' ? 'page' : undefined}
          className={`flex flex-col items-center justify-center gap-0.5 min-w-[52px] h-14 transition-all ${
            currentTab === 'motoristas-custos'
              ? 'text-secondary font-bold'
              : 'text-on-surface-variant hover:text-on-surface'
          }`}
          title="Cadastro de Motoristas & Custos"
        >
          <span className="material-symbols-outlined text-[22px]">badge</span>
          <span className="font-label-sm text-[11px] leading-tight text-center">Motoristas</span>
        </button>

        {/* Tab 4: Otimizar (Elevated center action) */}
        <button
          onClick={() => onSelectTab('otimizar-vrp')}
          aria-current={currentTab === 'otimizar-vrp' ? 'page' : undefined}
          className={`flex flex-col items-center justify-center gap-0.5 min-w-[48px] h-14 transition-all relative ${
            currentTab === 'otimizar-vrp' ? 'text-primary-fixed font-bold' : 'text-on-surface-variant hover:text-on-surface'
          }`}
          title="Roteirização Inteligente VRP"
        >
          <div
            className={`w-9 h-9 -mt-2 rounded-full flex items-center justify-center shadow-[0_4px_14px_rgba(37,99,235,0.4)] transition-transform active:scale-95 ${
              currentTab === 'otimizar-vrp'
                ? 'bg-primary text-on-primary ring-4 ring-primary/20'
                : 'bg-primary-container text-on-primary-container'
            }`}
          >
            <span className="material-symbols-outlined text-[20px]">tune</span>
          </div>
          <span className="font-label-sm text-[11px] leading-tight">Otimizar</span>
        </button>

        {/* Tab 5: Rotas */}
        <button
          onClick={() => onSelectTab('cockpit-rotas')}
          aria-current={currentTab === 'cockpit-rotas' ? 'page' : undefined}
          className={`flex flex-col items-center justify-center gap-0.5 min-w-[48px] h-14 transition-all ${
            currentTab === 'cockpit-rotas'
              ? 'text-primary-fixed font-bold'
              : 'text-on-surface-variant hover:text-on-surface'
          }`}
          title="Cockpit de Rotas"
        >
          <span className="material-symbols-outlined text-[22px]">alt_route</span>
          <span className="font-label-sm text-[11px] leading-tight">Rotas</span>
        </button>

        {/* Tab 6: Mais */}
        <button
          onClick={() => onSelectTab('configuracoes')}
          aria-current={currentTab === 'configuracoes' ? 'page' : undefined}
          className={`flex flex-col items-center justify-center gap-0.5 min-w-[48px] h-14 transition-all ${
            currentTab === 'configuracoes'
              ? 'text-primary-fixed font-bold'
              : 'text-on-surface-variant hover:text-on-surface'
          }`}
          title="Configurações e Parâmetros"
        >
          <span className="material-symbols-outlined text-[22px]">settings</span>
          <span className="font-label-sm text-[11px] leading-tight">Mais</span>
        </button>
      </div>
    </nav>
  );
};

