/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Cabeçalho da visão do motorista: injeta no `Header` genérico a identidade
 * vinda do perfil salvo na API e o indicador de sincronização.
 */

import React from 'react';

import { useDriverData } from '../state/DriverDataProvider';
import { DriverSyncBadge } from './DriverSyncBadge';
import { Header } from './Header';
import type { ActiveTab, AppMode } from '../types';

interface DriverHeaderProps {
  currentHub: string;
  onSelectHub: (hub: string) => void;
  onNavigateTab: (tab: ActiveTab) => void;
  onSwitchMode?: (mode: AppMode) => void;
}

export const DriverHeader: React.FC<DriverHeaderProps> = (props) => {
  const { profile } = useDriverData();
  const vehicle = [profile.vehicleModel, profile.plate ? `(${profile.plate})` : null]
    .filter(Boolean)
    .join(' ');

  return (
    <Header
      {...props}
      appMode="motorista"
      driverName={profile.name}
      driverVehicle={vehicle}
      rightSlot={<DriverSyncBadge />}
    />
  );
};
