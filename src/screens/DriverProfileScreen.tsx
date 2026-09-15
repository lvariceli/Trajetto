import React, { useState, useEffect } from 'react';
import { ActiveTab, AppMode, DriverProfileConfig } from '../types';
import { INITIAL_DRIVER_PROFILE } from '../constants/assets';

interface DriverProfileScreenProps {
  onNavigate: (tab: ActiveTab) => void;
  onSwitchMode?: (mode: AppMode) => void;
  /** Perfil persistido na API; ausente apenas em uso isolado da tela. */
  profile?: DriverProfileConfig;
  onSaveProfile?: (patch: Partial<DriverProfileConfig>) => Promise<void> | void;
}

export const DriverProfileScreen: React.FC<DriverProfileScreenProps> = ({
  onNavigate,
  onSwitchMode,
  profile: profileProp,
  onSaveProfile,
}) => {
  const [profile, setProfile] = useState<DriverProfileConfig>(
    () => profileProp ?? INITIAL_DRIVER_PROFILE
  );

  // O provider pode terminar de hidratar depois da primeira renderização.
  useEffect(() => {
    if (profileProp) setProfile(profileProp);
  }, [profileProp]);

  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSaveProfile?.(profile);
    showToast('Perfil, taxa fixa por entrega e parâmetros de custos atualizados com sucesso!');
  };

  return (
    <div className="flex-1 pb-24 pt-3 px-gutter-mobile max-w-3xl mx-auto w-full flex flex-col gap-space-md animate-in fade-in duration-200">
      {/* Toast */}
      {toastMessage && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 bg-inverse-surface text-inverse-on-surface px-4 py-2.5 rounded-full shadow-2xl font-label-md text-label-md flex items-center gap-2 border border-outline-variant/30 animate-in fade-in slide-in-from-top-4">
          <span className="material-symbols-outlined text-secondary text-[20px]">check_circle</span>
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header */}
      <div className="p-4 rounded-2xl bg-surface-container-high border border-outline-variant/20 shadow-md flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-full bg-secondary text-on-secondary flex items-center justify-center font-bold text-xl shadow-md">
            CS
          </div>
          <div>
            <h1 className="font-headline-lg font-bold text-on-surface">{profile.name}</h1>
            <p className="text-body-sm text-on-surface-variant">
              Condutor Parceiro • CNH {profile.cnhCategory} • {profile.plate} • Padrão: <strong>R$ {profile.defaultFeePerDelivery.toFixed(2)}/entrega</strong>
            </p>
          </div>
        </div>

        <button
          onClick={() => onSwitchMode?.('empresa')}
          className="px-3.5 py-2 rounded-xl bg-primary-container text-on-primary-container font-label-md font-bold text-body-sm flex items-center gap-1.5 hover:brightness-105 active:scale-95 transition-all"
          title="Alternar para a Visão da Empresa / Transportadora"
        >
          <span className="material-symbols-outlined text-[18px]">business</span>
          <span>Mudar p/ Visão Empresa</span>
        </button>
      </div>

      <form onSubmit={handleSave} className="flex flex-col gap-4">
        {/* Parametrização de Ganho Fixo por Entrega & Custos Operacionais */}
        <div className="p-4.5 rounded-2xl bg-gradient-to-r from-secondary-container/30 via-surface-container-high to-surface-container-high border border-secondary/35 shadow-md flex flex-col gap-3.5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="font-headline-md font-bold text-on-surface flex items-center gap-2">
                <span className="material-symbols-outlined text-secondary">request_quote</span>
                <span>Remuneração por Entrega &amp; Parâmetros de Custos</span>
              </h2>
              <p className="text-body-sm text-on-surface-variant mt-1">
                Configure quanto você ganha por entrega definida para que o aplicativo calcule automaticamente o ganho bruto e lucro líquido das suas rotas.
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-secondary/15 text-secondary font-bold text-label-sm shrink-0">
              Cálculo Automático
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
            <div className="p-3.5 rounded-xl bg-surface-container border border-secondary/30">
              <label className="text-label-sm font-bold text-secondary flex items-center justify-between mb-1">
                <span>Valor Fixo por Entrega (R$) *</span>
                <span className="text-[11px] text-on-surface-variant font-normal">por parada finalizada</span>
              </label>
              <div className="relative mt-1">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant font-bold text-body-sm">
                  R$
                </span>
                <input
                  type="number"
                  step="0.01"
                  inputMode="decimal"
                  min="0"
                  required
                  value={profile.defaultFeePerDelivery}
                  onChange={(e) => setProfile({ ...profile, defaultFeePerDelivery: Number(e.target.value) })}
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-surface-container-high border border-secondary/50 text-secondary font-bold text-headline-sm focus:outline-none focus:ring-2 focus:ring-secondary/40"
                />
              </div>
              <p className="text-[12px] text-on-surface-variant mt-1.5">
                Ex: Se fizer 15 entregas a R$ {profile.defaultFeePerDelivery.toFixed(2)}, você fatura <strong>R$ {(15 * profile.defaultFeePerDelivery).toFixed(2)}</strong> só de paradas.
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-surface-container border border-outline-variant/30">
              <label className="text-label-sm font-semibold text-on-surface flex items-center justify-between mb-1">
                <span>Diária Base / Saída Fixa (R$)</span>
                <span className="text-[11px] text-on-surface-variant font-normal">opcional</span>
              </label>
              <div className="relative mt-1">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant font-bold text-body-sm">
                  R$
                </span>
                <input
                  type="number"
                  step="0.01"
                  inputMode="decimal"
                  min="0"
                  value={profile.defaultDailyBase}
                  onChange={(e) => setProfile({ ...profile, defaultDailyBase: Number(e.target.value) })}
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-surface-container-high border border-outline-variant/30 text-on-surface font-bold text-headline-sm focus:outline-none focus:border-secondary"
                />
              </div>
              <p className="text-[12px] text-on-surface-variant mt-1.5">
                Valor fixo de saída acordado com a transportadora ou cliente.
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-surface-container border border-outline-variant/30">
              <label className="text-label-sm font-semibold text-on-surface flex items-center justify-between mb-1">
                <span>Preço do Combustível Referência (R$/L)</span>
                <span className="text-[11px] text-on-surface-variant font-normal">{profile.fuelType.toUpperCase()}</span>
              </label>
              <div className="relative mt-1">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant font-bold text-body-sm">
                  R$
                </span>
                <input
                  type="number"
                  step="0.01"
                  inputMode="decimal"
                  min="0"
                  value={profile.defaultFuelPrice}
                  onChange={(e) => setProfile({ ...profile, defaultFuelPrice: Number(e.target.value) })}
                  className="w-full pl-10 pr-3.5 py-2 rounded-xl bg-surface-container-high border border-outline-variant/30 text-on-surface font-semibold focus:outline-none focus:border-secondary"
                />
              </div>
              <p className="text-[12px] text-on-surface-variant mt-1.5">
                Usado para estimar o custo de combustível da rota: (km rodados ÷ km/l) × preço/L.
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-surface-container border border-outline-variant/30">
              <label className="text-label-sm font-semibold text-on-surface flex items-center justify-between mb-1">
                <span>Pedágios Estimados Padrão (R$)</span>
                <span className="text-[11px] text-on-surface-variant font-normal">por trajeto</span>
              </label>
              <div className="relative mt-1">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant font-bold text-body-sm">
                  R$
                </span>
                <input
                  type="number"
                  step="0.01"
                  inputMode="decimal"
                  min="0"
                  value={profile.defaultEstimatedTolls}
                  onChange={(e) => setProfile({ ...profile, defaultEstimatedTolls: Number(e.target.value) })}
                  className="w-full pl-10 pr-3.5 py-2 rounded-xl bg-surface-container-high border border-outline-variant/30 text-on-surface font-semibold focus:outline-none focus:border-secondary"
                />
              </div>
              <p className="text-[12px] text-on-surface-variant mt-1.5">
                Pode ser ajustado especificamente em cada rota que tiver praça de pedágio.
              </p>
            </div>
          </div>
        </div>

        {/* Dados Pessoais & CNH */}
        <div className="p-4 rounded-2xl bg-surface-container-high border border-outline-variant/15 shadow-sm flex flex-col gap-3.5">
          <h2 className="font-headline-md font-bold text-on-surface flex items-center gap-2">
            <span className="material-symbols-outlined text-secondary">badge</span>
            <span>Identificação do Motorista</span>
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-label-sm font-semibold text-on-surface block mb-1">Nome Completo</label>
              <input
                type="text"
                required
                value={profile.name}
                onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl bg-surface-container border border-outline-variant/30 text-on-surface focus:outline-none focus:border-secondary"
              />
            </div>

            <div>
              <label className="text-label-sm font-semibold text-on-surface block mb-1">CPF</label>
              <input
                type="text"
                required
                value={profile.cpf}
                onChange={(e) => setProfile({ ...profile, cpf: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl bg-surface-container border border-outline-variant/30 text-on-surface focus:outline-none focus:border-secondary"
              />
            </div>

            <div>
              <label className="text-label-sm font-semibold text-on-surface block mb-1">WhatsApp / Telefone</label>
              <input
                type="text"
                required
                value={profile.phone}
                onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl bg-surface-container border border-outline-variant/30 text-on-surface focus:outline-none focus:border-secondary"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-label-sm font-semibold text-on-surface block mb-1">Nº CNH</label>
                <input
                  type="text"
                  required
                  value={profile.cnh}
                  onChange={(e) => setProfile({ ...profile, cnh: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-surface-container border border-outline-variant/30 text-on-surface focus:outline-none focus:border-secondary text-body-sm"
                />
              </div>

              <div>
                <label className="text-label-sm font-semibold text-on-surface block mb-1">Categoria</label>
                <select
                  value={profile.cnhCategory}
                  onChange={(e) => setProfile({ ...profile, cnhCategory: e.target.value })}
                  className="w-full px-2.5 py-2 rounded-xl bg-surface-container border border-outline-variant/30 text-on-surface text-body-sm focus:outline-none focus:border-secondary"
                >
                  <option value="A">A (Moto)</option>
                  <option value="B">B (Carro/Furgão)</option>
                  <option value="C">C (Caminhão/VUC)</option>
                  <option value="D">D (Van Passageiros)</option>
                  <option value="E">E (Articulados)</option>
                  <option value="AB">AB (Moto e Carro)</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Veículo & Eficiência */}
        <div className="p-4 rounded-2xl bg-surface-container-high border border-outline-variant/15 shadow-sm flex flex-col gap-3.5">
          <h2 className="font-headline-md font-bold text-on-surface flex items-center gap-2">
            <span className="material-symbols-outlined text-primary">local_shipping</span>
            <span>Veículo de Trabalho &amp; Consumo</span>
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-label-sm font-semibold text-on-surface block mb-1">Modelo do Veículo</label>
              <input
                type="text"
                required
                value={profile.vehicleModel}
                onChange={(e) => setProfile({ ...profile, vehicleModel: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl bg-surface-container border border-outline-variant/30 text-on-surface focus:outline-none focus:border-secondary"
              />
            </div>

            <div>
              <label className="text-label-sm font-semibold text-on-surface block mb-1">Placa Mercosul</label>
              <input
                type="text"
                required
                value={profile.plate}
                onChange={(e) => setProfile({ ...profile, plate: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl bg-surface-container border border-outline-variant/30 text-on-surface focus:outline-none focus:border-secondary font-mono uppercase"
              />
            </div>

            <div>
              <label className="text-label-sm font-semibold text-on-surface block mb-1">Combustível Utilizado</label>
              <select
                value={profile.fuelType}
                onChange={(e) => setProfile({ ...profile, fuelType: e.target.value as any })}
                className="w-full px-3 py-2 rounded-xl bg-surface-container border border-outline-variant/30 text-on-surface focus:outline-none focus:border-secondary text-body-sm"
              >
                <option value="diesel">Diesel S10</option>
                <option value="gasolina">Gasolina Comum</option>
                <option value="etanol">Etanol Hidratado</option>
                <option value="gnv">GNV (Gás Natural)</option>
              </select>
            </div>

            <div>
              <label className="text-label-sm font-semibold text-on-surface block mb-1">Consumo Médio (km/litro)</label>
              <input
                type="number"
                step="0.01"
                inputMode="decimal"
                required
                value={profile.avgConsumption}
                onChange={(e) => setProfile({ ...profile, avgConsumption: Number(e.target.value) })}
                className="w-full px-3.5 py-2 rounded-xl bg-surface-container border border-outline-variant/30 text-on-surface focus:outline-none focus:border-secondary"
              />
            </div>
          </div>
        </div>

        {/* Dados Financeiros & PIX */}
        <div className="p-4 rounded-2xl bg-surface-container-high border border-outline-variant/15 shadow-sm flex flex-col gap-3.5">
          <h2 className="font-headline-md font-bold text-on-surface flex items-center gap-2">
            <span className="material-symbols-outlined text-secondary">payments</span>
            <span>Chave PIX para Recebimento de Repasse</span>
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-label-sm font-semibold text-on-surface block mb-1">Tipo de Chave PIX</label>
              <select
                value={profile.pixType}
                onChange={(e) => setProfile({ ...profile, pixType: e.target.value as any })}
                className="w-full px-3 py-2 rounded-xl bg-surface-container border border-outline-variant/30 text-on-surface focus:outline-none focus:border-secondary text-body-sm"
              >
                <option value="cpf">CPF</option>
                <option value="telefone">Telefone Celular</option>
                <option value="email">E-mail</option>
                <option value="aleatoria">Chave Aleatória (EVP)</option>
              </select>
            </div>

            <div>
              <label className="text-label-sm font-semibold text-secondary block mb-1">Chave PIX</label>
              <input
                type="text"
                required
                value={profile.pixKey}
                onChange={(e) => setProfile({ ...profile, pixKey: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl bg-surface-container border border-secondary/40 text-secondary font-mono font-bold focus:outline-none focus:border-secondary"
              />
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="submit"
            className="px-6 py-2.5 rounded-xl bg-secondary text-on-secondary font-bold text-body-sm shadow-md hover:brightness-105 active:scale-95 transition-all"
          >
            Salvar Parâmetros e Perfil
          </button>
        </div>
      </form>
    </div>
  );
};
