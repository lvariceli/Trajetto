import React from 'react';
import { ActiveTab, AppMode } from '../types';

interface BottomNavProps {
  currentTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  appMode?: AppMode;
}

export const BottomNav: React.FC<BottomNavProps> = ({ currentTab, onSelectTab, appMode = 'empresa' }) => {
  if (appMode === 'motorista') {
    return (
      <nav className="fixed bottom-0 inset-x-0 z-50 pb-safe bg-surface-container-low/95 backdrop-blur-xl shadow-[0_-8px_30px_rgba(0,0,0,0.5)] border-t border-secondary/20">
        <div className="flex justify-between items-center h-20 px-2 max-w-xl mx-auto overflow-x-auto no-scrollbar">
          {/* Driver Tab 1: Cadastrar Rotas */}
          <button
            onClick={() => onSelectTab('driver-rotas')}
            aria-current={currentTab === 'driver-rotas' ? 'page' : undefined}
            className={`flex flex-col items-center justify-center gap-0.5 min-w-[50px] py-1 transition-all ${
              currentTab === 'driver-rotas'
                ? 'text-secondary font-bold'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
            title="Cadastrar e Selecionar Rotas"
          >
            <span className="material-symbols-outlined text-[22px]">add_road</span>
            <span className="font-label-sm text-[11px] leading-tight">Rotas</span>
          </button>

          {/* Driver Tab 2: Roteirização de Trajeto & Mapa */}
          <button
            onClick={() => onSelectTab('driver-trajeto')}
            aria-current={currentTab === 'driver-trajeto' ? 'page' : undefined}
            className={`flex flex-col items-center justify-center gap-0.5 min-w-[52px] py-1 transition-all ${
              currentTab === 'driver-trajeto'
                ? 'text-secondary font-bold'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
            title="Roteirização de Trajeto e Mapa Otimizado"
          >
            <span className="material-symbols-outlined text-[22px]">alt_route</span>
            <span className="font-label-sm text-[11px] leading-tight">Trajeto</span>
          </button>

          {/* Driver Tab 3: Entregas em Campo */}
          <button
            onClick={() => onSelectTab('driver-entregas')}
            aria-current={currentTab === 'driver-entregas' ? 'page' : undefined}
            className={`flex flex-col items-center justify-center gap-0.5 min-w-[50px] py-1 transition-all ${
              currentTab === 'driver-entregas'
                ? 'text-secondary font-bold'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
            title="Execução e Baixa de Entregas"
          >
            <span className="material-symbols-outlined text-[22px]">checklist</span>
            <span className="font-label-sm text-[11px] leading-tight">Entregas</span>
          </button>

          {/* Driver Tab 4: Financeiro */}
          <button
            onClick={() => onSelectTab('driver-financeiro')}
            aria-current={currentTab === 'driver-financeiro' ? 'page' : undefined}
            className={`flex flex-col items-center justify-center gap-0.5 min-w-[52px] py-1 transition-all ${
              currentTab === 'driver-financeiro'
                ? 'text-secondary font-bold'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
            title="Gestão Financeira: Custos e Recebimentos"
          >
            <span className="material-symbols-outlined text-[22px]">account_balance_wallet</span>
            <span className="font-label-sm text-[11px] leading-tight">Financeiro</span>
          </button>

          {/* Driver Tab 5: Eficiência */}
          <button
            onClick={() => onSelectTab('driver-eficiencia')}
            aria-current={currentTab === 'driver-eficiencia' ? 'page' : undefined}
            className={`flex flex-col items-center justify-center gap-0.5 min-w-[50px] py-1 transition-all ${
              currentTab === 'driver-eficiencia'
                ? 'text-secondary font-bold'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
            title="Eficiência, Cubagem e Rentabilidade"
          >
            <span className="material-symbols-outlined text-[22px]">monitoring</span>
            <span className="font-label-sm text-[11px] leading-tight">Eficiência</span>
          </button>

          {/* Driver Tab 6: Meu Perfil / PIX */}
          <button
            onClick={() => onSelectTab('driver-perfil')}
            aria-current={currentTab === 'driver-perfil' ? 'page' : undefined}
            className={`flex flex-col items-center justify-center gap-0.5 min-w-[48px] py-1 transition-all ${
              currentTab === 'driver-perfil'
                ? 'text-secondary font-bold'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
            title="Meu Perfil & PIX"
          >
            <span className="material-symbols-outlined text-[22px]">person</span>
            <span className="font-label-sm text-[11px] leading-tight">Perfil</span>
          </button>
        </div>
      </nav>
    );
  }

  return (
    <nav className="fixed bottom-0 inset-x-0 z-50 pb-safe bg-surface-container-low/95 backdrop-blur-xl shadow-[0_-8px_30px_rgba(0,0,0,0.5)] border-t border-outline-variant/15">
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

