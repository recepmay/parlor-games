import type { IconName } from '@/libraries/constants/icons';

export const PICTURE_KEY = 'bentolino:picture';

/** The pictures a person can choose for themselves. Everything else is shown as an initial. */
export const PROFILE_PICTURES = [
  'pic-anchor',
  'pic-bell',
  'pic-bolt',
  'pic-cloud',
  'pic-crown',
  'pic-flame',
  'pic-gem',
  'pic-heart',
  'pic-key',
  'pic-leaf',
  'pic-moon',
  'pic-music',
  'pic-snow',
  'pic-star',
  'pic-sun',
  'pic-umbrella',
] as const satisfies readonly IconName[];

export type ProfilePicture = (typeof PROFILE_PICTURES)[number];

/** The picture with this name. It can come from storage, a link or another device, so it is checked. */
export const findPicture = (text: unknown): ProfilePicture | undefined =>
  PROFILE_PICTURES.find((picture) => picture === text);
