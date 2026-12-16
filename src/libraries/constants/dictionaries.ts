import type { Content, Locale, Messages } from '@/types/i18n';

import { content } from '@/locales/en/content';
import ui from '@/locales/en/ui.json';

export const DEFAULT_LOCALE: Locale = 'en';

/** Register new languages here: one ui.json plus one content/ folder per locale. */
export const dictionaries: Record<Locale, { content: Content; messages: Messages }> = {
  en: { content, messages: ui },
};
