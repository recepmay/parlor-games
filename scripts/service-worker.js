/*
 * The offline worker. `build-offline-worker.mjs` copies it into the built site and fills in the two
 * constants below, so every build is a new version of it.
 *
 *  - Pages and their data come from the network when there is one, so a new version of the site shows
 *    at once, and from the copy on the device when there is none.
 *  - Files with a fingerprint in their name never change, so the copy is used first.
 */
const VERSION = '__VERSION__';
const FILES = /* __FILES__ */ { all: [], shell: [] };

const CACHE_NAME = 'bentolino-files';
/** Not a file: it is in the cache when every game was saved. */
const SAVED_ALL_MARK = 'saved-all-games';
const NETWORK_TIMEOUT_MILLISECONDS = 4000;
const SAVES_AT_ONCE = 6;

const scope = new URL(self.registration.scope);
const toAddress = (file) => new URL(file, scope).href;

/** A file is saved under its address without the part after `?`, which only tells requests apart. */
function keyOf(request) {
  const url = new URL(request.url);
  return url.origin + url.pathname;
}

async function saveFile(cache, file) {
  const address = toAddress(file);
  if (await cache.match(address)) return;
  // The browser's own cache can still hold the page of the version before.
  const cacheMode = file.startsWith('_next/static/') ? 'default' : 'reload';
  const response = await fetch(address, { cache: cacheMode });
  if (!response.ok) throw new Error(`${response.status} ${address}`);
  await cache.put(address, response);
}

async function saveShell() {
  const cache = await caches.open(CACHE_NAME);
  // The pages of the shell have no fingerprint, so an older copy has to be replaced.
  await Promise.all(
    FILES.shell
      .filter((file) => !file.startsWith('_next/'))
      .map((file) => cache.delete(toAddress(file)))
  );
  await Promise.all(FILES.shell.map((file) => saveFile(cache, file)));
}

/**
 * After an update: removes the files of the earlier version. Pages go as well, because an old page
 * asks for old files. Somebody who had saved every game gets the new version of all of them.
 */
async function moveToThisVersion() {
  const cache = await caches.open(CACHE_NAME);
  const kept = new Set([
    toAddress(SAVED_ALL_MARK),
    ...FILES.shell.map(toAddress),
    ...FILES.all.filter((file) => file.startsWith('_next/static/')).map(toAddress),
  ]);
  for (const request of await cache.keys()) {
    if (!kept.has(request.url)) await cache.delete(request);
  }
  // Not waited for: it can take a while, and the new version should not be held up by it.
  if (await cache.match(toAddress(SAVED_ALL_MARK))) void saveAll();
}

async function saveAll(port) {
  const cache = await caches.open(CACHE_NAME);
  const waiting = [...FILES.all];
  let savedCount = 0;
  let hasFailed = false;
  const work = async () => {
    for (let file = waiting.shift(); file !== undefined && !hasFailed; file = waiting.shift()) {
      try {
        await saveFile(cache, file);
        savedCount += 1;
        port?.postMessage({ savedCount, status: 'saving', totalCount: FILES.all.length });
      } catch {
        hasFailed = true;
      }
    }
  };
  await Promise.all(Array.from({ length: SAVES_AT_ONCE }, work));
  if (!hasFailed) await cache.put(toAddress(SAVED_ALL_MARK), new Response(''));
  port?.postMessage({
    savedCount,
    status: hasFailed ? 'failed' : 'done',
    totalCount: FILES.all.length,
  });
}

/** The network, but not longer than somebody would wait on a bad connection. */
function fetchInTime(request) {
  return fetch(request, { signal: AbortSignal.timeout(NETWORK_TIMEOUT_MILLISECONDS) });
}

async function answerPage(event) {
  const cache = await caches.open(CACHE_NAME);
  const key = keyOf(event.request);
  const saved = await cache.match(key);
  try {
    // Without a copy to fall back on, a slow answer is still better than none.
    const response = await (saved ? fetchInTime(event.request) : fetch(event.request));
    if (response.ok) event.waitUntil(cache.put(key, response.clone()));
    return response;
  } catch {
    if (saved) return saved;
    if (event.request.mode !== 'navigate') return Response.error();
    return (await cache.match(toAddress('offline/'))) ?? Response.error();
  }
}

async function answerFile(event) {
  const cache = await caches.open(CACHE_NAME);
  const key = keyOf(event.request);
  const saved = await cache.match(key);
  if (saved) return saved;
  const response = await fetch(event.request);
  if (response.ok) event.waitUntil(cache.put(key, response.clone()));
  return response;
}

self.addEventListener('install', (event) => {
  event.waitUntil(saveShell());
});

self.addEventListener('activate', (event) => {
  event.waitUntil(moveToThisVersion().then(() => self.clients.claim()));
});

self.addEventListener('message', (event) => {
  const [port] = event.ports;
  if (event.data?.kind === 'save-all' && port) event.waitUntil(saveAll(port));
});

/** An alert, such as "Your move", brings back the page it came from. */
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window' }).then((pages) => {
      const isPlaying = (page) => /\/(room|turns)\//.test(page.url);
      return (pages.find(isPlaying) ?? pages[0])?.focus();
    })
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  // Other sites, such as the one that introduces the players of a room, are none of its business.
  if (
    request.method !== 'GET' ||
    url.origin !== scope.origin ||
    !url.pathname.startsWith(scope.pathname)
  )
    return;
  const hasFingerprint = url.pathname.startsWith(`${scope.pathname}_next/static/`);
  event.respondWith(hasFingerprint ? answerFile(event) : answerPage(event));
});
