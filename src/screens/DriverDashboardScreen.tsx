/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Início — o resumo do dia do motorista.
 *
 * É a primeira tela ao abrir o app: onde ele está na jornada, quanto já rendeu
 * e qual é a próxima parada. Abaixo fica o arquivo de rotas, para consulta de
 * comprovantes e conferência com a transportadora.
 */

import React, { useMemo, useState } from 'react';

import { DriverRoutesArchiveView } from '../components/DriverRoutesArchiveView';
import { computeProfitability, routeProgress } from '../domain/calc';
import { useDriverData } from '../state/DriverDataProvider';
import type { ActiveTab } from '../types';

interface DriverDashboardScreenProps {
  onNavigate: (tab: ActiveTab) => void;
}

const brl = (value: number): string =>
  value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

export const DriverDashboardScreen: React.FC<DriverDashboardScreenProps> = ({ onNavigate }) => {
  const { routes, carriers, profile, currentRoute, selectRoute, activeRouteId, expenses } =
    useDriverData();
  const [section, setSection] = useState<'hoje' | 'historico'>('hoje');

  const progress = useMemo(
    () => (currentRoute ? routeProgress(currentRoute) : null),
    [currentRoute]
  );
  const profit = useMemo(
    () => (currentRoute ? computeProfitability(currentRoute, profile) : null),
    [currentRoute, profile]
  );

  const nextStop = useMemo(
    () =>
      currentRoute?.stops.find((s) => s.status === 'em_transito') ??
      currentRoute?.stops.find((s) => s.status === 'pendente'),
    [currentRoute]
  );

  const todayIso = new Date().toISOString().slice(0, 10);
  const todayExpenses = useMemo(
    () => expenses.filter((e) => e.date === todayIso).reduce((acc, e) => acc + e.amount, 0),
    [expenses, todayIso]
  );

  const openRoutes = useMemo(
    () => routes.filter((r) => r.status !== 'finalizada'),
    [routes]
  );

  return (
    <div className="flex-1 pb-28 pt-3 px-gutter-mobile max-w-3xl mx-auto w-full flex flex-col gap-space-md">
      <header>
        <h1 className="font-headline-lg text-headline-lg text-on-surface">
          Olá, {profile.name?.split(' ')[0] || 'motorista'}
        </h1>
        <p className="font-body-sm text-body-sm text-on-surface-variant">
          {currentRoute ? currentRoute.name : 'Nenhuma rota selecionada'}
        </p>
      </header>

      <div className="flex gap-1 p-1 bg-surface-container-low rounded-2xl">
        {(
          [
            ['hoje', 'Meu dia'],
            ['historico', 'Histórico & comprovantes'],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            onClick={() => setSection(value)}
            className={`flex-1 min-h-[44px] px-2 rounded-xl font-label-lg text-label-lg transition ${
              section === value
                ? 'bg-surface-container-high text-on-surface'
                : 'text-on-surface-variant'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {section === 'hoje' ? (
        <>
          {/* Progresso da jornada */}
          {currentRoute && progress && (
            <section className="rounded-3xl bg-surface-container-low border border-outline-variant/20 p-5 flex flex-col gap-3">
              <div className="flex items-baseline justify-between">
                <span className="font-label-md text-label-md text-on-surface-variant uppercase">
                  Progresso da jornada
                </span>
                <span className="font-display-sm text-display-sm text-secondary">
                  {progress.percent}%
                </span>
              </div>

              <div className="h-2.5 rounded-full bg-surface-container overflow-hidden">
                <div
                  className="h-full bg-secondary transition-all"
                  style={{ width: `${progress.percent}%` }}
                />
              </div>

              <div className="grid grid-cols-3 gap-2 text-center">
                {[
                  { label: 'Entregues', value: progress.delivered, tone: 'text-secondary' },
                  { label: 'Pendentes', value: progress.pending, tone: 'text-on-surface' },
                  { label: 'Insucessos', value: progress.failed, tone: 'text-error' },
                ].map((item) => (
                  <div key={item.label} className="rounded-2xl bg-surface-container p-3">
                    <p className={`font-telemetry-num text-telemetry-num ${item.tone}`}>
                      {item.value}
                    </p>
                    <p className="font-label-sm text-label-sm text-on-surface-variant uppercase">
                      {item.label}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Próxima parada — o atalho mais usado do dia */}
          {nextStop && (
            <button
              onClick={() => onNavigate('driver-entregas')}
              className="text-left rounded-3xl bg-primary-container/20 border border-primary/30 p-5 flex items-start gap-3 active:scale-[0.99] transition"
            >
              <span className="w-11 h-11 rounded-2xl bg-primary text-on-primary flex items-center justify-center font-bold shrink-0">
                #{nextStop.seq}
              </span>
              <span className="min-w-0 flex-1">
                <span className="font-label-sm text-label-sm text-primary uppercase block">
                  Próxima parada
                </span>
                <span className="font-headline-md text-headline-md text-on-surface block truncate">
                  {nextStop.clientName}
                </span>
                <span className="font-body-sm text-body-sm text-on-surface-variant block">
                  {nextStop.address}
                </span>
                <span className="font-body-sm text-body-sm text-secondary block mt-1">
                  {nextStop.window} · {brl(nextStop.expectedEarnings)}
                </span>
              </span>
              <span className="material-symbols-outlined text-on-surface-variant">
                chevron_right
              </span>
            </button>
          )}

          {/* Dinheiro do dia */}
          {profit && (
            <section className="grid grid-cols-2 gap-3">
              {[
                { label: 'Bruto previsto', value: brl(profit.grossEarnings), icon: 'trending_up', tone: 'text-on-surface' },
                { label: 'Custos da rota', value: brl(profit.totalCosts), icon: 'local_gas_station', tone: 'text-error' },
                { label: 'Líquido no bolso', value: brl(profit.netProfit), icon: 'savings', tone: 'text-secondary' },
                { label: 'Gastos lançados hoje', value: brl(todayExpenses), icon: 'receipt_long', tone: 'text-tertiary' },
              ].map((card) => (
                <div
                  key={card.label}
                  className="rounded-2xl bg-surface-container-low border border-outline-variant/20 p-4"
                >
                  <span className="material-symbols-outlined text-[20px] text-on-surface-variant">
                    {card.icon}
                  </span>
                  <p className="font-label-sm text-label-sm text-on-surface-variant uppercase mt-1">
                    {card.label}
                  </p>
                  <p className={`font-telemetry-num text-telemetry-num mt-0.5 ${card.tone}`}>
                    {card.value}
                  </p>
                </div>
              ))}
            </section>
          )}

          {/* Rotas abertas */}
          <section className="flex flex-col gap-2">
            <h2 className="font-label-md text-label-md text-on-surface-variant uppercase">
              Rotas abertas ({openRoutes.length})
            </h2>
            {openRoutes.length === 0 && (
              <p className="font-body-md text-body-md text-on-surface-variant py-4">
                Nenhuma rota aberta. Cadastre uma na aba Rotas.
              </p>
            )}
            {openRoutes.map((route) => {
              const p = routeProgress(route);
              const isActive = route.id === activeRouteId;
              return (
                <button
                  key={route.id}
                  onClick={() => selectRoute(route.id)}
                  className={`text-left rounded-2xl p-4 border flex items-center gap-3 transition ${
                    isActive
                      ? 'bg-secondary/10 border-secondary/40'
                      : 'bg-surface-container-low border-outline-variant/20'
                  }`}
                >
                  <span className="material-symbols-outlined text-[22px] text-on-surface-variant">
                    {route.status === 'em_andamento' ? 'local_shipping' : 'event_upcoming'}
                  </span>
                  <span className="flex-1 min-w-0">
                    <span className="font-label-lg text-label-lg text-on-surface block truncate">
                      {route.name}
                    </span>
                    <span className="font-body-sm text-body-sm text-on-surface-variant block">
                      {route.stops.length} paradas · {route.totalDistanceKm.toFixed(1)} km ·{' '}
                      {p.delivered}/{p.total} entregues
                    </span>
                  </span>
                  {isActive && (
                    <span className="font-label-sm text-label-sm text-secondary shrink-0">
                      Ativa
                    </span>
                  )}
                </button>
              );
            })}
          </section>

          {/* Atalhos para as demais frentes */}
          <section className="grid grid-cols-2 gap-3">
            {[
              { tab: 'driver-trajeto' as ActiveTab, icon: 'route', label: 'Ver trajeto' },
              { tab: 'driver-financeiro' as ActiveTab, icon: 'payments', label: 'Financeiro' },
              { tab: 'driver-eficiencia' as ActiveTab, icon: 'monitoring', label: 'Eficiência' },
              { tab: 'driver-custos' as ActiveTab, icon: 'build', label: 'Custo do veículo' },
            ].map((shortcut) => (
              <button
                key={shortcut.tab}
                onClick={() => onNavigate(shortcut.tab)}
                className="min-h-[56px] rounded-2xl bg-surface-container-low border border-outline-variant/20 px-4 flex items-center gap-2 text-on-surface active:scale-95 transition"
              >
                <span className="material-symbols-outlined text-[22px] text-primary">
                  {shortcut.icon}
                </span>
                <span className="font-label-lg text-label-lg">{shortcut.label}</span>
              </button>
            ))}
          </section>
        </>
      ) : (
        <DriverRoutesArchiveView
          routes={routes}
          carriers={carriers}
          onSelectRoute={(id) => {
            selectRoute(id);
            setSection('hoje');
          }}
          activeRouteId={activeRouteId ?? undefined}
          onOpenLiveExecution={() => onNavigate('driver-entregas')}
        />
      )}
    </div>
  );
};
