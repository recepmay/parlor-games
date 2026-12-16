import type { Messages, TranslationKey, TranslationListKey, TranslationParams } from '@/types/i18n';

export interface Translator {
  /** Look up an array of strings (e.g. rule lists). */
  list: (key: TranslationListKey) => string[];
  /** Like `t`, but for optional strings: returns undefined instead of throwing when the key is absent. */
  maybe: (key: string) => string | undefined;
  /** Look up a string and fill `{placeholders}`. Keys are type-checked against ui.json. */
  t: (key: TranslationKey, params?: TranslationParams) => string;
}

export function createTranslator(messages: Messages): Translator {
  return {
    list(key) {
      const value = lookup(messages, key);
      if (!Array.isArray(value)) {
        if (process.env.NODE_ENV !== 'production')
          throw new Error(`Missing translation list: ${key}`);
        return [];
      }
      return value as string[];
    },
    maybe(key) {
      const value = lookup(messages, key);
      return typeof value === 'string' ? value : undefined;
    },
    t(key, params) {
      const value = lookup(messages, key);
      if (typeof value !== 'string') {
        // A missing key is a programmer error; surface it loudly in dev, degrade in prod.
        if (process.env.NODE_ENV !== 'production') throw new Error(`Missing translation: ${key}`);
        return key;
      }
      return interpolate(value, params);
    },
  };
}

export function interpolate(template: string, params?: TranslationParams): string {
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) => {
    const value = params[name];
    return value === undefined ? match : String(value);
  });
}

function lookup(messages: unknown, key: string): unknown {
  return key.split('.').reduce<unknown>((node, part) => {
    if (node && typeof node === 'object') return (node as Record<string, unknown>)[part];
    return undefined;
  }, messages);
}
