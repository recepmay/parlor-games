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
import { useLater } from '@/libraries/hooks/browser/use-later';
import { wordsForLevel } from '@/libraries/utilities/game/levels';
import { shuffle } from '@/libraries/utilities/game/random';
import englishContent from '@/locales/en/content/word-tug.json';
import layout from '@/styles/layout.module.scss';

import {
  acceptsInput,
  cpuTypingTime,
  loserAt,
  pull,
  WINNING_LEAD,
  WORD_TIME_MS,
} from './word-tug.logic';
import styles from './word-tug.module.scss';

/** One entry for every language. Only this game downloads it. */
const CONTENT = { en: englishContent };

/** How far one word pulls the rope, in the units of the picture. */
const STEP_WIDTH = 25;

type Winner = 'cpu' | 'none' | 'you';

function WordTug({ difficulty, onFinish }: GameProps) {
  const { t } = useT();
  const content = useLocalized(CONTENT);
  const later = useLater();
  const [words] = useState(() => shuffle(wordsForLevel(content.words, difficulty, 5, 7)));
  const [wordIndex, setWordIndex] = useState(0);
  const [typed, setTyped] = useState('');
  const [position, setPosition] = useState(0);
  const [lastWinner, setLastWinner] = useState<null | Winner>(null);
  const [rejectKey, setRejectKey] = useState(0);
  const resolved = useRef(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const word = words[wordIndex % words.length] as string;
  const loser = loserAt(position);
  // How long the CPU needs for this word. Rolled once per word; the shuffled list never repeats a word within a match.
  const cpuMs = useMemo(() => cpuTypingTime(word, difficulty), [word, difficulty]);

  const resolve = useCallback(
    (winner: Winner) => {
      if (resolved.current) return;
      resolved.current = true;
      setLastWinner(winner);
      const next = pull(position, winner);
      setPosition(next);

      if (loserAt(next)) {
        later(() => onFinish({ outcome: loserAt(next) === 'cpu' ? 'win' : 'lose' }), 2000);

        return;
      }

      later(() => {
        resolved.current = false;
        setTyped('');
        setLastWinner(null);
        setWordIndex((previousWordIndex) => previousWordIndex + 1);
      }, 900);
    },
    [later, onFinish, position]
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

  // The rope and both players move towards the side that is ahead.
  const shift = -position * STEP_WIDTH;

  const status = (() => {
    if (loser)
      return loser === 'cpu'
        ? { text: t('play.wordTug.cpuFell'), tone: 'you' as const }
        : { text: t('play.wordTug.youFell'), tone: 'cpu' as const };
    if (lastWinner === 'you') return { text: t('play.wordTug.youPull'), tone: 'you' as const };
    if (lastWinner === 'cpu') return { text: t('play.wordTug.cpuPulls'), tone: 'cpu' as const };
    if (lastWinner === 'none') return { text: t('play.wordTug.tooSlow'), tone: 'neutral' as const };

    return { text: t('play.wordTug.prompt'), tone: 'neutral' as const };
  })();

  return (
    <div className={layout.stack}>
      <ScoreBoard
        cpu={{ label: t('common.cpu'), score: Math.max(0, -position) }}
        middle={t('play.wordTug.leadNeeded', { count: WINNING_LEAD })}
        you={{ label: t('common.you'), score: Math.max(0, position) }}
      />

      <div aria-label={t('play.wordTug.sceneLabel')} className={styles.scene} role="img">
        <svg className={styles.svg} viewBox="0 0 400 190">
          <rect className={styles.ground} height="40" width="400" x="0" y="150" />

          <ellipse className={styles.mud} cx="200" cy="164" rx="50" ry="11" />

          <g className={styles.team} style={{ transform: `translateX(${shift}px)` }}>
            <path className={styles.rope} d="M118 126 Q200 136 282 126" />

            <path className={styles.flag} d="M194 130 H206 L200 147 Z" />

            <g className={classNames(styles.youPlayer, loser === 'you' && styles.sunk)}>
              <circle cx="104" cy="132" r="24" />

              <circle className={styles.eye} cx="102" cy="126" r="3" />

              <circle className={styles.eye} cx="114" cy="126" r="3" />
            </g>

            <g className={classNames(styles.cpuPlayer, loser === 'cpu' && styles.sunk)}>
              <rect height="46" rx="12" width="46" x="273" y="110" />

              <circle className={styles.eye} cx="286" cy="126" r="3" />

              <circle className={styles.eye} cx="298" cy="126" r="3" />
            </g>
          </g>

          <path className={styles.ground} d="M0 164 H150 A50 11 0 0 0 250 164 H400 V190 H0 Z" />
        </svg>
      </div>

      <div className={styles.wordArea}>
        <TimerBar
          durationMs={WORD_TIME_MS}
          label={t('play.wordTug.timeLeft')}
          runKey={wordIndex}
          running={!lastWinner && !loser}
        />

        <p
          aria-label={t('play.wordTug.wordLabel', { word })}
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
          aria-label={t('play.wordTug.inputLabel')}
          autoCapitalize="off"
          autoComplete="off"
          autoCorrect="off"
          className={styles.input}
          disabled={Boolean(lastWinner) || Boolean(loser)}
          onChange={onChange}
          placeholder={t('play.wordTug.placeholder')}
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

WordTug.displayName = 'WordTug';

export default WordTug;
