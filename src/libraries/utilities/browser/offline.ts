import { BASE_PATH } from '@/libraries/constants/site-address';

/** What the service worker (`scripts/service-worker.js`) answers while it saves every file. */
export interface SaveProgress {
  savedCount: number;
  status: 'done' | 'failed' | 'saving';
  totalCount: number;
}

/** Whether the site is open in its own window, after being added to a home screen or installed. */
const isInstalled = (): boolean => window.matchMedia('(display-mode: standalone)').matches;

export const canWorkOffline = (): boolean =>
  typeof navigator !== 'undefined' && 'serviceWorker' in navigator;

/** Checks what the worker says, so that a worker of an older version cannot confuse the page. */
export function parseSaveProgress(value: unknown): null | SaveProgress {
  if (typeof value !== 'object' || value === null) return null;
  const { savedCount, status, totalCount } = value as Record<string, unknown>;
  if (typeof savedCount !== 'number' || typeof totalCount !== 'number') return null;

  return status === 'done' || status === 'failed' || status === 'saving'
    ? { savedCount, status, totalCount }
    : null;
}

/** Asks the worker to save every file of the site, and tells how far it is. */
export async function saveAllGames(onProgress: (progress: SaveProgress) => void): Promise<void> {
  const registration = await navigator.serviceWorker.ready;
  const channel = new MessageChannel();

  channel.port1.onmessage = (event: MessageEvent<unknown>) => {
    const progress = parseSaveProgress(event.data);
    if (!progress) return;
    onProgress(progress);
    if (progress.status !== 'saving') channel.port1.close();
  };

  registration.active?.postMessage({ kind: 'save-all' }, [channel.port2]);
}

/**
 * Starts the worker that lets the site open without internet. Somebody who installs the site expects
 * all of it to be there, so then every game is saved in the background.
 */
export async function startOfflineSupport(): Promise<void> {
  if (!canWorkOffline()) return;

  try {
    await navigator.serviceWorker.register(`${BASE_PATH}/service-worker.js`);
    if (isInstalled()) await saveAllGames(() => undefined);
  } catch {
    // Working offline is an extra. Without it the site is what it always was.
  }
}
