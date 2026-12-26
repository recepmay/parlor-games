import type { Messages, TranslationKey, TranslationListKey, TranslationParams } from '@/types/i18n';

export interface Translator {
  /** Look up an array of strings (e.g. rule lists). */
  list: (key: TranslationListKey) => string[];
  /** Like `t`, but for optional strings: returns undefined instead of throwing when the key is absent. */
  maybe: (key: string) => string | undefined;
  /**
   * Look up a string and fill `{placeholders}`. Keys are type-checked against ui.json.
   * `{name:win|wins}` picks the first form when `name` is "You", and the second for anybody else.
   * `{count:tile|tiles}` picks the first form when `count` is 1, and the second for any other number.
   */
  t: (key: TranslationKey, params?: TranslationParams) => string;
}

/** `{name}`, or `{name:win|wins}` for a word that depends on who `name` is or how many there are. */
const PLACEHOLDER = /\{(\w+)(?::([^|}]*)\|([^}]*))?\}/g;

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

      return interpolate(value, params, messages.common.you);
    },
  };
}

export function interpolate(
  template: string,
  params?: TranslationParams,
  secondPerson?: string
): string {
  if (!params) return template;

  return template.replace(
    PLACEHOLDER,
    (match, name: string, forYou?: string, forOthers?: string) => {
      const value = params[name];
      if (value === undefined) return match;
      if (forYou === undefined) return String(value);
      const isFirstForm = value === secondPerson || value === 1;

      return isFirstForm ? forYou : (forOthers ?? '');
    }
  );
}

function lookup(messages: unknown, key: string): unknown {
  return key.split('.').reduce<unknown>((node, part) => {
    if (node && typeof node === 'object') return (node as Record<string, unknown>)[part];

    return undefined;
  }, messages);
}
