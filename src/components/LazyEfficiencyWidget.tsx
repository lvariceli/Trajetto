/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Carregamento sob demanda do painel de gráficos.
 *
 * O Recharts responde por mais de 400 KB do bundle. Como a maioria das aberturas
 * do app vai direto para a rota do dia, o painel só é baixado quando o motorista
 * abre a aba de eficiência — o que economiza dados do plano dele.
 */

import React, { Suspense, lazy } from 'react';

const Widget = lazy(() =>
  import('./DriverEfficiencyUtilizationWidget').then((m) => ({
    default: m.DriverEfficiencyUtilizationWidget,
  }))
);

type WidgetProps = React.ComponentProps<typeof Widget>;

export const LazyEfficiencyWidget: React.FC<WidgetProps> = (props) => (
  <Suspense
    fallback={
      <div className="rounded-3xl bg-surface-container-low border border-outline-variant/20 p-8 flex flex-col items-center gap-2">
        <span className="material-symbols-outlined text-[26px] text-primary animate-spin">
          progress_activity
        </span>
        <span className="font-body-sm text-body-sm text-on-surface-variant">
          Carregando painel de eficiência…
        </span>
      </div>
    }
  >
    <Widget {...props} />
  </Suspense>
);
