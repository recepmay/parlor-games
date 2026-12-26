/** Told to the page itself, because the browser only tells other tabs when storage changes. */
export const STORED_TEXT_EVENT = 'bentolino:stored-text-changed';

/** What is kept under a key, or an empty text when there is nothing or storage is blocked. */
export function readStoredText(key: string): string {
  try {
    return window.localStorage.getItem(key) ?? '';
  } catch {
    return '';
  }
}

export function writeStoredText(key: string, text: string) {
  try {
    window.localStorage.setItem(key, text);
  } catch {
    // Private mode or a full disk: it only lasts for this visit.
  }

  window.dispatchEvent(new Event(STORED_TEXT_EVENT));
}
