export type SoundName = 'finish' | 'match' | 'miss';

interface Beep {
  /** Hertz. */
  frequency: number;
  seconds: number;
  /** Seconds after the sound starts. */
  start: number;
}

const BEEPS: Record<SoundName, readonly Beep[]> = {
  finish: [
    { frequency: 523, seconds: 0.12, start: 0 },
    { frequency: 659, seconds: 0.12, start: 0.13 },
    { frequency: 784, seconds: 0.22, start: 0.26 },
  ],
  match: [
    { frequency: 660, seconds: 0.09, start: 0 },
    { frequency: 880, seconds: 0.14, start: 0.09 },
  ],
  miss: [{ frequency: 180, seconds: 0.25, start: 0 }],
};

const VOLUME = 0.08;

export interface SoundPlayer {
  close: () => void;
  play: (name: SoundName) => void;
}

/**
 * Plays short beeps made on the spot, so there are no sound files to load. The audio context is made
 * the first time a sound is played, which is after a tap, as browsers require. Where the browser has
 * no Web Audio the player does nothing.
 */
export function createSoundPlayer(): SoundPlayer {
  let context: AudioContext | null = null;
  return {
    close() {
      void context?.close().catch(() => undefined);
      context = null;
    },
    play(name) {
      const Context = typeof window === 'undefined' ? undefined : window.AudioContext;
      if (!Context) return;
      try {
        context ??= new Context();
        const audio = context;
        void audio.resume();
        for (const beep of BEEPS[name]) {
          const oscillator = audio.createOscillator();
          const gain = audio.createGain();
          const begin = audio.currentTime + beep.start;
          oscillator.type = name === 'miss' ? 'sawtooth' : 'sine';
          oscillator.frequency.value = beep.frequency;
          gain.gain.setValueAtTime(VOLUME, begin);
          gain.gain.exponentialRampToValueAtTime(0.0001, begin + beep.seconds);
          oscillator.connect(gain).connect(audio.destination);
          oscillator.start(begin);
          oscillator.stop(begin + beep.seconds);
        }
      } catch {
        // Sound is an extra. If the browser refuses, the game goes on without it.
      }
    },
  };
}
