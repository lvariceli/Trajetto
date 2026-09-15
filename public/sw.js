/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Service worker do Trajetto Driver.
 *
 * O objetivo é simples: o app tem que abrir no elevador do prédio, no subsolo
 * do galpão e na rua sem 4G. Por isso o shell fica em cache, os comprovantes já
 * baixados ficam disponíveis, e a API nunca é servida do cache — dados de
 * dinheiro e de entrega vêm do servidor ou do cache local do próprio app, que
 * sabe dizer que está desatualizado.
 */

const VERSION = 'trajetto-v1';
const SHELL_CACHE = `${VERSION}-shell`;
const ASSET_CACHE = `${VERSION}-assets`;
const MEDIA_CACHE = `${VERSION}-media`;

/** Arquivos mínimos para a primeira tela renderizar offline. */
const SHELL_URLS = ['/', '/index.html', '/manifest.webmanifest', '/icons/icon-192.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((cache) => cache.addAll(SHELL_URLS))
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => !key.startsWith(VERSION)).map((key) => caches.delete(key)))
      )
      .then(() => self.clients.claim())
  );
});

const isApiRequest = (url) => url.pathname.startsWith('/api');
const isMediaRequest = (url) => url.pathname.startsWith('/uploads');

/** Cache-first: bom para bundles com hash no nome e para comprovantes. */
const cacheFirst = async (request, cacheName) => {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  if (cached) return cached;

  const response = await fetch(request);
  if (response.ok) cache.put(request, response.clone());
  return response;
};

/** Network-first com queda para o cache: usado na navegação do app. */
const networkFirst = async (request, cacheName, fallbackUrl) => {
  const cache = await caches.open(cacheName);
  try {
    const response = await fetch(request);
    if (response.ok) cache.put(request, response.clone());
    return response;
  } catch (err) {
    const cached = await cache.match(request);
    if (cached) return cached;
    if (fallbackUrl) {
      const fallback = await cache.match(fallbackUrl);
      if (fallback) return fallback;
    }
    throw err;
  }
};

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // A API fica fora do cache: o app já mantém o próprio snapshot offline e
  // precisa saber quando está falando com o servidor de verdade.
  if (isApiRequest(url)) return;

  if (request.mode === 'navigate') {
    event.respondWith(networkFirst(request, SHELL_CACHE, '/index.html'));
    return;
  }

  if (isMediaRequest(url)) {
    event.respondWith(cacheFirst(request, MEDIA_CACHE));
    return;
  }

  if (['style', 'script', 'font', 'image'].includes(request.destination)) {
    event.respondWith(cacheFirst(request, ASSET_CACHE));
  }
});

// Permite ao app forçar a ativação de uma nova versão sem esperar o reload.
self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
});
