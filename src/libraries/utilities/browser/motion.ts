import { readStoredText, writeStoredText } from './stored-text';

export const MOTION_KEY = 'bentolino:motion';
const LESS_MOTION = 'less';

export const LESS_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

/** Runs before anything is drawn. `base.scss` stops all movement on a page that is marked like this. */
export const MOTION_SCRIPT = `try{if(localStorage.getItem('${MOTION_KEY}')==='${LESS_MOTION}')document.documentElement.dataset.motion='${LESS_MOTION}'}catch{}`;

export const isMotionSwitchedOff = (): boolean => readStoredText(MOTION_KEY) === LESS_MOTION;

/** Whether somebody asked for less motion: here in the settings, or in those of their device. */
export const wantsLessMotion = (): boolean =>
  isMotionSwitchedOff() || window.matchMedia?.(LESS_MOTION_QUERY).matches === true;

export function applyMotion() {
  if (isMotionSwitchedOff()) document.documentElement.dataset.motion = LESS_MOTION;
  else delete document.documentElement.dataset.motion;
}

export function switchMotion(isLess: boolean) {
  writeStoredText(MOTION_KEY, isLess ? LESS_MOTION : '');
  applyMotion();
}
