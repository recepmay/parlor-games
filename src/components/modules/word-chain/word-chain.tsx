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
import { useLater } from '@/libraries/hooks/browser/use-later';
import { useBestScore } from '@/libraries/hooks/game/use-best-score';
import { useCountdown } from '@/libraries/hooks/game/use-countdown';
import { useMatchResult } from '@/libraries/hooks/game/use-match-result';
import { useTurnCue } from '@/libraries/hooks/game/use-turn-cue';
import { useOnlineTurns } from '@/libraries/hooks/online/use-online-turns';
import { focusOnMount } from '@/libraries/utilities/browser/focus';
import { opponentOf, outcomeFor, type Player } from '@/libraries/utilities/game/two-player';
import layout from '@/styles/layout.module.scss';

import {
  buildWordIndex,
  type ChainEndReason,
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
import wordLists from './word-chain.words.json';

const COMPUTER_THINKING_MILLISECONDS = 900;

type OnlineForfeitReason = Extract<ChainEndReason, 'gave-up' | 'timeout'>;

/** What one person tells the other in a match: a word, or that they are out of the game. */
type WordChainMove =
  { kind: 'forfeit'; reason: OnlineForfeitReason } | { kind: 'word'; word: string };

const LONGEST_WORD_LENGTH = 40;

/** Words and forfeits from the network are checked for shape here and for the rules when applied. */
function parseWordChainMove(payload: unknown): null | WordChainMove {
  if (typeof payload !== 'object' || payload === null) return null;
  const candidate = payload as { kind?: unknown; reason?: unknown; word?: unknown };

  if (candidate.kind === 'word') {
    return typeof candidate.word === 'string' && candidate.word.length <= LONGEST_WORD_LENGTH
      ? { kind: 'word', word: candidate.word }
      : null;
  }

  if (candidate.kind === 'forfeit') {
    return candidate.reason === 'gave-up' || candidate.reason === 'timeout'
      ? { kind: 'forfeit', reason: candidate.reason }
      : null;
  }

  return null;
}

function WordChain({ difficulty, mode, onFinish, online, players }: GameProps) {
  const { t } = useT();
  const later = useLater();
  const isAgainstComputer = mode === 'cpu';
  const [game, setGame] = useState(createChain);
  const [problem, setProblem] = useState<null | WordProblem>(null);
  const { best, submit } = useBestScore(isAgainstComputer ? 'word-chain-chain' : undefined);

  const { isOnline, localPlayer, sendMove } = useOnlineTurns({
    online,
    onRemoteMove: handleRemoteMove,
    parseMove: parseWordChainMove,
  });

  const names: Record<Player, string> = isAgainstComputer
    ? { 1: t('common.you'), 2: t('common.cpu') }
    : {
        1: (isOnline && players[0]?.name) || t('common.player1'),
        2: (isOnline && players[1]?.name) || t('common.player2'),
      };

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
  // Online, the other person's turn is waited out the same way as the computer's.
  const isWaiting = isComputerTurn || (isOnline && game.current !== localPlayer);
  useTurnCue(isOnline && isPlaying && !isWaiting);
  const secondsPerTurn = SECONDS_BY_DIFFICULTY[difficulty];
  const runKey = `turn-${game.chain.length}`;

  const timeUp = useCallback(() => {
    setGame((current) => forfeit(current, 'timeout'));
    if (isOnline) sendMove({ kind: 'forfeit', reason: 'timeout' });
  }, [isOnline, sendMove]);

  const { secondsLeft } = useCountdown({
    durationSeconds: secondsPerTurn,
    isRunning: isPlaying && !isWaiting,
    onExpire: timeUp,
    // Online, the other person is waiting, so leaving the tab does not stop the clock.
    pausesWhenHidden: !isOnline,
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
      outcome: outcomeFor(winner, localPlayer),
      summary: t('play.wordChain.summary', { count: game.chain.length }),
    };
  }, [game, isAgainstComputer, localPlayer, t]);

  useMatchResult(result, onFinish);

  /** A word or a forfeit another person made on their device. */
  function handleRemoteMove(move: WordChainMove, player: Player) {
    if (game.status !== 'playing' || game.current !== player) return;

    if (move.kind === 'forfeit') {
      setGame(forfeit(game, move.reason));

      return;
    }

    const check = checkWord(game, move.word, dictionary);

    if (check.ok) {
      setProblem(null);
      setGame(playWord(game, check.word));
    }
  }

  const submitWord = (rawWord: string) => {
    if (isWaiting) return false;
    const check = checkWord(game, rawWord, dictionary);

    if (!check.ok) {
      setProblem(check.reason);

      return false;
    }

    setProblem(null);
    setGame(playWord(game, check.word));
    if (isOnline) sendMove({ kind: 'word', word: check.word });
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
        running={isPlaying && !isWaiting}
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
        disabled={!isPlaying || isWaiting}
        inputRef={focusOnMount}
        label={t('play.wordChain.inputLabel', { name: names[game.current] })}
        onSubmit={submitWord}
      />

      <div className={styles.actions}>
        <Button
          disabled={!isPlaying || isWaiting}
          onClick={() => {
            setGame(forfeit(game, 'gave-up'));
            if (isOnline) sendMove({ kind: 'forfeit', reason: 'gave-up' });
          }}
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
