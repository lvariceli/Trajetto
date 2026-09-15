import React, { useState } from 'react';
import { ASSETS } from '../constants/assets';
import { AppMode, ActiveTab } from '../types';
import { DirectUrlShareModal } from './DirectUrlShareModal';

interface HeaderProps {
  currentHub: string;
  onSelectHub: (hub: string) => void;
  onNavigateTab: (tab: ActiveTab) => void;
  appMode?: AppMode;
  onSwitchMode?: (mode: AppMode) => void;
  /** Slot de ações à direita — usado pelo indicador de sincronização. */
  rightSlot?: React.ReactNode;
  /** Identidade do motorista, vinda do perfil salvo na API. */
  driverName?: string;
  driverVehicle?: string;
}

export const Header: React.FC<HeaderProps> = ({
  currentHub,
  onSelectHub,
  onNavigateTab,
  appMode = 'empresa',
  onSwitchMode,
  rightSlot,
  driverName,
  driverVehicle,
}) => {
  const [showHubDropdown, setShowHubDropdown] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);

  const hubs = [
    'CD São Paulo Central',
    'CD São Paulo Sul',
    'CD Campinas Logística',
    'CD Guarulhos Express',
  ];

  const notificationsEmpresa = [
    { id: 1, title: '2 Entregas Não Alocadas', desc: 'Pedidos #10041 e #10048 excedem janela', time: '10 min', unread: true, tab: 'cockpit-rotas' as ActiveTab },
    { id: 2, title: 'Van 01 iniciou rota', desc: 'Motorista Carlos Silva confirmou checklist', time: '25 min', unread: true, tab: 'cockpit-rotas' as ActiveTab },
    { id: 3, title: 'Matriz OSRM atualizada', desc: 'Latência média 14ms em São Paulo', time: '1h', unread: false, tab: 'dashboard' as ActiveTab },
  ];

  const notificationsDriver = [
    { id: 1, title: 'Nova Entrega Adicionada', desc: 'Parada #5 em Pinheiros inserida pelo CD', time: '5 min', unread: true, tab: 'driver-entregas' as ActiveTab },
    { id: 2, title: 'Comprovante Aceito', desc: 'Entrega #10041 aprovada pelo destinatário', time: '20 min', unread: false, tab: 'driver-financeiro' as ActiveTab },
    { id: 3, title: 'Repasse Disponível', desc: 'R$ 380,00 programados para PIX', time: '1h', unread: false, tab: 'driver-financeiro' as ActiveTab },
  ];

  const notifications = appMode === 'empresa' ? notificationsEmpresa : notificationsDriver;

  return (
    <header className="fixed top-0 inset-x-0 z-50 bg-surface/85 backdrop-blur-xl pt-safe shadow-[0_4px_20px_rgba(0,0,0,0.35)] border-b border-outline-variant/15">
      <div className="h-16 px-gutter-mobile flex items-center justify-between gap-space-xs max-w-5xl mx-auto w-full">
        {/* Brand & Mode info */}
        <div className="flex items-center gap-space-xs min-w-0 flex-1">
          <button 
            onClick={() => onNavigateTab(appMode === 'empresa' ? 'dashboard' : 'driver-inicio')}
            className="flex items-center shrink-0 hover:opacity-90 transition-opacity focus:outline-none"
            title="Ir para a tela inicial"
          >
            <img
              alt="Logotipo Trajetto"
              className="h-8 w-auto object-contain shrink-0"
              src={ASSETS.logo}
              onError={(e) => {
                (e.target as HTMLElement).style.display = 'none';
              }}
            />
          </button>

          <div className="flex flex-col min-w-0">
            <div className="flex items-center gap-1.5">
              <span 
                onClick={() => onNavigateTab(appMode === 'empresa' ? 'dashboard' : 'driver-inicio')}
                className={`font-headline-lg text-headline-lg tracking-tight truncate cursor-pointer ${
                  appMode === 'motorista' ? 'text-secondary' : 'text-primary-fixed'
                }`}
              >
                Trajetto
              </span>
              <span className={`font-label-sm text-label-sm px-1.5 py-0.5 rounded-full hidden sm:flex items-center gap-1 shrink-0 ${
                appMode === 'motorista'
                  ? 'bg-secondary/20 text-secondary font-bold'
                  : 'bg-primary/20 text-primary font-bold'
              }`}>
                <span className={`w-1.5 h-1.5 rounded-full ${appMode === 'motorista' ? 'bg-secondary' : 'bg-primary'} animate-pulse`}></span>
                {appMode === 'motorista' ? 'App Motorista' : 'Gestão Empresa'}
              </span>
            </div>

            {/* Hub Selector (Empresa) OR Driver Info (Motorista) */}
            {appMode === 'empresa' ? (
              <div className="relative">
                <button
                  onClick={() => setShowHubDropdown(!showHubDropdown)}
                  className="flex items-center gap-1 text-left min-w-0 group focus:outline-none"
                >
                  <span className="material-symbols-outlined text-outline text-[14px] shrink-0">warehouse</span>
                  <span className="font-label-sm text-label-sm text-on-surface-variant truncate group-hover:text-on-surface transition-colors">
                    {currentHub}
                  </span>
                  <span className="material-symbols-outlined text-outline text-[14px] shrink-0">expand_more</span>
                </button>

                {showHubDropdown && (
                  <div className="absolute top-full left-0 mt-1 w-64 bg-surface-container-high rounded-xl shadow-2xl p-1.5 border border-outline-variant/30 z-50 animate-in fade-in zoom-in-95">
                    <div className="px-2 py-1 text-label-sm text-on-surface-variant uppercase tracking-wider font-semibold">
                      Selecionar Centro de Distribuição
                    </div>
                    {hubs.map((hub) => (
                      <button
                        key={hub}
                        onClick={() => {
                          onSelectHub(hub);
                          setShowHubDropdown(false);
                        }}
                        className={`w-full text-left px-3 py-2 rounded-lg text-body-md transition-colors flex items-center justify-between ${
                          currentHub === hub
                            ? 'bg-primary-container text-on-primary-container font-semibold'
                            : 'text-on-surface hover:bg-surface-container-highest'
                        }`}
                      >
                        <span className="truncate">{hub}</span>
                        {currentHub === hub && (
                          <span className="material-symbols-outlined text-[18px]">check</span>
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div 
                onClick={() => onNavigateTab('driver-perfil')}
                className="flex items-center gap-1 text-left min-w-0 cursor-pointer text-on-surface-variant hover:text-on-surface"
              >
                <span className="material-symbols-outlined text-secondary text-[14px] shrink-0">local_shipping</span>
                <span className="font-label-sm text-label-sm text-on-surface-variant truncate">
                  {[driverName, driverVehicle].filter(Boolean).join(' • ') || 'Meu perfil e veículo'}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Central/Right: App Mode Switcher (Empresa vs Motorista) */}
        {onSwitchMode && (
          <div className="hidden sm:flex items-center p-0.5 rounded-xl bg-surface-container border border-outline-variant/25 shadow-inner shrink-0">
            <button
              onClick={() => onSwitchMode('empresa')}
              className={`flex items-center gap-1 px-2.5 sm:px-3 py-1.5 rounded-lg text-label-sm font-bold transition-all ${
                appMode === 'empresa'
                  ? 'bg-primary text-on-primary shadow-sm'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
              title="Mudar para Visão da Empresa (Gerar Rotas, Contratar e Monitorar)"
            >
              <span className="material-symbols-outlined text-[16px]">business</span>
              <span className="text-[12px] hidden xs:inline">Empresa</span>
            </button>
            <button
              onClick={() => onSwitchMode('motorista')}
              className={`flex items-center gap-1 px-2.5 sm:px-3 py-1.5 rounded-lg text-label-sm font-bold transition-all ${
                appMode === 'motorista'
                  ? 'bg-secondary text-on-secondary shadow-sm'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
              title="Mudar para Visão do Motorista (Criar Rota Própria, Entregas, Custos e Ganhos)"
            >
              <span className="material-symbols-outlined text-[16px]">local_shipping</span>
              <span className="text-[12px] hidden xs:inline">Motorista</span>
            </button>
          </div>
        )}

        {/* Right Actions: Share, Notifications & Profile */}
        <div className="flex items-center gap-1 sm:gap-space-xs shrink-0">
          {/* Direct Link / Share App Motorista button */}
          <button
            onClick={() => setShowShareModal(true)}
            className="w-9 h-9 sm:w-10 sm:h-10 rounded-full hidden sm:flex items-center justify-center bg-surface-container hover:bg-surface-container-high text-secondary hover:text-on-surface transition-colors active:scale-95"
            title="Acesso Direto ao App do Motorista (Link PWA)"
          >
            <span className="material-symbols-outlined text-[19px] sm:text-[20px]">share</span>
          </button>

          {/* Notifications button */}
          <div className="relative">
            <button
              aria-label="Notificações com alerta"
              onClick={() => setShowNotifications(!showNotifications)}
              className="relative w-9 h-9 sm:w-11 sm:h-11 rounded-full flex items-center justify-center bg-surface-container hover:bg-surface-container-high transition-colors text-on-surface-variant hover:text-on-surface active:scale-95"
            >
              <span className="material-symbols-outlined text-[20px] sm:text-[22px]">notifications</span>
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-error ring-2 ring-surface animate-ping"></span>
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-error ring-2 ring-surface"></span>
            </button>

            {showNotifications && (
              <div className="absolute right-0 top-full mt-2 w-80 bg-surface-container-high rounded-2xl shadow-2xl p-3 border border-outline-variant/30 z-50 animate-in fade-in zoom-in-95">
                <div className="flex items-center justify-between pb-2 border-b border-outline-variant/20 mb-2">
                  <div className="flex items-center gap-1.5">
                    <span className="font-headline-md text-headline-md text-on-surface">Notificações</span>
                    <span className="px-1.5 py-0.5 rounded-full bg-error/20 text-error font-label-sm text-label-sm font-bold">Alertas</span>
                  </div>
                  <button 
                    onClick={() => setShowNotifications(false)}
                    className="text-on-surface-variant hover:text-on-surface"
                  >
                    <span className="material-symbols-outlined text-[18px]">close</span>
                  </button>
                </div>
                <div className="flex flex-col gap-2">
                  {notifications.map((n) => (
                    <div
                      key={n.id}
                      onClick={() => {
                        setShowNotifications(false);
                        onNavigateTab(n.tab);
                      }}
                      className="p-2.5 rounded-xl bg-surface-container hover:bg-surface-container-highest transition-colors cursor-pointer text-left"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-label-lg text-label-lg text-on-surface font-semibold">{n.title}</span>
                        <span className="font-label-sm text-label-sm text-outline">{n.time}</span>
                      </div>
                      <p className="font-body-sm text-body-sm text-on-surface-variant mt-0.5">{n.desc}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {rightSlot}

          {/* User profile button */}
          <div className="relative">
            <button
              onClick={() => setShowProfile(!showProfile)}
              className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 hover:brightness-110 active:scale-95 transition-all shadow-md ${
                appMode === 'motorista' ? 'bg-secondary text-on-secondary' : 'bg-primary text-on-primary'
              }`}
              title={appMode === 'motorista' ? 'Perfil do Motorista' : 'Perfil Operacional'}
            >
              <span className="material-symbols-outlined text-[20px]">
                {appMode === 'motorista' ? 'badge' : 'person'}
              </span>
            </button>

            {showProfile && (
              <div className="absolute right-0 top-full mt-2 w-72 bg-surface-container-high rounded-2xl shadow-2xl p-3 border border-outline-variant/30 z-50">
                <div className="flex items-center gap-3 pb-3 border-b border-outline-variant/20 mb-2">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold font-headline-md ${
                    appMode === 'motorista' ? 'bg-secondary text-on-secondary' : 'bg-primary text-on-primary'
                  }`}>
                    {appMode === 'motorista' ? 'CS' : 'OP'}
                  </div>
                  <div className="flex flex-col min-w-0">
                    <span className="font-headline-md text-headline-md text-on-surface font-bold truncate">
                      {appMode === 'motorista' ? driverName ?? 'Motorista' : 'Gestão Operacional'}
                    </span>
                    <span className="font-body-sm text-body-sm text-on-surface-variant truncate">
                      {appMode === 'motorista' ? 'Motorista Autônomo / Parceiro' : 'despacho@rotasmart.com'}
                    </span>
                  </div>
                </div>

                <div className="flex flex-col gap-1">
                  {onSwitchMode && (
                    <button
                      onClick={() => {
                        setShowProfile(false);
                        onSwitchMode(appMode === 'empresa' ? 'motorista' : 'empresa');
                      }}
                      className="w-full text-left p-2 rounded-xl bg-secondary/15 text-secondary hover:bg-secondary/25 transition-colors flex items-center gap-2 font-bold"
                    >
                      <span className="material-symbols-outlined text-[18px]">
                        {appMode === 'empresa' ? 'local_shipping' : 'business'}
                      </span>
                      <span className="font-label-md text-label-md">
                        {appMode === 'empresa' ? 'Alternar p/ Visão do Motorista' : 'Alternar p/ Visão da Empresa'}
                      </span>
                    </button>
                  )}

                  {appMode === 'empresa' ? (
                    <>
                      <button
                        onClick={() => {
                          setShowProfile(false);
                          onNavigateTab('motoristas-custos');
                        }}
                        className="w-full text-left p-2 rounded-xl hover:bg-surface-container-highest transition-colors flex items-center gap-2 text-on-surface"
                      >
                        <span className="material-symbols-outlined text-[18px]">badge</span>
                        <span className="font-label-md text-label-md">Motoristas &amp; Custos</span>
                      </button>

                      <button
                        onClick={() => {
                          setShowProfile(false);
                          onNavigateTab('configuracoes');
                        }}
                        className="w-full text-left p-2 rounded-xl hover:bg-surface-container-highest transition-colors flex items-center gap-2 text-on-surface"
                      >
                        <span className="material-symbols-outlined text-[18px]">settings</span>
                        <span className="font-label-md text-label-md">Configurações do Sistema</span>
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        onClick={() => {
                          setShowProfile(false);
                          onNavigateTab('driver-perfil');
                        }}
                        className="w-full text-left p-2 rounded-xl hover:bg-surface-container-highest transition-colors flex items-center gap-2 text-on-surface"
                      >
                        <span className="material-symbols-outlined text-[18px]">person</span>
                        <span className="font-label-md text-label-md">Meu Cadastro &amp; Chave PIX</span>
                      </button>

                      <button
                        onClick={() => {
                          setShowProfile(false);
                          onNavigateTab('driver-financeiro');
                        }}
                        className="w-full text-left p-2 rounded-xl hover:bg-surface-container-highest transition-colors flex items-center gap-2 text-on-surface"
                      >
                        <span className="material-symbols-outlined text-[18px]">payments</span>
                        <span className="font-label-md text-label-md">Minhas Finanças</span>
                      </button>
                    </>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Direct URL Share Modal for Driver */}
      <DirectUrlShareModal
        isOpen={showShareModal}
        onClose={() => setShowShareModal(false)}
        currentMode={appMode}
      />
    </header>
  );
};

