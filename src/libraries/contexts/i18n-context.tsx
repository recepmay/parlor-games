'use client';

import { createContext, type ReactNode, useContext, useMemo } from 'react';

import type { Locale } from '@/types/i18n';

import { DEFAULT_LOCALE, dictionaries } from '@/libraries/constants/dictionaries';
import { createTranslator, type Translator } from '@/libraries/utilities/text/translate';

interface I18nValue extends Translator {
  locale: Locale;
}

const I18nContext = createContext<I18nValue | null>(null);

export function I18nProvider({
  children,
  locale = DEFAULT_LOCALE,
}: {
  children: ReactNode;
  locale?: Locale;
}) {
  const value = useMemo<I18nValue>(() => {
    const dictionary = dictionaries[locale];

    return { locale, ...createTranslator(dictionary.messages) };
  }, [locale]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

/** The version for the active language of something a game keeps per language, such as its questions. */
export function useLocalized<Value>(versions: Readonly<Record<Locale, Value>>): Value {
  return versions[useI18n().locale];
}

/** `const { t, list } = useT()` */
export function useT(): Translator & { locale: Locale } {
  const { list, locale, maybe, t } = useI18n();

  return { list, locale, maybe, t };
}

function useI18n(): I18nValue {
  const value = useContext(I18nContext);
  if (!value) throw new Error('useT/useContent must be used inside <I18nProvider>');

  return value;
}
