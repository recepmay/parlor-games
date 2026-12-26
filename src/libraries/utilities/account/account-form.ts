import { LONGEST_PASSWORD, SHORTEST_PASSWORD } from '@/libraries/constants/account-service';
import { stripUnsafeCharacters } from '@/libraries/utilities/online/text-safety';

/** What the forms check before they ask the service, which checks everything once more. */
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const isEmail = (text: string): boolean => EMAIL_PATTERN.test(text.trim());

export const isPasswordLongEnough = (password: string): boolean =>
  password.length >= SHORTEST_PASSWORD;

/** Counted in bytes, as the service does. An emoji takes four. */
export const isPasswordShortEnough = (password: string): boolean =>
  new TextEncoder().encode(password).length <= LONGEST_PASSWORD;

/** A name the way it is kept: without signs that could disturb a page of somebody else. */
export const cleanName = (name: string): string =>
  stripUnsafeCharacters(name).replaceAll(/\s+/g, ' ').trim();

/** The code of an email. How long it is can be set at the service. */
const EMAIL_CODE_PATTERN = /^\d{6,10}$/;

export const isEmailCode = (text: string): boolean => EMAIL_CODE_PATTERN.test(text.trim());
