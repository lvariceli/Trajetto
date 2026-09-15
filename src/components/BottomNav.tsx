import React from 'react';
import { ActiveTab, AppMode } from '../types';

interface BottomNavProps {
  currentTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  appMode?: AppMode;
}

export const BottomNav: React.FC<BottomNavProps> = ({ currentTab, onSelectTab, appMode = 'empresa' }) => {
  if (appMode === 'motorista') {
    // As cinco frentes do dia do entregador. Alvo de toque de 56px de altura
    // para acerto com o celular no suporte, em movimento e com luva.
    const driverTabs: Array<{ tab: ActiveTab; icon: string; label: string; title: string }> = [
      { tab: 'driver-rotas', icon: 'add_road', label: 'Rotas', title: 'Minhas rotas e planejamento' },
      { tab: 'driver-entregas', icon: 'checklist', label: 'Entregas', title: 'Execução e baixa de entregas' },
      { tab: 'driver-financeiro', icon: 'account_balance_wallet', label: 'Financeiro', title: 'Diária, despesas e fechamento' },
      { tab: 'driver-custos', icon: 'build', label: 'Veículo', title: 'Custo operacional do veículo' },
      { tab: 'driver-perfil', icon: 'person', label: 'Perfil', title: 'Perfil, veículo e chave PIX' },
    ];

    return (
      <nav className="fixed bottom-0 inset-x-0 z-40 pb-safe bg-surface-container-low/95 backdrop-blur-xl shadow-[0_-8px_30px_rgba(0,0,0,0.5)] border-t border-secondary/20">
        <div className="flex justify-between items-stretch gap-1 px-2 max-w-xl mx-auto">
          {driverTabs.map(({ tab, icon, label, title }) => {
            const isActive = currentTab === tab;
            return (
              <button
                key={tab}
                onClick={() => onSelectTab(tab)}
                aria-current={isActive ? 'page' : undefined}
                title={title}
                className={`flex-1 flex flex-col items-center justify-center gap-0.5 min-w-[56px] min-h-[56px] py-2 rounded-2xl transition-all active:scale-95 ${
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

