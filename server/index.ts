/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Trajetto Driver — API HTTP.
 *
 * Em desenvolvimento roda sozinho na porta 8787 e o Vite faz proxy de `/api`.
 * Em produção este mesmo processo serve o build estático do app, de forma que o
 * PWA e a API compartilhem origem (sem CORS e com o service worker válido).
 */

import express from 'express';
import fs from 'node:fs';
import path from 'node:path';

import { DIST_DIR, JSON_BODY_LIMIT, PORT, UPLOADS_DIR } from './config.ts';
import { driverIdOf } from './lib/context.ts';
import { getWorkspace, resetWorkspace } from './lib/db.ts';
import { ApiError, asyncHandler, errorHandler } from './lib/http.ts';
import { nowIso } from './lib/ids.ts';
import { storeDataUrl } from './lib/uploads.ts';
import { analyticsRouter } from './routes/analytics.ts';
import { financeRouter } from './routes/finance.ts';
import { profileRouter } from './routes/profile.ts';
import { routesRouter } from './routes/routes.ts';
import { vehicleRouter } from './routes/vehicle.ts';
import { asBody, str } from './lib/http.ts';

export const app = express();

app.disable('x-powered-by');
app.use(express.json({ limit: JSON_BODY_LIMIT }));

// O app pode ser servido de outra origem durante o desenvolvimento mobile
// (celular acessando o IP da máquina), então liberamos CORS para a API.
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', req.header('origin') ?? '*');
  res.header('Access-Control-Allow-Headers', 'Content-Type, X-Trajetto-Driver');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }
  next();
});

/* ------------------------------ mídia de POD ------------------------------ */

fs.mkdirSync(UPLOADS_DIR, { recursive: true });
app.use(
  '/uploads',
  express.static(UPLOADS_DIR, {
    // Comprovante é imutável: pode ficar em cache agressivo no celular.
    maxAge: '365d',
    immutable: true,
  })
);

/* --------------------------------- API ------------------------------------ */

const api = express.Router();

api.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'trajetto-driver-api', time: nowIso() });
});

/**
 * Carga inicial do app em uma única chamada.
 * Em rede móvel instável, cada round-trip extra é um segundo de tela branca —
 * então o boot inteiro cabe aqui.
 */
api.get(
  '/bootstrap',
  asyncHandler(async (req, res) => {
    const workspace = await getWorkspace(driverIdOf(req));
    res.json({
      profile: workspace.profile,
      carriers: workspace.carriers,
      routes: workspace.routes,
      expenses: workspace.expenses,
      incomes: workspace.incomes,
      maintenances: workspace.maintenances,
      activeRouteId: workspace.activeRouteId,
      serverTime: nowIso(),
    });
  })
);

/** Upload avulso de mídia (foto de comprovante, assinatura, cupom fiscal). */
api.post(
  '/uploads',
  asyncHandler(async (req, res) => {
    const body = asBody(req.body);
    const dataUrl = str(body, 'dataUrl', { required: true, max: 12_000_000 }) as string;
    const kind = str(body, 'kind', { max: 12, fallback: 'pod' }) as string;
    const upload = await storeDataUrl(dataUrl, kind.replace(/[^a-z]/gi, '').slice(0, 8) || 'pod');
    res.status(201).json({ upload });
  })
);

/** Restaura os dados de demonstração do protótipo. */
api.post(
  '/reset',
  asyncHandler(async (req, res) => {
    const workspace = await resetWorkspace(driverIdOf(req));
    res.json({ ok: true, routes: workspace.routes.length });
  })
);

api.use(profileRouter);
api.use(routesRouter);
api.use(financeRouter);
api.use(vehicleRouter);
api.use(analyticsRouter);

app.use('/api/v1', api);
// Alias sem versão, para clientes antigos e testes manuais rápidos.
app.use('/api', api);

app.use('/api', (_req, _res, next) => {
  next(ApiError.notFound('Endpoint não encontrado nesta API.'));
});

/* ---------------------------- app estático (prod) -------------------------- */

if (fs.existsSync(DIST_DIR)) {
  app.use(
    express.static(DIST_DIR, {
      index: false,
      setHeaders: (res, filePath) => {
        // O service worker e o HTML precisam revalidar para o app atualizar.
        if (filePath.endsWith('sw.js') || filePath.endsWith('index.html')) {
          res.setHeader('Cache-Control', 'no-cache');
        }
      },
    })
  );

  // SPA fallback: qualquer rota do app devolve o index.
  app.get('*', (_req, res) => {
    res.sendFile(path.join(DIST_DIR, 'index.html'));
  });
}

app.use(errorHandler);

// Sob `vite build`/testes o módulo pode ser importado sem subir o servidor.
if (process.env.TRAJETTO_NO_LISTEN !== 'true') {
  app.listen(PORT, () => {
    console.log(`[trajetto] API do motorista em http://localhost:${PORT}/api/v1`);
    if (fs.existsSync(DIST_DIR)) {
      console.log(`[trajetto] App servido de ${DIST_DIR}`);
    }
  });
}
