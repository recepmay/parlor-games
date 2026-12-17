'use client';

import classNames from 'classnames';
import { useCallback, useEffect, useRef, useState } from 'react';

import type { GameProps } from '@/types/game';

import ScoreBoard from '@/components/atoms/score-board/score-board';
import StatusLine from '@/components/atoms/status-line/status-line';
import Button from '@/components/molecules/button/button';
import StartGate from '@/components/molecules/start-gate/start-gate';
import { useT } from '@/libraries/contexts/i18n-context';
import { useLater } from '@/libraries/hooks/use-later';
import { useWindowKey } from '@/libraries/hooks/use-window-key';
import layout from '@/styles/layout.module.scss';

import {
  checkInput,
  extendSequence,
  type Pad,
  PAD_COLORS,
  parseBest,
  SETUPS,
  stepDuration,
  TONES,
} from './simon-says.logic';
import styles from './simon-says.module.scss';

type Phase = 'idle' | 'lost' | 'repeat' | 'watch' | 'won';

/** A shape on each pad, so the pads can be told apart without relying on colour. */
const PAD_SYMBOLS = ['▲', '●', '■', '◆'] as const;
const LEAD_IN_MS = 600;
const NEXT_ROUND_MS = 800;
const PRESS_FLASH_MS = 220;

type AudioWindow = Window & { webkitAudioContext?: typeof AudioContext };

const bestKey = (difficulty: string) => `parlor:best:simon-says:${difficulty}`;

/** Games only render in the browser, so storage can be read straight away when the game mounts. */
function readBest(difficulty: string): number {
  try {
    return parseBest(window.localStorage.getItem(bestKey(difficulty)));
  } catch {
    return 0; // storage can be blocked: the best level is only a nicety
  }
}

function SimonSays({ difficulty, onFinish }: GameProps) {
  const { t } = useT();
  const later = useLater();
  const setup = SETUPS[difficulty];
  const [phase, setPhase] = useState<Phase>('idle');
  const [sequence, setSequence] = useState<Pad[]>([]);
  const [input, setInput] = useState<Pad[]>([]);
  const [lit, setLit] = useState<null | Pad>(null);
  const [best, setBest] = useState(() => readBest(difficulty));
  const [sound, setSound] = useState(false);
  const audio = useRef<AudioContext | null>(null);

  useEffect(
    () => () => {
      void audio.current?.close();
      audio.current = null;
    },
    []
  );

  const playTone = useCallback(
    (pad: Pad, durationMs: number) => {
      if (!sound) return;
      const Context = window.AudioContext ?? (window as AudioWindow).webkitAudioContext;
      if (!Context) return;
      audio.current ??= new Context();
      const context = audio.current;
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.frequency.value = TONES[pad] ?? TONES[0] ?? 261.63;
      oscillator.type = 'sine';
      gain.gain.setValueAtTime(0.15, context.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + durationMs / 1000);
      oscillator.connect(gain).connect(context.destination);
      oscillator.start();
      oscillator.stop(context.currentTime + durationMs / 1000);
    },
    [sound]
  );

  const playSequence = useCallback(
    (next: Pad[]) => {
      const step = stepDuration(difficulty, next.length);
      setPhase('watch');
      setInput([]);
      next.forEach((pad, index) => {
        later(
          () => {
            setLit(pad);
            playTone(pad, step * 0.6);
          },
          LEAD_IN_MS + index * step
        );
        later(() => setLit(null), LEAD_IN_MS + index * step + step * 0.6);
      });
      later(() => setPhase('repeat'), LEAD_IN_MS + next.length * step);
    },
    [difficulty, later, playTone]
  );

  const saveBest = (level: number) => {
    if (level <= best) return;
    setBest(level);
    try {
      window.localStorage.setItem(bestKey(difficulty), String(level));
    } catch {
      /* storage can be blocked: the best level is only a nicety */
    }
  };

  const start = () => {
    const first = extendSequence([]);
    setSequence(first);
    playSequence(first);
  };

  const press = (pad: Pad) => {
    if (phase !== 'repeat') return;
    setLit(pad);
    playTone(pad, PRESS_FLASH_MS);
    later(() => setLit(null), PRESS_FLASH_MS);
    const nextInput = [...input, pad];
    setInput(nextInput);
    const result = checkInput(sequence, nextInput);
    if (result === 'wrong') {
      const cleared = sequence.length - 1;
      setPhase('lost');
      saveBest(cleared);
      onFinish({
        outcome: 'lose',
        summary: t('play.simonSays.summaryLost', { count: cleared }),
      });
    } else if (result === 'complete') {
      saveBest(sequence.length);
      if (sequence.length >= setup.goal) {
        setPhase('won');
        onFinish({
          outcome: 'win',
          summary: t('play.simonSays.summaryWon', { count: sequence.length }),
        });
      } else {
        setPhase('watch');
        later(() => {
          const next = extendSequence(sequence);
          setSequence(next);
          playSequence(next);
        }, NEXT_ROUND_MS);
      }
    }
  };

  useWindowKey('keydown', (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
    const pad = ['1', '2', '3', '4'].indexOf(event.key);
    if (pad >= 0) press(pad);
  });

  const level = Math.max(sequence.length, phase === 'idle' ? 0 : 1);
  const status =
    phase === 'won'
      ? { text: t('play.simonSays.won', { count: setup.goal }), tone: 'you' as const }
      : phase === 'lost'
        ? { text: t('play.simonSays.lost', { count: sequence.length - 1 }), tone: 'cpu' as const }
        : phase === 'watch'
          ? { text: t('play.simonSays.watch'), tone: 'neutral' as const }
          : phase === 'repeat'
            ? {
                text: t('play.simonSays.repeat', { done: input.length, total: sequence.length }),
                tone: 'you' as const,
              }
            : { text: t('play.simonSays.idle', { count: setup.goal }), tone: 'neutral' as const };

  return (
    <div className={layout.stack}>
      <ScoreBoard
        cpu={{ label: t('play.simonSays.best'), neutral: true, score: best }}
        middle={t('play.simonSays.goal', { count: setup.goal })}
        you={{ label: t('play.simonSays.level'), score: level }}
      />
      <StartGate isWaiting={phase === 'idle'} label={t('play.simonSays.start')} onStart={start}>
        <div aria-label={t('play.simonSays.padsLabel')} className={styles.pads} role="group">
          {PAD_COLORS.map((color, pad) => (
            <button
              aria-keyshortcuts={String(pad + 1)}
              aria-label={t(`play.simonSays.pad.${color}`)}
              className={classNames(
                styles.pad,
                styles[color],
                lit === pad && styles.lit,
                phase === 'lost' && lit === pad && styles.wrong
              )}
              disabled={phase !== 'repeat'}
              key={color}
              onClick={() => press(pad)}
              type="button"
            >
              <span aria-hidden="true" className={styles.symbol}>
                {PAD_SYMBOLS[pad]}
              </span>
            </button>
          ))}
        </div>
      </StartGate>
      <div className={layout.center}>
        <Button
          aria-pressed={sound}
          icon="pic-music"
          onClick={() => setSound((current) => !current)}
          size="sm"
          variant={sound ? 'primary' : 'secondary'}
        >
          {sound ? t('play.simonSays.soundOn') : t('play.simonSays.soundOff')}
        </Button>
      </div>
      <p className={layout.hint}>{t('play.simonSays.keys')}</p>
      <StatusLine tone={status.tone}>{status.text}</StatusLine>
    </div>
  );
}

SimonSays.displayName = 'SimonSays';

export default SimonSays;
