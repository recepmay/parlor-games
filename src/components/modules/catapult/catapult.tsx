'use client';

import classNames from 'classnames';
import {
  type ChangeEvent,
  type CSSProperties,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import type { GameProps } from '@/types/game';

import ScoreBoard from '@/components/atoms/score-board/score-board';
import StatusLine from '@/components/atoms/status-line/status-line';
import TimerBar from '@/components/atoms/timer-bar/timer-bar';
import { useLocalized, useT } from '@/libraries/contexts/i18n-context';
import { useLater } from '@/libraries/hooks/use-later';
import { wordsForLevel } from '@/libraries/utilities/levels';
import { shuffle } from '@/libraries/utilities/random';
import englishContent from '@/locales/en/content/catapult.json';
import layout from '@/styles/layout.module.scss';

import {
  acceptsInput,
  cpuTypingTime,
  LAUNCH_LEAD,
  launched,
  pull,
  WORD_TIME_MS,
} from './catapult.logic';
import styles from './catapult.module.scss';

/** One entry for every language. Only this game downloads it. */
const CONTENT = { en: englishContent };

type Winner = 'cpu' | 'none' | 'you';

function Catapult({ difficulty, onFinish }: GameProps) {
  const { t } = useT();
  const catapult = useLocalized(CONTENT);
  const later = useLater();
  const [words] = useState(() => shuffle(wordsForLevel(catapult.words, difficulty, 5, 7)));
  const [wordIndex, setWordIndex] = useState(0);
  const [typed, setTyped] = useState('');
  const [position, setPosition] = useState(0);
  const [lastWinner, setLastWinner] = useState<null | Winner>(null);
  const [rejectKey, setRejectKey] = useState(0);
  const resolved = useRef(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const word = words[wordIndex % words.length] as string;
  const loser = launched(position);
  // How long the CPU needs for this word. Rolled once per word; the shuffled list never repeats a word within a match.
  const cpuMs = useMemo(() => cpuTypingTime(word, difficulty), [word, difficulty]);

  const resolve = useCallback(
    (winner: Winner) => {
      if (resolved.current) return;
      resolved.current = true;
      setLastWinner(winner);
      setPosition((previousPosition) => {
        const next = pull(previousPosition, winner);
        if (launched(next)) {
          later(() => onFinish({ outcome: launched(next) === 'cpu' ? 'win' : 'lose' }), 2000);
        } else {
          later(() => {
            resolved.current = false;
            setTyped('');
            setLastWinner(null);
            setWordIndex((previousWordIndex) => previousWordIndex + 1);
          }, 900);
        }
        return next;
      });
    },
    [later, onFinish]
  );

  // Each new word: schedule the CPU's finish time and the word timeout.
  useEffect(() => {
    if (loser) return;
    const timers = [
      setTimeout(() => resolve('cpu'), cpuMs),
      setTimeout(() => resolve('none'), WORD_TIME_MS),
    ];
    inputRef.current?.focus({ preventScroll: true });
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- one schedule per word
  }, [wordIndex, loser, cpuMs]);

  const onChange = (event: ChangeEvent<HTMLInputElement>) => {
    if (resolved.current) return;
    const value = event.target.value.toLowerCase().trim();
    if (!acceptsInput(word, value)) {
      setRejectKey((previousRejectKey) => previousRejectKey + 1);
      return;
    }
    setTyped(value);
    if (value === word) resolve('you');
  };

  // Beam tilt: the side that is ahead stomps down, flinging the other end up.
  const tilt = -position * 7;

  const status = (() => {
    if (loser)
      return loser === 'cpu'
        ? { text: t('play.catapult.launchedCpu'), tone: 'you' as const }
        : { text: t('play.catapult.launchedYou'), tone: 'cpu' as const };
    if (lastWinner === 'you') return { text: t('play.catapult.youPull'), tone: 'you' as const };
    if (lastWinner === 'cpu') return { text: t('play.catapult.cpuPulls'), tone: 'cpu' as const };
    if (lastWinner === 'none')
      return { text: t('play.catapult.tooSlow'), tone: 'neutral' as const };
    return { text: t('play.catapult.prompt'), tone: 'neutral' as const };
  })();

  return (
    <div className={layout.stack}>
      <ScoreBoard
        cpu={{ label: t('common.cpu'), score: Math.max(0, -position) }}
        middle={t('play.catapult.leadNeeded', { count: LAUNCH_LEAD })}
        you={{ label: t('common.you'), score: Math.max(0, position) }}
      />

      <div aria-label={t('play.catapult.sceneLabel')} className={styles.scene} role="img">
        <svg className={styles.svg} viewBox="0 0 400 190">
          <rect className={styles.ground} height="22" width="400" x="0" y="168" />
          <path className={styles.fulcrum} d="M200 168 L172 168 L200 128 L228 168 Z" />
          <g className={styles.beam} style={{ transform: `rotate(${tilt}deg)` }}>
            <rect className={styles.plank} height="10" rx="5" width="320" x="40" y="120" />
            <g
              className={classNames(
                styles.rider,
                styles.youRider,
                loser === 'you' && styles.flungLeft
              )}
            >
              <circle cx="78" cy="96" r="20" />
              <circle className={styles.eye} cx="71" cy="92" r="3" />
              <circle className={styles.eye} cx="85" cy="92" r="3" />
            </g>
            <g
              className={classNames(
                styles.rider,
                styles.cpuRider,
                loser === 'cpu' && styles.flungRight
              )}
            >
              <rect height="40" rx="12" width="40" x="302" y="76" />
              <circle className={styles.eye} cx="314" cy="92" r="3" />
              <circle className={styles.eye} cx="330" cy="92" r="3" />
            </g>
          </g>
        </svg>
      </div>

      <div className={styles.wordArea}>
        <TimerBar
          durationMs={WORD_TIME_MS}
          label={t('play.catapult.timeLeft')}
          runKey={wordIndex}
          running={!lastWinner && !loser}
        />
        <p
          aria-label={t('play.catapult.wordLabel', { word })}
          className={classNames(styles.word, rejectKey > 0 && styles.reject)}
          key={rejectKey}
        >
          {[...word].map((letter, index) => (
            <span className={classNames(index < typed.length && styles.done)} key={index}>
              {letter}
            </span>
          ))}
        </p>
        <input
          aria-label={t('play.catapult.inputLabel')}
          autoCapitalize="off"
          autoComplete="off"
          autoCorrect="off"
          className={styles.input}
          disabled={Boolean(lastWinner) || Boolean(loser)}
          onChange={onChange}
          placeholder={t('play.catapult.placeholder')}
          ref={inputRef}
          spellCheck={false}
          value={typed}
        />
        <div aria-hidden="true" className={styles.cpuTrack}>
          <span className={styles.cpuLabel}>{t('common.cpu')}</span>
          <div className={styles.cpuBar}>
            {!lastWinner && !loser && (
              <div
                className={styles.cpuFill}
                key={wordIndex}
                style={{ '--cpu-ms': `${cpuMs}ms` } as CSSProperties}
              />
            )}
          </div>
        </div>
      </div>

      <StatusLine tone={status.tone}>{status.text}</StatusLine>
    </div>
  );
}

Catapult.displayName = 'Catapult';

export default Catapult;
