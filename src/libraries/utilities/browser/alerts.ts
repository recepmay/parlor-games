import { readStoredText, writeStoredText } from './stored-text';

/** Whether this device shows a notification when something happens while Bentolino is in the background. */
export const ALERTS_KEY = 'bentolino:alerts';
const SWITCHED_ON = 'on';

/** One alert takes the place of the one before it, so that they never pile up. */
const ALERT_TAG = 'bentolino';

export const canShowAlerts = (): boolean =>
  typeof window !== 'undefined' && 'Notification' in window;

/** The browser has the last word: somebody can take the permission back in its own settings. */
export const areAlertsOn = (): boolean =>
  canShowAlerts() &&
  Notification.permission === 'granted' &&
  readStoredText(ALERTS_KEY) === SWITCHED_ON;

/** Shows a message outside the page. Nothing happens for somebody who has not asked for alerts. */
export async function showAlert(message: string): Promise<void> {
  if (!areAlertsOn()) return;

  try {
    // Phones only show alerts that come from the service worker.
    const registration = await navigator.serviceWorker?.getRegistration();

    if (registration) {
      await registration.showNotification('Bentolino', { body: message, tag: ALERT_TAG });

      return;
    }

    const alert = new Notification('Bentolino', { body: message, tag: ALERT_TAG });
    alert.addEventListener('click', () => window.focus());
  } catch {
    // The title of the tab says the same, so nothing is lost.
  }
}

/** Turns alerts on or off. Resolves to false when the browser does not allow them. */
export async function switchAlerts(isOn: boolean): Promise<boolean> {
  if (!isOn) {
    writeStoredText(ALERTS_KEY, 'off');

    return true;
  }

  const isAllowed = (await Notification.requestPermission()) === 'granted';
  writeStoredText(ALERTS_KEY, isAllowed ? SWITCHED_ON : 'off');

  return isAllowed;
}
