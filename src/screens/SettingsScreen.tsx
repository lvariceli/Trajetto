import React, { useState } from 'react';
import { ActiveTab } from '../types';
import { ASSETS } from '../constants/assets';

interface SettingsScreenProps {
  onNavigate: (tab: ActiveTab) => void;
  currentHub: string;
}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({ onNavigate, currentHub }) => {
  const [osrmServer, setOsrmServer] = useState('https://router.project-osrm.org');
  const [geocoder, setGeocoder] = useState('Nominatim (OpenStreetMap)');
  const [autoRebalance, setAutoRebalance] = useState(true);
  const [allowOverweight, setAllowOverweight] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2500);
  };

  return (
    <div className="flex flex-col w-full px-gutter-mobile gap-space-md max-w-5xl mx-auto pb-32 pt-2">
      {/* Header */}
      <div className="flex items-center justify-between pt-space-xs">
        <div className="flex flex-col">
          <span className="font-label-sm text-label-sm text-outline uppercase tracking-wider">Sistema Operacional</span>
          <h1 className="font-headline-lg text-headline-lg text-on-surface font-bold">Configurações &amp; Parâmetros</h1>
        </div>
        <span className="px-2.5 py-1 rounded-full bg-secondary/15 text-secondary font-label-sm text-label-sm font-bold">
          v2.4 Pro
        </span>
      </div>

      {/* Screen Direct Navigation Hub */}
      <div className="p-space-md rounded-2xl bg-surface-container shadow-md border border-outline-variant/15 flex flex-col gap-space-xs">
        <div className="flex items-center gap-2 text-primary">
          <span className="material-symbols-outlined text-[20px]">layers</span>
          <h2 className="font-headline-md text-headline-md text-on-surface font-bold">Acesso Rápido a Telas</h2>
        </div>
        <p className="font-body-sm text-body-sm text-on-surface-variant">
          Navegue diretamente pelas 5 visões projetadas do RotaSmart:
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2">
          <button
            onClick={() => onNavigate('dashboard')}
            className="p-3 rounded-xl bg-surface-container-high hover:bg-surface-container-highest text-left transition-colors flex items-center justify-between border border-outline-variant/10"
          >
            <div className="flex items-center gap-2.5">
              <span className="material-symbols-outlined text-primary text-[20px]">dashboard</span>
              <div>
                <div className="font-label-lg text-label-lg text-on-surface font-bold">1. Cockpit do Dia</div>
                <div className="text-body-sm text-outline">Indicadores, bento cards e status</div>
              </div>
            </div>
            <span className="material-symbols-outlined text-outline text-[18px]">chevron_right</span>
          </button>

          <button
            onClick={() => onNavigate('importar-pedidos')}
            className="p-3 rounded-xl bg-surface-container-high hover:bg-surface-container-highest text-left transition-colors flex items-center justify-between border border-outline-variant/10"
          >
            <div className="flex items-center gap-2.5">
              <span className="material-symbols-outlined text-secondary text-[20px]">upload_file</span>
              <div>
                <div className="font-label-lg text-label-lg text-on-surface font-bold">2. Importar Entregas</div>
                <div className="text-body-sm text-outline">Excel/CSV, de/para e correção</div>
              </div>
            </div>
            <span className="material-symbols-outlined text-outline text-[18px]">chevron_right</span>
          </button>

          <button
            onClick={() => onNavigate('otimizar-vrp')}
            className="p-3 rounded-xl bg-surface-container-high hover:bg-surface-container-highest text-left transition-colors flex items-center justify-between border border-outline-variant/10"
          >
            <div className="flex items-center gap-2.5">
              <span className="material-symbols-outlined text-primary-fixed text-[20px]">tune</span>
              <div>
                <div className="font-label-lg text-label-lg text-on-surface font-bold">3. Configurar Roteirização VRP</div>
                <div className="text-body-sm text-outline">Frota, algoritmo e job queue</div>
              </div>
            </div>
            <span className="material-symbols-outlined text-outline text-[18px]">chevron_right</span>
          </button>

          <button
            onClick={() => onNavigate('cockpit-rotas')}
            className="p-3 rounded-xl bg-surface-container-high hover:bg-surface-container-highest text-left transition-colors flex items-center justify-between border border-outline-variant/10"
          >
            <div className="flex items-center gap-2.5">
              <span className="material-symbols-outlined text-secondary text-[20px]">alt_route</span>
              <div>
                <div className="font-label-lg text-label-lg text-on-surface font-bold">4. Cockpit de Rotas</div>
                <div className="text-body-sm text-outline">Mapa interativo, telemetria e paradas</div>
              </div>
            </div>
            <span className="material-symbols-outlined text-outline text-[18px]">chevron_right</span>
          </button>

          <button
            onClick={() => onNavigate('motoristas-custos')}
            className="p-3 rounded-xl bg-secondary/15 hover:bg-secondary/25 text-left transition-colors flex items-center justify-between border border-secondary/30 sm:col-span-2"
          >
            <div className="flex items-center gap-2.5">
              <span className="material-symbols-outlined text-secondary text-[22px]">badge</span>
              <div>
                <div className="font-label-lg text-label-lg text-secondary font-bold">Cadastro de Motoristas, Combustível &amp; Repasse</div>
                <div className="text-body-sm text-on-surface-variant">Cadastre condutores, tabela de diesel/gasolina e valores por entrega</div>
              </div>
            </div>
            <span className="material-symbols-outlined text-secondary text-[18px]">arrow_forward</span>
          </button>

          <button
            onClick={() => onNavigate('navegacao-ativa')}
            className="p-3 rounded-xl bg-primary-container/20 text-left transition-colors flex items-center justify-between border border-primary/30 sm:col-span-2"
          >
            <div className="flex items-center gap-2.5">
              <span className="material-symbols-outlined text-primary text-[20px]">navigation</span>
              <div>
                <div className="font-label-lg text-label-lg text-primary-fixed font-bold">5. Navegação Ativa (Motorista)</div>
                <div className="text-body-sm text-on-surface-variant">Próxima parada, mini mapa, Waze/Maps e baixa de entrega</div>
              </div>
            </div>
            <span className="material-symbols-outlined text-primary text-[18px]">arrow_forward</span>
          </button>
        </div>
      </div>

      {/* Engine & Integrations */}
      <div className="p-space-md rounded-2xl bg-surface-container shadow-md border border-outline-variant/15 flex flex-col gap-space-sm">
        <div className="flex items-center gap-2 text-tertiary">
          <span className="material-symbols-outlined text-[20px]">hub</span>
          <h2 className="font-headline-md text-headline-md text-on-surface font-bold">Motor Heurístico &amp; OSRM</h2>
        </div>

        <div className="space-y-3">
          <div>
            <label className="font-label-sm text-label-sm text-on-surface-variant block mb-1">Servidor de Roteamento OSRM</label>
            <input
              type="text"
              value={osrmServer}
              onChange={(e) => setOsrmServer(e.target.value)}
              className="w-full h-11 px-3 rounded-xl bg-surface-container-lowest text-on-surface font-body-md border border-outline-variant/20 focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>

          <div>
            <label className="font-label-sm text-label-sm text-on-surface-variant block mb-1">Serviço de Geocodificação</label>
            <input
              type="text"
              value={geocoder}
              onChange={(e) => setGeocoder(e.target.value)}
              className="w-full h-11 px-3 rounded-xl bg-surface-container-lowest text-on-surface font-body-md border border-outline-variant/20 focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>

          <div className="flex items-center justify-between p-3 rounded-xl bg-surface-container-high">
            <div>
              <div className="font-label-md text-label-md text-on-surface font-semibold">Balanceamento Automático</div>
              <div className="font-body-sm text-body-sm text-outline">Divide remessas proporcionais à capacidade de carga</div>
            </div>
            <button
              onClick={() => setAutoRebalance(!autoRebalance)}
              className={`relative inline-flex h-7 w-12 rounded-full transition-colors ${autoRebalance ? 'bg-secondary-container' : 'bg-surface-container-highest'}`}
            >
              <span className={`inline-block h-5 w-5 rounded-full shadow mt-1 ml-0.5 transition-transform ${autoRebalance ? 'translate-x-6 bg-on-secondary-container' : 'translate-x-1 bg-outline'}`} />
            </button>
          </div>

          <div className="flex items-center justify-between p-3 rounded-xl bg-surface-container-high">
            <div>
              <div className="font-label-md text-label-md text-on-surface font-semibold">Tolerância de Sobrecarga (5%)</div>
              <div className="font-body-sm text-body-sm text-outline">Permite flexibilização em janelas prioritárias</div>
            </div>
            <button
              onClick={() => setAllowOverweight(!allowOverweight)}
              className={`relative inline-flex h-7 w-12 rounded-full transition-colors ${allowOverweight ? 'bg-secondary-container' : 'bg-surface-container-highest'}`}
            >
              <span className={`inline-block h-5 w-5 rounded-full shadow mt-1 ml-0.5 transition-transform ${allowOverweight ? 'translate-x-6 bg-on-secondary-container' : 'translate-x-1 bg-outline'}`} />
            </button>
          </div>
        </div>

        <button
          onClick={() => showToast('Parâmetros da malha salvos com sucesso!')}
          className="w-full h-12 mt-2 rounded-xl bg-primary text-on-primary font-headline-md text-headline-md font-bold active:scale-[0.98] transition-transform"
        >
          Salvar Parâmetros
        </button>
      </div>

      {/* Asset Information Card */}
      <div className="p-space-md rounded-2xl bg-surface-container shadow-md border border-outline-variant/15 flex flex-col gap-2">
        <div className="font-label-md text-label-md text-on-surface font-bold flex items-center gap-1.5">
          <span className="material-symbols-outlined text-[18px] text-primary">image</span>
          <span>Assets e Links Diretos Ativos</span>
        </div>
        <p className="font-body-sm text-body-sm text-on-surface-variant">
          As imagens do HTML original (logotipo oficial RotaSmart, mapa de calor logístico e mini mapa do motorista) estão integradas com links diretos e fallbacks nativos.
        </p>
        <div className="flex items-center gap-2 pt-1 text-label-sm text-outline truncate">
          <img src={ASSETS.logo} alt="Logo" className="h-5 w-auto" />
          <span className="truncate">CDN Google Usercontent - Alta Disponibilidade</span>
        </div>
      </div>

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-24 inset-x-4 mx-auto max-w-sm p-3 rounded-xl bg-secondary-container text-on-secondary-container shadow-2xl flex items-center gap-2 z-50 animate-in fade-in">
          <span className="material-symbols-outlined text-[20px]">check</span>
          <span className="font-label-md text-label-md font-bold">{toast}</span>
        </div>
      )}
    </div>
  );
};
