/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Indicador de sincronização.
 *
 * O entregador precisa saber, sem abrir menu nenhum, se a baixa que acabou de
 * dar já chegou ao servidor ou está guardada no celular esperando sinal.
 */

import React from 'react';

import { useDriverData } from '../state/DriverDataProvider';
import type { DriverSyncState } from '../types';

const STATE_STYLE: Record<
  DriverSyncState,
  { icon: string; label: string; className: string }
> = {
  online: {
    icon: 'cloud_done',
    label: 'Sincronizado',
    className: 'bg-secondary/15 text-secondary border-secondary/30',
  },
  sincronizando: {
    icon: 'cloud_sync',
    label: 'Enviando',
    className: 'bg-primary-container/20 text-primary border-primary/30',
  },
  offline: {
    icon: 'cloud_off',
    label: 'Offline',
    className: 'bg-tertiary/15 text-tertiary border-tertiary/30',
  },
  erro: {
    icon: 'error',
    label: 'Falha',
    className: 'bg-error/15 text-error border-error/30',
  },
};

export const DriverSyncBadge: React.FC<{ onPress?: () => void }> = ({ onPress }) => {
  const { syncState, pendingCount, refresh, lastError } = useDriverData();
  const style = STATE_STYLE[syncState];

  const label =
    pendingCount > 0 ? `${style.label} · ${pendingCount} pendente(s)` : style.label;

  return (
    <button
      onClick={onPress ?? (() => void refresh())}
      title={lastError ?? 'Tocar para sincronizar agora'}
      className={`min-h-[44px] px-3 rounded-full border font-label-md text-label-md flex items-center gap-1.5 active:scale-95 transition ${style.className}`}
    >
      <span
        className={`material-symbols-outlined text-[18px] ${
          syncState === 'sincronizando' ? 'animate-spin' : ''
        }`}
      >
        {style.icon}
      </span>
      <span className="hidden sm:inline">{label}</span>
      {pendingCount > 0 && <span className="sm:hidden">{pendingCount}</span>}
    </button>
  );
};
