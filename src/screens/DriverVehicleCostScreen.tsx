/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Custo Operacional do Veículo.
 *
 * Responde a pergunta que decide se vale a pena aceitar uma rota: quanto custa
 * cada quilômetro rodado quando se soma manutenção, combustível, pneu e a
 * depreciação que ninguém sente até a hora de vender o veículo.
 */

import React, { useEffect, useMemo, useState } from 'react';

import { fetchVehicleCostSummary } from '../api/driverApi';
import { useDriverData } from '../state/DriverDataProvider';
import type { ActiveTab, DriverVehicleCostSummary, DriverVehicleMaintenance } from '../types';

interface DriverVehicleCostScreenProps {
  onNavigate: (tab: ActiveTab) => void;
}

const brl = (value: number): string =>
  value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

const km = (value: number): string => `${value.toLocaleString('pt-BR')} km`;

const MAINTENANCE_OPTIONS: Array<{ value: DriverVehicleMaintenance['type']; label: string; icon: string }> = [
  { value: 'troca_oleo', label: 'Troca de óleo', icon: 'oil_barrel' },
  { value: 'pneus', label: 'Pneus', icon: 'tire_repair' },
  { value: 'freios', label: 'Freios', icon: 'disc_full' },
  { value: 'revisao', label: 'Revisão', icon: 'build' },
  { value: 'filtros', label: 'Filtros', icon: 'filter_alt' },
  { value: 'correia', label: 'Correia', icon: 'cyclone' },
  { value: 'seguro', label: 'Seguro', icon: 'shield' },
  { value: 'ipva_licenciamento', label: 'IPVA / Licenciamento', icon: 'receipt_long' },
  { value: 'outros', label: 'Outros', icon: 'more_horiz' },
];

const STATUS_STYLE: Record<
  string,
  { label: string; chip: string; bar: string }
> = {
  em_dia: {
    label: 'Em dia',
    chip: 'bg-secondary/15 text-secondary border-secondary/30',
    bar: 'bg-secondary',
  },
  proximo: {
    label: 'Próximo',
    chip: 'bg-tertiary/15 text-tertiary border-tertiary/30',
    bar: 'bg-tertiary',
  },
  vencido: {
    label: 'Vencido',
    chip: 'bg-error/15 text-error border-error/30',
    bar: 'bg-error',
  },
  sem_registro: {
    label: 'Sem registro',
    chip: 'bg-surface-container-high text-on-surface-variant border-outline-variant/40',
    bar: 'bg-outline-variant',
  },
};

export const DriverVehicleCostScreen: React.FC<DriverVehicleCostScreenProps> = ({ onNavigate }) => {
  const { profile, maintenances, addMaintenance, removeMaintenance, syncState } = useDriverData();

  const [summary, setSummary] = useState<DriverVehicleCostSummary | null>(null);
  const [tab, setTab] = useState<'apuracao' | 'preventiva' | 'historico'>('apuracao');
  const [showForm, setShowForm] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const [formType, setFormType] = useState<DriverVehicleMaintenance['type']>('troca_oleo');
  const [formDescription, setFormDescription] = useState('');
  const [formAmount, setFormAmount] = useState(0);
  const [formOdometer, setFormOdometer] = useState(profile.odometerKm ?? 0);
  const [formInterval, setFormInterval] = useState(10000);
  const [formWorkshop, setFormWorkshop] = useState('');
  const [formDate, setFormDate] = useState(() => new Date().toISOString().slice(0, 10));

  const showToast = (message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(null), 3000);
  };

  // A apuração é calculada no servidor para bater com o fechamento financeiro.
  useEffect(() => {
    let cancelled = false;
    fetchVehicleCostSummary()
      .then(({ summary: result }) => {
        if (!cancelled) setSummary(result);
      })
      .catch(() => {
        if (!cancelled) setSummary(null);
      });
    return () => {
      cancelled = true;
    };
  }, [maintenances, profile.odometerKm, syncState]);

  const composition = useMemo(() => {
    if (!summary) return [];
    const parts = [
      { label: 'Combustível', value: summary.fuelCostPerKm, color: 'bg-tertiary' },
      { label: 'Manutenção', value: summary.maintenanceCostPerKm, color: 'bg-primary-container' },
      { label: 'Pneus', value: summary.tireWearCostPerKm, color: 'bg-secondary-container' },
      { label: 'Depreciação', value: summary.depreciationPerKm, color: 'bg-error-container' },
    ];
    const total = parts.reduce((acc, p) => acc + p.value, 0) || 1;
    return parts.map((p) => ({ ...p, percent: Math.round((p.value / total) * 100) }));
  }, [summary]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!formDescription.trim() || formAmount <= 0) {
      showToast('Informe a descrição e o valor da manutenção.');
      return;
    }
    await addMaintenance({
      type: formType,
      description: formDescription.trim(),
      amount: formAmount,
      odometerKm: formOdometer,
      intervalKm: formInterval > 0 ? formInterval : undefined,
      workshop: formWorkshop.trim() || undefined,
      date: formDate,
    });
    setShowForm(false);
    setFormDescription('');
    setFormAmount(0);
    setFormWorkshop('');
    showToast('Manutenção registrada e custo por km recalculado.');
  };

  const history = useMemo(
    () => [...maintenances].sort((a, b) => b.date.localeCompare(a.date)),
    [maintenances]
  );

  const totalSpent = useMemo(
    () => maintenances.reduce((acc, m) => acc + m.amount, 0),
    [maintenances]
  );

  return (
    <div className="flex-1 pb-28 pt-3 px-gutter-mobile max-w-3xl mx-auto w-full flex flex-col gap-space-md">
      {toast && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 bg-inverse-surface text-inverse-on-surface px-4 py-2.5 rounded-full shadow-2xl font-label-md text-label-md flex items-center gap-2 border border-outline-variant/30">
          <span className="material-symbols-outlined text-secondary text-[20px]">check_circle</span>
          {toast}
        </div>
      )}

      <header className="flex items-start justify-between gap-3">
        <div>
          <h1 className="font-headline-lg text-headline-lg text-on-surface">Custo do Veículo</h1>
          <p className="font-body-sm text-body-sm text-on-surface-variant">
            {profile.vehicleModel} · {profile.plate} · {km(profile.odometerKm ?? 0)}
          </p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="min-h-[44px] px-4 rounded-full bg-primary-container text-on-primary-container font-label-lg text-label-lg flex items-center gap-1.5 active:scale-95 transition"
        >
          <span className="material-symbols-outlined text-[20px]">add</span>
          Lançar
        </button>
      </header>

      <div className="flex gap-1 p-1 bg-surface-container-low rounded-2xl">
        {(
          [
            ['apuracao', 'Apuração'],
            ['preventiva', 'Preventiva'],
            ['historico', 'Histórico'],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            onClick={() => setTab(value)}
            className={`flex-1 min-h-[44px] rounded-xl font-label-lg text-label-lg transition ${
              tab === value
                ? 'bg-surface-container-high text-on-surface'
                : 'text-on-surface-variant'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* ------------------------------ Apuração ------------------------------ */}
      {tab === 'apuracao' && (
        <section className="flex flex-col gap-space-md">
          <div className="rounded-3xl bg-surface-container-low border border-outline-variant/20 p-5">
            <p className="font-label-md text-label-md text-on-surface-variant uppercase">
              Custo real por quilômetro
            </p>
            <p className="font-display-lg text-display-lg text-secondary mt-1">
              {summary ? brl(summary.totalCostPerKm) : '—'}
              <span className="font-body-md text-body-md text-on-surface-variant"> /km</span>
            </p>
            <p className="font-body-sm text-body-sm text-on-surface-variant mt-1">
              Abaixo deste valor por km, a rota paga menos do que custa rodar.
            </p>

            <div className="mt-4 flex h-3 rounded-full overflow-hidden bg-surface-container">
              {composition.map((part) => (
                <div
                  key={part.label}
                  className={part.color}
                  style={{ width: `${part.percent}%` }}
                  title={`${part.label}: ${brl(part.value)}/km`}
                />
              ))}
            </div>
            <ul className="mt-3 grid grid-cols-2 gap-2">
              {composition.map((part) => (
                <li key={part.label} className="flex items-center gap-2">
                  <span className={`w-2.5 h-2.5 rounded-full ${part.color}`} />
                  <span className="font-body-sm text-body-sm text-on-surface-variant flex-1">
                    {part.label}
                  </span>
                  <span className="font-label-md text-label-md text-on-surface">
                    {brl(part.value)}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {[
              {
                label: 'Depreciação acumulada',
                value: summary ? brl(summary.depreciationAccumulatedBrl) : '—',
                hint: `Valor estimado hoje: ${summary ? brl(summary.estimatedVehicleValueBrl) : '—'}`,
                icon: 'trending_down',
              },
              {
                label: 'Manutenção total',
                value: brl(totalSpent),
                hint: `${maintenances.length} lançamento(s)`,
                icon: 'build',
              },
              {
                label: 'Combustível apurado',
                value: summary ? brl(summary.fuelTotalBrl) : '—',
                hint: `${summary ? brl(summary.fuelCostPerKm) : '—'} por km`,
                icon: 'local_gas_station',
              },
              {
                label: 'Km monitorados',
                value: summary ? km(summary.monitoredKm) : '—',
                hint: `Odômetro: ${km(profile.odometerKm ?? 0)}`,
                icon: 'speed',
              },
            ].map((card) => (
              <div
                key={card.label}
                className="rounded-2xl bg-surface-container-low border border-outline-variant/20 p-4"
              >
                <span className="material-symbols-outlined text-[20px] text-primary">
                  {card.icon}
                </span>
                <p className="font-label-sm text-label-sm text-on-surface-variant uppercase mt-1">
                  {card.label}
                </p>
                <p className="font-telemetry-num text-telemetry-num text-on-surface mt-0.5">
                  {card.value}
                </p>
                <p className="font-body-sm text-body-sm text-on-surface-variant mt-1">{card.hint}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ----------------------------- Preventiva ----------------------------- */}
      {tab === 'preventiva' && (
        <section className="flex flex-col gap-3">
          {(summary?.alerts ?? []).map((alert) => {
            const style = STATUS_STYLE[alert.status] ?? STATUS_STYLE.sem_registro;
            const progress =
              alert.remainingKm !== null && alert.nextDueKm !== null && alert.lastOdometerKm !== null
                ? Math.min(
                    100,
                    Math.max(
                      0,
                      ((alert.nextDueKm - alert.remainingKm - alert.lastOdometerKm) /
                        Math.max(1, alert.nextDueKm - alert.lastOdometerKm)) *
                        100
                    )
                  )
                : 0;

            return (
              <article
                key={alert.type}
                className="rounded-2xl bg-surface-container-low border border-outline-variant/20 p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-headline-md text-headline-md text-on-surface">
                    {alert.label}
                  </h2>
                  <span
                    className={`px-2.5 py-1 rounded-full border font-label-sm text-label-sm ${style.chip}`}
                  >
                    {style.label}
                  </span>
                </div>

                {alert.status === 'sem_registro' ? (
                  <p className="font-body-sm text-body-sm text-on-surface-variant mt-2">
                    Nenhum lançamento ainda — registre o último serviço para ativar o alerta.
                  </p>
                ) : (
                  <>
                    <div className="mt-3 h-2 rounded-full bg-surface-container overflow-hidden">
                      <div className={`h-full ${style.bar}`} style={{ width: `${progress}%` }} />
                    </div>
                    <div className="mt-2 flex justify-between font-body-sm text-body-sm text-on-surface-variant">
                      <span>Último: {km(alert.lastOdometerKm ?? 0)}</span>
                      <span>
                        {alert.remainingKm !== null && alert.remainingKm > 0
                          ? `Faltam ${km(alert.remainingKm)}`
                          : `Vencido há ${km(Math.abs(alert.remainingKm ?? 0))}`}
                      </span>
                    </div>
                    <p className="font-body-sm text-body-sm text-on-surface-variant mt-1">
                      Próximo em {km(alert.nextDueKm ?? 0)} · último custo{' '}
                      {brl(alert.lastAmount ?? 0)}
                    </p>
                  </>
                )}
              </article>
            );
          })}

          {!summary && (
            <p className="text-center font-body-md text-body-md text-on-surface-variant py-8">
              Calculando plano preventivo…
            </p>
          )}
        </section>
      )}

      {/* ------------------------------ Histórico ----------------------------- */}
      {tab === 'historico' && (
        <section className="flex flex-col gap-2">
          {history.length === 0 && (
            <p className="text-center font-body-md text-body-md text-on-surface-variant py-8">
              Nenhuma manutenção lançada ainda.
            </p>
          )}
          {history.map((item) => {
            const option = MAINTENANCE_OPTIONS.find((o) => o.value === item.type);
            return (
              <article
                key={item.id}
                className="rounded-2xl bg-surface-container-low border border-outline-variant/20 p-4 flex gap-3"
              >
                <span className="material-symbols-outlined text-[22px] text-primary mt-0.5">
                  {option?.icon ?? 'build'}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="font-label-lg text-label-lg text-on-surface truncate">
                    {item.description}
                  </p>
                  <p className="font-body-sm text-body-sm text-on-surface-variant">
                    {new Date(`${item.date}T12:00:00`).toLocaleDateString('pt-BR')} ·{' '}
                    {km(item.odometerKm)}
                    {item.workshop ? ` · ${item.workshop}` : ''}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-telemetry-num text-on-surface">{brl(item.amount)}</p>
                  <button
                    onClick={() => removeMaintenance(item.id)}
                    className="mt-1 min-h-[44px] px-2 text-error font-label-md text-label-md"
                    aria-label={`Excluir ${item.description}`}
                  >
                    Excluir
                  </button>
                </div>
              </article>
            );
          })}
        </section>
      )}

      {/* ------------------------------ Formulário ---------------------------- */}
      {showForm && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-end sm:items-center justify-center">
          <form
            onSubmit={handleSubmit}
            className="w-full sm:max-w-lg bg-surface-container rounded-t-3xl sm:rounded-3xl p-5 pb-safe max-h-[92vh] overflow-y-auto flex flex-col gap-3"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-headline-md text-headline-md text-on-surface">
                Lançar manutenção
              </h2>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="min-w-[44px] min-h-[44px] flex items-center justify-center text-on-surface-variant"
                aria-label="Fechar"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <label className="flex flex-col gap-1">
              <span className="font-label-md text-label-md text-on-surface-variant">Tipo</span>
              <select
                value={formType}
                onChange={(e) => setFormType(e.target.value as DriverVehicleMaintenance['type'])}
                className="min-h-[48px] rounded-xl bg-surface-container-high border border-outline-variant/30 px-3 text-on-surface"
              >
                {MAINTENANCE_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label-md text-label-md text-on-surface-variant">Descrição</span>
              <input
                value={formDescription}
                onChange={(e) => setFormDescription(e.target.value)}
                placeholder="Óleo 15W40 + filtros"
                className="min-h-[48px] rounded-xl bg-surface-container-high border border-outline-variant/30 px-3 text-on-surface"
              />
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="flex flex-col gap-1">
                <span className="font-label-md text-label-md text-on-surface-variant">
                  Valor (R$)
                </span>
                <input
                  type="number"
                  inputMode="decimal"
                  step="0.01"
                  value={formAmount || ''}
                  onChange={(e) => setFormAmount(Number(e.target.value))}
                  className="min-h-[48px] rounded-xl bg-surface-container-high border border-outline-variant/30 px-3 text-on-surface"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label-md text-label-md text-on-surface-variant">Data</span>
                <input
                  type="date"
                  value={formDate}
                  onChange={(e) => setFormDate(e.target.value)}
                  className="min-h-[48px] rounded-xl bg-surface-container-high border border-outline-variant/30 px-3 text-on-surface"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label-md text-label-md text-on-surface-variant">
                  Odômetro (km)
                </span>
                <input
                  type="number"
                  inputMode="numeric"
                  value={formOdometer || ''}
                  onChange={(e) => setFormOdometer(Number(e.target.value))}
                  className="min-h-[48px] rounded-xl bg-surface-container-high border border-outline-variant/30 px-3 text-on-surface"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label-md text-label-md text-on-surface-variant">
                  Intervalo (km)
                </span>
                <input
                  type="number"
                  inputMode="numeric"
                  value={formInterval || ''}
                  onChange={(e) => setFormInterval(Number(e.target.value))}
                  className="min-h-[48px] rounded-xl bg-surface-container-high border border-outline-variant/30 px-3 text-on-surface"
                />
              </label>
            </div>

            <label className="flex flex-col gap-1">
              <span className="font-label-md text-label-md text-on-surface-variant">Oficina</span>
              <input
                value={formWorkshop}
                onChange={(e) => setFormWorkshop(e.target.value)}
                placeholder="Opcional"
                className="min-h-[48px] rounded-xl bg-surface-container-high border border-outline-variant/30 px-3 text-on-surface"
              />
            </label>

            <button
              type="submit"
              className="min-h-[52px] rounded-2xl bg-secondary text-on-secondary font-label-lg text-label-lg active:scale-95 transition"
            >
              Salvar manutenção
            </button>
          </form>
        </div>
      )}

      <button
        onClick={() => onNavigate('driver-financeiro')}
        className="min-h-[48px] rounded-2xl border border-outline-variant/30 text-on-surface-variant font-label-lg text-label-lg"
      >
        Ver impacto no fechamento financeiro
      </button>
    </div>
  );
};
