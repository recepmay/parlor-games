import type { Locale, Messages } from '@/types/i18n';

import ui from '@/locales/en/ui.json';

export const DEFAULT_LOCALE: Locale = 'en';

/**
 * Register new languages here, with their ui.json. The questions and word lists of the games are not
 * here but in `locales/<code>/content/`, imported by the game that uses them, because everything in
 * here is downloaded by every page.
 */
export const dictionaries: Record<Locale, { messages: Messages }> = {
  en: { messages: ui },
};
