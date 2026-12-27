'use client';

import classNames from 'classnames';
import { type CSSProperties, useEffect, useMemo, useState } from 'react';

import type { GameProps, GameResult } from '@/types/game';

import ScoreBoard from '@/components/atoms/score-board/score-board';
import StatusLine from '@/components/atoms/status-line/status-line';
import Button from '@/components/molecules/button/button';
import { useT } from '@/libraries/contexts/i18n-context';
import { useBestScore } from '@/libraries/hooks/game/use-best-score';
import { useMatchResult } from '@/libraries/hooks/game/use-match-result';
import { useSecondTick } from '@/libraries/hooks/game/use-second-tick';
import { focusOnMount } from '@/libraries/utilities/browser/focus';
import { freshSeed } from '@/libraries/utilities/game/seeded-random';
import layout from '@/styles/layout.module.scss';

import {
  type Clue,
  createGame,
  cutWire,
  type DefuseState,
  isWon,
  MAXIMUM_MISTAKES,
  nextPuzzle,
  PUZZLES_PER_GAME,
  PUZZLES_TO_WIN,
  tick,
  type WireColour,
} from './wire-cutter.logic';
import styles from './wire-cutter.module.scss';

const LOW_TIME_SECONDS = 10;

function WireCutter({ difficulty, onFinish }: GameProps) {
  const { t } = useT();
  const bestScore = useBestScore(`wire-cutter-${difficulty}`);
  const [game, setGame] = useState<DefuseState>(() => createGame(difficulty, freshSeed()));
  const isPlaying = game.status === 'playing';
  const isOver = game.status === 'finished';

  // One tick a second while a bomb is live.
  useSecondTick({
    isRunning: isPlaying,
    onSecond: () => setGame((current) => tick(current)),
    roundKey: game.puzzleNumber,
  });

  const result = useMemo<GameResult | null>(() => {
    if (!isOver) return null;

    return {
      headline: isWon(game) ? t('play.wireCutter.winHeadline') : t('play.wireCutter.loseHeadline'),
      outcome: isWon(game) ? 'win' : 'lose',
      summary: t('play.wireCutter.summary', {
        defused: game.defused,
        score: game.score,
        total: PUZZLES_PER_GAME,
      }),
    };
  }, [game, isOver, t]);

  useMatchResult(result, onFinish);
  useEffect(() => {
    if (isOver) bestScore.submit(game.score);
  }, [bestScore, game.score, isOver]);

  const colourName = (colour: WireColour): string => {
    switch (colour) {
      case 'black':
        return t('play.wireCutter.colourBlack');
      case 'blue':
        return t('play.wireCutter.colourBlue');
      case 'green':
        return t('play.wireCutter.colourGreen');
      case 'red':
        return t('play.wireCutter.colourRed');
      case 'white':
        return t('play.wireCutter.colourWhite');
      case 'yellow':
        return t('play.wireCutter.colourYellow');
    }
  };

  const describeClue = (clue: Clue): string => {
    switch (clue.kind) {
      case 'adjacentTo':
        return t('play.wireCutter.clueAdjacentTo', { colour: colourName(clue.colour) });
      case 'colour':
        return t('play.wireCutter.clueColour', { colour: colourName(clue.colour) });
      case 'first':
        return t('play.wireCutter.clueFirst');
      case 'last':
        return t('play.wireCutter.clueLast');
      case 'leftOf':
        return t('play.wireCutter.clueLeftOf', { colour: colourName(clue.colour) });
      case 'notColour':
        return t('play.wireCutter.clueNotColour', { colour: colourName(clue.colour) });
      case 'onlyOfColour':
        return t('play.wireCutter.clueOnlyOfColour');
      case 'pattern':
        return clue.pattern === 'striped'
          ? t('play.wireCutter.clueStriped')
          : t('play.wireCutter.clueSolid');
      case 'position':
        return t('play.wireCutter.cluePosition', { position: clue.position + 1 });
      case 'rightOf':
        return t('play.wireCutter.clueRightOf', { colour: colourName(clue.colour) });
    }
  };

  const status = (() => {
    if (game.status === 'defused')
      return { text: t('play.wireCutter.defused'), tone: 'success' as const };
    if (game.status === 'exploded')
      return { text: t('play.wireCutter.exploded'), tone: 'danger' as const };

    if (game.mistakes > 0) {
      return { text: t('play.wireCutter.wrongWire', { seconds: 8 }), tone: 'danger' as const };
    }

    return { text: t('play.wireCutter.prompt'), tone: 'neutral' as const };
  })();

  const isLastPuzzle = game.puzzleNumber >= PUZZLES_PER_GAME;
  const hasEnded = game.status === 'defused' || game.status === 'exploded';

  return (
    <div className={layout.stack}>
      <ScoreBoard
        cpu={{
          label: t('play.wireCutter.mistakes'),
          neutral: true,
          score: `${game.mistakes}/${MAXIMUM_MISTAKES}`,
        }}
        middle={t('play.wireCutter.bombNumber', {
          number: game.puzzleNumber,
          total: PUZZLES_PER_GAME,
        })}
        you={{ label: t('play.wireCutter.score'), score: game.score }}
      />

      <p
        aria-live="off"
        className={classNames(
          styles.clock,
          isPlaying && game.secondsLeft <= LOW_TIME_SECONDS && styles.clockLow
        )}
        role="timer"
      >
        {t('play.wireCutter.secondsLeft', { seconds: game.secondsLeft })}
      </p>

      <section aria-label={t('play.wireCutter.cluesLabel')} className={styles.clues}>
        <h3 className={styles.cluesTitle}>{t('play.wireCutter.cluesTitle')}</h3>

        <ul className={styles.clueList}>
          {game.puzzle.clues.map((clue, index) => (
            <li key={index}>{describeClue(clue)}</li>
          ))}
        </ul>
      </section>

      <div
        aria-label={t('play.wireCutter.wiresLabel')}
        className={styles.wires}
        role="group"
        style={{ '--wire-count': game.puzzle.wires.length } as CSSProperties}
      >
        {game.puzzle.wires.map((wire, position) => {
          const isCut = game.cut.includes(position);
          const isAnswer = position === game.puzzle.answer;

          return (
            <button
              aria-label={t('play.wireCutter.wireLabel', {
                colour: colourName(wire.colour),
                number: position + 1,
                pattern:
                  wire.pattern === 'striped'
                    ? t('play.wireCutter.patternStriped')
                    : t('play.wireCutter.patternSolid'),
                state: isCut
                  ? isAnswer
                    ? t('play.wireCutter.stateDefused')
                    : t('play.wireCutter.stateCut')
                  : t('play.wireCutter.stateIntact'),
              })}
              className={classNames(
                styles.wire,
                styles[wire.colour],
                wire.pattern === 'striped' && styles.striped,
                isCut && styles.cut
              )}
              disabled={!isPlaying || isCut}
              key={position}
              onClick={() => setGame((current) => cutWire(current, position))}
              type="button"
            >
              <span className={styles.wireTag}>
                <span className={styles.wireNumber}>{position + 1}</span>

                {colourName(wire.colour)}
              </span>
            </button>
          );
        })}
      </div>

      <StatusLine tone={status.tone}>{status.text}</StatusLine>

      <div className={layout.actionSlot}>
        {hasEnded && !isOver ? (
          <Button
            onClick={() => setGame((current) => nextPuzzle(current))}
            ref={focusOnMount}
            variant="accent"
          >
            {isLastPuzzle ? t('play.wireCutter.seeResult') : t('play.wireCutter.nextBomb')}
          </Button>
        ) : null}
      </div>

      <p className={layout.hint}>
        {t('play.wireCutter.goal', { needed: PUZZLES_TO_WIN, total: PUZZLES_PER_GAME })}
      </p>
    </div>
  );
}

WireCutter.displayName = 'WireCutter';

export default WireCutter;
