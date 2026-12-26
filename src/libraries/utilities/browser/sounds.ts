import { readStoredText, writeStoredText } from './stored-text';

export const SOUND_KEY = 'bentolino:sound';
const SWITCHED_ON = 'on';

/** Quiet on purpose: these are signals, not music. */
const VOLUME = 0.08;

export type SoundName = 'draw' | 'join' | 'lose' | 'match' | 'miss' | 'move' | 'win';

interface Beep {
  /** Hertz. */
  frequency: number;
  seconds: number;
  /** Seconds after the sound starts. */
  start: number;
}

const BEEPS: Readonly<Record<SoundName, readonly Beep[]>> = {
  draw: [
    { frequency: 523, seconds: 0.12, start: 0 },
    { frequency: 523, seconds: 0.18, start: 0.14 },
  ],
  join: [
    { frequency: 587, seconds: 0.1, start: 0 },
    { frequency: 784, seconds: 0.16, start: 0.1 },
  ],
  lose: [
    { frequency: 392, seconds: 0.16, start: 0 },
    { frequency: 311, seconds: 0.26, start: 0.16 },
  ],
  match: [
    { frequency: 660, seconds: 0.09, start: 0 },
    { frequency: 880, seconds: 0.14, start: 0.09 },
  ],
  miss: [{ frequency: 180, seconds: 0.25, start: 0 }],
  move: [{ frequency: 740, seconds: 0.1, start: 0 }],
  win: [
    { frequency: 523, seconds: 0.12, start: 0 },
    { frequency: 659, seconds: 0.12, start: 0.13 },
    { frequency: 784, seconds: 0.22, start: 0.26 },
  ],
};

export const isSoundOn = (): boolean => readStoredText(SOUND_KEY) === SWITCHED_ON;

/** One for the whole page. Browsers allow only a few, and only after somebody has pressed something. */
let audio: AudioContext | undefined;

/** The audio of the page, or undefined when sounds are off or the browser has none. */
export function openAudio(): AudioContext | undefined {
  if (!isSoundOn() || !window.AudioContext) return undefined;
  audio ??= new window.AudioContext();
  void audio.resume().catch(() => undefined);

  return audio;
}

/** Plays a short sound made on the spot, so there are no files to load. Does nothing while sounds are off. */
export function playSound(name: SoundName) {
  try {
    const context = openAudio();
    if (!context) return;

    for (const beep of BEEPS[name]) {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      const begin = context.currentTime + beep.start;
      oscillator.type = name === 'miss' ? 'sawtooth' : 'sine';
      oscillator.frequency.value = beep.frequency;
      gain.gain.setValueAtTime(VOLUME, begin);
      gain.gain.exponentialRampToValueAtTime(0.0001, begin + beep.seconds);
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start(begin);
      oscillator.stop(begin + beep.seconds);
    }
  } catch {
    // Sound is an extra. If the browser refuses, the game goes on without it.
  }
}

/** Switches the sounds of all games. Switching them on plays one, so that people know it works. */
export function switchSound(isOn: boolean) {
  writeStoredText(SOUND_KEY, isOn ? SWITCHED_ON : 'off');
  if (isOn) playSound('match');
}
