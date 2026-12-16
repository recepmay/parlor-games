import type { content } from '@/locales/en/content';
import type ui from '@/locales/en/ui.json';

export type Content = typeof content;
export type Locale = 'en';
export type Messages = typeof ui;

/** Every dotted path that resolves to a string in the UI dictionary. */
export type TranslationKey = Leaves<Messages>;

/** Every dotted path that resolves to a string[] in the UI dictionary. */
export type TranslationListKey = ListLeaves<Messages>;

export type TranslationParams = Record<string, number | string>;
type Leaves<T, P extends string = ''> = {
  [K in keyof T & string]: T[K] extends string
    ? `${P}${K}`
    : T[K] extends readonly unknown[]
      ? never
      : T[K] extends object
        ? Leaves<T[K], `${P}${K}.`>
        : never;
}[keyof T & string];

type ListLeaves<T, P extends string = ''> = {
  [K in keyof T & string]: T[K] extends readonly string[]
    ? `${P}${K}`
    : T[K] extends string
      ? never
      : T[K] extends object
        ? ListLeaves<T[K], `${P}${K}.`>
        : never;
}[keyof T & string];
