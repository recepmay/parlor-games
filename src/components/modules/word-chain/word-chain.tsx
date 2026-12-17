'use client';

import classNames from 'classnames';
import { useCallback, useEffect, useMemo, useState } from 'react';

import type { GameProps, GameResult } from '@/types/game';

import ScoreBoard from '@/components/atoms/score-board/score-board';
import StatusLine from '@/components/atoms/status-line/status-line';
import TimerBar from '@/components/atoms/timer-bar/timer-bar';
import AnswerForm from '@/components/molecules/answer-form/answer-form';
import Button from '@/components/molecules/button/button';
import { useT } from '@/libraries/contexts/i18n-context';
import { useBestScore } from '@/libraries/hooks/use-best-score';
import { useCountdown } from '@/libraries/hooks/use-countdown';
import { useLater } from '@/libraries/hooks/use-later';
import { useMatchResult } from '@/libraries/hooks/use-match-result';
import { focusOnMount } from '@/libraries/utilities/focus';
import { opponentOf, outcomeOf, type Player } from '@/libraries/utilities/two-player';
import layout from '@/styles/layout.module.scss';

import wordLists from './word-chain-words.json';
import {
  buildWordIndex,
  checkWord,
  chooseComputerWord,
  createChain,
  forfeit,
  playWord,
  requiredLetter,
  SECONDS_BY_DIFFICULTY,
  type WordProblem,
  wordsPlayedBy,
} from './word-chain.logic';
import styles from './word-chain.module.scss';

const COMPUTER_THINKING_MILLISECONDS = 900;

function WordChain({ difficulty, mode, onFinish }: GameProps) {
  const { t } = useT();
  const later = useLater();
  const isAgainstComputer = mode === 'cpu';
  const [game, setGame] = useState(createChain);
  const [problem, setProblem] = useState<null | WordProblem>(null);
  const { best, submit } = useBestScore(isAgainstComputer ? 'word-chain-chain' : undefined);
  const names: Record<Player, string> = isAgainstComputer
    ? { 1: t('common.you'), 2: t('common.cpu') }
    : { 1: t('common.player1'), 2: t('common.player2') };

  const { dictionary, index } = useMemo(() => {
    const common = wordLists.common.split(' ');
    const everything = [...common, ...wordLists.extra.split(' ')];
    // On hard the computer draws on the full dictionary. Otherwise it keeps to everyday words.
    return {
      dictionary: new Set(everything),
      index: buildWordIndex(difficulty === 'hard' ? everything : common),
    };
  }, [difficulty]);

  const isPlaying = game.status === 'playing';
  const isComputerTurn = isAgainstComputer && game.current === 2;
  const secondsPerTurn = SECONDS_BY_DIFFICULTY[difficulty];
  const runKey = `turn-${game.chain.length}`;

  const timeUp = useCallback(() => setGame((current) => forfeit(current, 'timeout')), []);
  const { secondsLeft } = useCountdown({
    durationSeconds: secondsPerTurn,
    isRunning: isPlaying && !isComputerTurn,
    onExpire: timeUp,
    runKey,
  });

  useEffect(() => {
    if (!isPlaying || !isComputerTurn) return;
    return later(() => {
      setGame((current) => {
        const word = chooseComputerWord(current, index, difficulty);
        return word === null ? forfeit(current, 'no-word') : playWord(current, word);
      });
    }, COMPUTER_THINKING_MILLISECONDS);
  }, [difficulty, game.chain.length, index, isComputerTurn, isPlaying, later]);

  const result = useMemo<GameResult | null>(() => {
    if (game.status !== 'ended' || game.loser === null) return null;
    const winner = opponentOf(game.loser);
    return {
      headline: isAgainstComputer
        ? game.endReason === 'no-word'
          ? t('play.wordChain.computerStuck')
          : t('play.wordChain.youStuck')
        : undefined,
      outcome: outcomeOf(winner),
      summary: t('play.wordChain.summary', { count: game.chain.length }),
    };
  }, [game, isAgainstComputer, t]);
  useMatchResult(result, onFinish);

  const submitWord = (rawWord: string) => {
    const check = checkWord(game, rawWord, dictionary);
    if (!check.ok) {
      setProblem(check.reason);
      return false;
    }
    setProblem(null);
    setGame(playWord(game, check.word));
    submit(game.chain.length + 1);
    return true;
  };

  const letter = requiredLetter(game)?.toUpperCase() ?? null;
  const problemMessages: Record<WordProblem, string> = {
    'letters-only': t('play.wordChain.lettersOnly'),
    repeated: t('play.wordChain.repeated'),
    'too-short': t('play.wordChain.tooShort'),
    unknown: t('play.wordChain.unknown'),
    'wrong-letter': t('play.wordChain.wrongLetter', { letter: letter ?? '' }),
  };

  const status = (() => {
    if (game.status === 'ended' && game.loser !== null) {
      const winner = opponentOf(game.loser);
      const reasonText =
        game.endReason === 'no-word'
          ? t('play.wordChain.endNoWord', { name: names[game.loser] })
          : game.endReason === 'gave-up'
            ? t('play.wordChain.endGaveUp', { name: names[game.loser] })
            : t('play.wordChain.endTimeout', { name: names[game.loser] });
      return {
        text: `${reasonText} ${t('play.wordChain.winner', { name: names[winner] })}`,
        tone: winner === 1 ? ('you' as const) : ('cpu' as const),
      };
    }
    if (problem) return { text: problemMessages[problem], tone: 'danger' as const };
    if (isComputerTurn) return { text: t('play.wordChain.thinking'), tone: 'cpu' as const };
    return {
      text:
        letter === null
          ? t('play.wordChain.turnFirst', { name: names[game.current] })
          : t('play.wordChain.turn', { letter, name: names[game.current] }),
      tone: game.current === 1 ? ('you' as const) : ('cpu' as const),
    };
  })();

  return (
    <div className={layout.stack}>
      <ScoreBoard
        cpu={{
          active: isPlaying && game.current === 2,
          label: names[2],
          score: wordsPlayedBy(game, 2),
        }}
        middle={
          <span role="timer">{t('play.wordChain.secondsLeft', { seconds: secondsLeft })}</span>
        }
        you={{
          active: isPlaying && game.current === 1,
          label: names[1],
          score: wordsPlayedBy(game, 1),
        }}
      />
      <TimerBar
        durationMs={secondsPerTurn * 1000}
        label={t('play.wordChain.timerLabel')}
        runKey={runKey}
        running={isPlaying && !isComputerTurn}
      />

      <div className={layout.prompt}>
        <p className={layout.hint}>
          {t('play.wordChain.chainLength', { count: game.chain.length })}
          {isAgainstComputer && best > 0
            ? ` ${t('play.wordChain.bestChain', { count: best })}`
            : ''}
        </p>
        <p className={layout.promptTitle}>
          {letter === null
            ? t('play.wordChain.anyWord')
            : t('play.wordChain.startsWith', { letter })}
        </p>
      </div>

      <AnswerForm
        buttonLabel={t('play.wordChain.play')}
        disabled={!isPlaying || isComputerTurn}
        inputRef={focusOnMount}
        label={t('play.wordChain.inputLabel', { name: names[game.current] })}
        onSubmit={submitWord}
      />

      <div className={styles.actions}>
        <Button
          disabled={!isPlaying || isComputerTurn}
          onClick={() => setGame(forfeit(game, 'gave-up'))}
          size="sm"
          variant="ghost"
        >
          {t('play.wordChain.giveUp')}
        </Button>
      </div>

      <StatusLine tone={status.tone}>{status.text}</StatusLine>

      {game.chain.length > 0 && (
        <ol aria-label={t('play.wordChain.chainLabel')} className={styles.chain}>
          {game.chain.map((entry, position) => (
            <li
              className={classNames(styles.word, entry.player === 1 ? styles.first : styles.second)}
              key={entry.word}
            >
              <span className="visuallyHidden">{names[entry.player]}: </span>
              {entry.word.slice(0, -1)}
              <strong className={styles.lastLetter}>{entry.word.slice(-1)}</strong>
              {position < game.chain.length - 1 && <span aria-hidden="true">{' →'}</span>}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

WordChain.displayName = 'WordChain';

export default WordChain;
