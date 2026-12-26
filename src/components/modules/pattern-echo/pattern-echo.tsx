'use client';

import classNames from 'classnames';
import { useCallback, useState } from 'react';

import type { GameProps } from '@/types/game';

import ScoreBoard from '@/components/atoms/score-board/score-board';
import StatusLine from '@/components/atoms/status-line/status-line';
import StartGate from '@/components/molecules/start-gate/start-gate';
import { useT } from '@/libraries/contexts/i18n-context';
import { useLater } from '@/libraries/hooks/browser/use-later';
import { useWindowKey } from '@/libraries/hooks/browser/use-window-key';
import { openAudio } from '@/libraries/utilities/browser/sounds';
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
} from './pattern-echo.logic';
import styles from './pattern-echo.module.scss';

type Phase = 'idle' | 'lost' | 'repeat' | 'watch' | 'won';

/** A shape on each pad, so the pads can be told apart without relying on colour. */
const PAD_SYMBOLS = ['★', '●', '▼', '◆'] as const;
const LEAD_IN_MS = 600;
const NEXT_ROUND_MS = 800;
const PRESS_FLASH_MS = 220;

const bestKey = (difficulty: string) => `bentolino:best:pattern-echo:${difficulty}`;

function PatternEcho({ difficulty, onFinish }: GameProps) {
  const { t } = useT();
  const later = useLater();
  const setup = SETUPS[difficulty];
  const [phase, setPhase] = useState<Phase>('idle');
  const [sequence, setSequence] = useState<Pad[]>([]);
  const [input, setInput] = useState<Pad[]>([]);
  const [lit, setLit] = useState<null | Pad>(null);
  const [best, setBest] = useState(() => readBest(difficulty));

  const playTone = useCallback((pad: Pad, durationMs: number) => {
    const context = openAudio();
    if (!context) return;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.frequency.value = TONES[pad] ?? TONES[0] ?? 261.63;
    oscillator.type = 'sine';
    gain.gain.setValueAtTime(0.15, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + durationMs / 1000);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime + durationMs / 1000);
  }, []);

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
        summary: t('play.patternEcho.summaryLost', { count: cleared }),
      });
    } else if (result === 'complete') {
      saveBest(sequence.length);

      if (sequence.length >= setup.goal) {
        setPhase('won');
        onFinish({
          outcome: 'win',
          summary: t('play.patternEcho.summaryWon', { count: sequence.length }),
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
      ? { text: t('play.patternEcho.won', { count: setup.goal }), tone: 'you' as const }
      : phase === 'lost'
        ? { text: t('play.patternEcho.lost', { count: sequence.length - 1 }), tone: 'cpu' as const }
        : phase === 'watch'
          ? { text: t('play.patternEcho.watch'), tone: 'neutral' as const }
          : phase === 'repeat'
            ? {
                text: t('play.patternEcho.repeat', { done: input.length, total: sequence.length }),
                tone: 'you' as const,
              }
            : { text: t('play.patternEcho.idle', { count: setup.goal }), tone: 'neutral' as const };

  return (
    <div className={layout.stack}>
      <ScoreBoard
        cpu={{ label: t('play.patternEcho.best'), neutral: true, score: best }}
        middle={t('play.patternEcho.goal', { count: setup.goal })}
        you={{ label: t('play.patternEcho.level'), score: level }}
      />

      <StartGate isWaiting={phase === 'idle'} label={t('play.patternEcho.start')} onStart={start}>
        <div aria-label={t('play.patternEcho.padsLabel')} className={styles.pads} role="group">
          {PAD_COLORS.map((color, pad) => (
            <button
              aria-keyshortcuts={String(pad + 1)}
              aria-label={t(`play.patternEcho.pad.${color}`)}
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
              <span aria-hidden="true">{PAD_SYMBOLS[pad]}</span>
            </button>
          ))}
        </div>
      </StartGate>

      <p className={classNames(layout.hint, layout.keyboardHint)}>{t('play.patternEcho.keys')}</p>

      <StatusLine tone={status.tone}>{status.text}</StatusLine>
    </div>
  );
}

/** Games only render in the browser, so storage can be read straight away when the game mounts. */
function readBest(difficulty: string): number {
  try {
    return parseBest(window.localStorage.getItem(bestKey(difficulty)));
  } catch {
    return 0; // storage can be blocked: the best level is only a nicety
  }
}

PatternEcho.displayName = 'PatternEcho';

export default PatternEcho;
