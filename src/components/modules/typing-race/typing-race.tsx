'use client';

import classNames from 'classnames';
import { useEffect, useMemo, useRef, useState } from 'react';

import type { GameProps } from '@/types/game';

import ScoreBoard from '@/components/atoms/score-board/score-board';
import StatusLine from '@/components/atoms/status-line/status-line';
import TextField from '@/components/atoms/text-field/text-field';
import Button from '@/components/molecules/button/button';
import StartGate from '@/components/molecules/start-gate/start-gate';
import { TYPING_PHRASES } from '@/libraries/constants/game-data/typing-phrases';
import { useT } from '@/libraries/contexts/i18n-context';
import { useGameLoop } from '@/libraries/hooks/game/use-game-loop';
import { sampleForLevel } from '@/libraries/utilities/game/levels';
import { compareScores } from '@/libraries/utilities/game/outcome';
import layout from '@/styles/layout.module.scss';

import {
  charactersPerSecond,
  correctPrefixLength,
  CPU_WORDS_PER_MINUTE,
  isComplete,
  ROUND_COUNT,
  wordsPerMinute,
} from './typing-race.logic';
import styles from './typing-race.module.scss';

type Stage = 'done' | 'ready' | 'typing';
type Winner = 'cpu' | 'you';

function TypingRace({ difficulty, onFinish }: GameProps) {
  const { t } = useT();

  const phrases = useMemo(
    () =>
      sampleForLevel(TYPING_PHRASES, ROUND_COUNT, difficulty, {
        keyOf: (phrase) => phrase.text,
        scope: 'typing-race',
      }).map((phrase) => phrase.text),
    [difficulty]
  );

  const [round, setRound] = useState(0);
  const [stage, setStage] = useState<Stage>('ready');
  const [typed, setTyped] = useState('');
  const [cpuCharacters, setCpuCharacters] = useState(0);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [winner, setWinner] = useState<null | Winner>(null);
  const [wins, setWins] = useState({ cpu: 0, you: 0 });
  const inputRef = useRef<HTMLInputElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);

  const phrase = phrases[round] ?? '';
  const speed = charactersPerSecond(CPU_WORDS_PER_MINUTE[difficulty]);
  const correctLength = correctPrefixLength(phrase, typed);

  const finishRound = (roundWinner: Winner) => {
    setWinner(roundWinner);
    setWins((previousWins) => ({
      cpu: previousWins.cpu + (roundWinner === 'cpu' ? 1 : 0),
      you: previousWins.you + (roundWinner === 'you' ? 1 : 0),
    }));
    setStage('done');
  };

  useGameLoop((deltaTime) => {
    setElapsedMs((previousElapsed) => previousElapsed + deltaTime);
    const nextCharacters = cpuCharacters + (speed * deltaTime) / 1000;
    setCpuCharacters(nextCharacters);
    if (nextCharacters >= phrase.length) finishRound('cpu');
  }, stage === 'typing');

  useEffect(() => {
    if (stage === 'typing') inputRef.current?.focus();
    if (stage === 'done') nextRef.current?.focus();
  }, [stage]);

  const begin = () => {
    setTyped('');
    setCpuCharacters(0);
    setElapsedMs(0);
    setWinner(null);
    setStage('typing');
  };

  const handleChange = (value: string) => {
    if (stage !== 'typing') return;
    setTyped(value);
    if (isComplete(phrase, value)) finishRound('you');
  };

  const next = () => {
    if (round + 1 >= ROUND_COUNT) {
      const outcome = compareScores(wins.you, wins.cpu);
      onFinish({ outcome, summary: t('race.summary', { cpu: wins.cpu, you: wins.you }) });

      return;
    }

    setRound(round + 1);
    setTyped('');
    setCpuCharacters(0);
    setWinner(null);
    setStage('ready');
  };

  const status = (() => {
    if (stage === 'ready') return { text: t('play.typingRace.ready'), tone: 'neutral' as const };

    if (stage === 'typing') {
      return typed.length > correctLength
        ? { text: t('play.typingRace.mistake'), tone: 'danger' as const }
        : { text: t('play.typingRace.typing'), tone: 'neutral' as const };
    }

    return winner === 'you'
      ? {
          text: t('play.typingRace.youFirst', { speed: wordsPerMinute(phrase.length, elapsedMs) }),
          tone: 'you' as const,
        }
      : { text: t('play.typingRace.cpuFirst'), tone: 'cpu' as const };
  })();

  const cpuLength = Math.min(phrase.length, Math.floor(cpuCharacters));

  return (
    <div className={layout.stack}>
      <ScoreBoard
        cpu={{ label: t('common.cpu'), score: wins.cpu }}
        middle={t('race.round', { current: round + 1, total: ROUND_COUNT })}
        you={{ label: t('common.you'), score: wins.you }}
      />

      <StartGate
        className={styles.gate}
        isWaiting={stage === 'ready'}
        label={t('play.typingRace.start')}
        onStart={begin}
      >
        <div className={classNames(styles.sheet, stage === 'ready' && styles.hidden)}>
          <p className={styles.phrase}>
            <span className="visuallyHidden">{phrase}</span>

            {[...phrase].map((character, position) => (
              <span
                aria-hidden="true"
                className={classNames(
                  position < correctLength && styles.correct,
                  position === typed.length && stage === 'typing' && styles.caret,
                  position >= correctLength && position < typed.length && styles.wrong
                )}
                key={position}
              >
                {character}
              </span>
            ))}
          </p>

          <div aria-hidden="true" className={styles.lane}>
            <span>{t('common.you')}</span>

            <span className={styles.track}>
              <span
                className={classNames(styles.fill, styles.fillYou)}
                style={{ width: `${(correctLength / phrase.length) * 100}%` }}
              />
            </span>
          </div>

          <div aria-hidden="true" className={styles.lane}>
            <span>{t('common.cpu')}</span>

            <span className={styles.track}>
              <span
                className={classNames(styles.fill, styles.fillCpu)}
                style={{ width: `${(cpuLength / phrase.length) * 100}%` }}
              />
            </span>
          </div>

          <TextField
            autoCapitalize="off"
            autoComplete="off"
            autoCorrect="off"
            disabled={stage !== 'typing'}
            hideLabel
            inputRef={inputRef}
            label={t('play.typingRace.inputLabel')}
            onChange={handleChange}
            onPaste={(event) => event.preventDefault()}
            spellCheck={false}
            value={typed}
          />
        </div>
      </StartGate>

      <StatusLine tone={status.tone}>{status.text}</StatusLine>

      <div className={layout.actionSlot}>
        {stage === 'done' && (
          <Button icon="next" iconAfter onClick={next} ref={nextRef} variant="accent">
            {round + 1 >= ROUND_COUNT ? t('race.seeResult') : t('race.next')}
          </Button>
        )}
      </div>
    </div>
  );
}

TypingRace.displayName = 'TypingRace';

export default TypingRace;
