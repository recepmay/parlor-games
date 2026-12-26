import type { Locale } from '@/types/i18n';

import { DEFAULT_LOCALE, dictionaries } from '@/libraries/constants/dictionaries';
import { createTranslator } from '@/libraries/utilities/text/translate';

export function getTranslator(locale: Locale = DEFAULT_LOCALE) {
  return createTranslator(dictionaries[locale].messages);
}
