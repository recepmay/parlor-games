'use client';

import classNames from 'classnames';
import { useCallback, useEffect } from 'react';

import type { GameProps } from '@/types/game';

import ScoreBoard from '@/components/atoms/score-board/score-board';
import StatusLine from '@/components/atoms/status-line/status-line';
import BoardControls from '@/components/molecules/board-controls/board-controls';
import { useT } from '@/libraries/contexts/i18n-context';
import { useLater } from '@/libraries/hooks/browser/use-later';
import { useBoardPosition } from '@/libraries/hooks/game/use-board-position';
import { useSideNames } from '@/libraries/hooks/game/use-side-names';
import { useTurnCue } from '@/libraries/hooks/game/use-turn-cue';
import { useOnlineTurns } from '@/libraries/hooks/online/use-online-turns';
import { opponentOf, outcomeFor } from '@/libraries/utilities/game/two-player';
import { type IndexMove, parseIndexMove } from '@/libraries/utilities/online/online-moves';
import layout from '@/styles/layout.module.scss';

import {
  BOXES,
  chooseCpuEdge,
  DOTS,
  drawEdge,
  EDGE_COUNT,
  emptyGame,
  type Game,
  horizontalEdge,
  isOver,
  type Player,
  scores,
  verticalEdge,
} from './dots-and-boxes.logic';
import styles from './dots-and-boxes.module.scss';

const CPU_DELAY_MS = 550;
const FINISH_DELAY_MS = 900;

/** The board is a grid that alternates dots and edges, so it is 2 × DOTS − 1 cells wide. */
const GRID_CELLS = DOTS * 2 - 1;

const parseEdge = (payload: unknown) => parseIndexMove(payload, EDGE_COUNT);

interface Position {
  game: Game;
  lastEdge: null | number;
  turn: Player;
}

function DotsAndBoxes({ difficulty, mode, onFinish, online, players, progress }: GameProps) {
  const { t } = useT();
  const later = useLater();

  const { isOnline, localPlayer, sendMove } = useOnlineTurns({
    online,
    onRemoteMove: handleRemoteMove,
    parseMove: parseEdge,
  });

  // Two people, on one device or each on their own: either way there is no computer player.
  const local = mode === 'local' || isOnline;

  const {
    controls,
    hasHelp,
    isReviewing,
    play,
    position: { game, lastEdge, turn },
    setPosition,
  } = useBoardPosition<Position>({
    createStart: () => ({ game: emptyGame(), lastEdge: null, turn: 1 }),
    isOver: (position) => isOver(position.game),
    progress,
    suggest: ({ game: shownGame, turn: player }) => {
      const edge = chooseCpuEdge(shownGame, 'hard');
      const move = drawEdge(shownGame, edge, player);

      return {
        game: move.game,
        lastEdge: edge,
        turn: move.claimed.length === 0 ? opponentOf(player) : player,
      };
    },
  });

  const over = isOver(game);
  const points = scores(game);

  const names = useSideNames({ isAgainstCpu: !local, players });
  const { 1: firstName, 2: secondName } = names;

  const humanTurn =
    !over && !isReviewing && (isOnline ? turn === localPlayer : local || turn === 1);

  useTurnCue(isOnline && humanTurn);

  const positionAfter = useCallback(
    (edge: number): Position => {
      const move = drawEdge(game, edge, turn);

      // Completing a box earns another turn.
      return {
        game: move.game,
        lastEdge: edge,
        turn: move.claimed.length === 0 ? opponentOf(turn) : turn,
      };
    },
    [game, turn]
  );

  /** An edge another person drew on their device. */
  function handleRemoteMove(move: IndexMove, player: Player) {
    if (over || turn !== player || game.edges[move.index] !== 0) return;
    setPosition(positionAfter(move.index));
  }

  useEffect(() => {
    if (local || over || turn !== 2) return;

    return later(() => setPosition(positionAfter(chooseCpuEdge(game, difficulty))), CPU_DELAY_MS);
  }, [game, turn, over, local, difficulty, later, positionAfter, setPosition]);

  useEffect(() => {
    if (!over) return;

    return later(() => {
      const summary = t('play.dotsAndBoxes.summary', {
        boxesOne: points[1],
        boxesTwo: points[2],
        nameOne: firstName,
        nameTwo: secondName,
      });

      const winner = points[1] === points[2] ? null : points[1] > points[2] ? 1 : 2;
      onFinish({ isAssisted: hasHelp, outcome: outcomeFor(winner, localPlayer), summary });
    }, FINISH_DELAY_MS);
  }, [over, points, firstName, hasHelp, secondName, localPlayer, onFinish, later, t]);

  const status = (() => {
    if (over) {
      if (points[1] === points[2])
        return { text: t('play.dotsAndBoxes.draw'), tone: 'neutral' as const };
      const winner: Player = points[1] > points[2] ? 1 : 2;

      return {
        text: t('play.dotsAndBoxes.winner', { name: names[winner] }),
        tone: winner === 1 ? ('you' as const) : ('cpu' as const),
      };
    }

    if (!local && turn === 2)
      return { text: t('play.dotsAndBoxes.cpuThinking'), tone: 'cpu' as const };

    return {
      text: t('play.dotsAndBoxes.turn', { name: names[turn] }),
      tone: turn === 1 ? ('you' as const) : ('cpu' as const),
    };
  })();

  const cells = Array.from({ length: GRID_CELLS * GRID_CELLS }, (_, index) => {
    const gridRow = Math.floor(index / GRID_CELLS);
    const gridColumn = index % GRID_CELLS;
    const rowIsDot = gridRow % 2 === 0;
    const columnIsDot = gridColumn % 2 === 0;
    if (rowIsDot && columnIsDot)
      return <span aria-hidden="true" className={styles.dot} key={index} />;

    if (!rowIsDot && !columnIsDot) {
      const box = ((gridRow - 1) / 2) * BOXES + (gridColumn - 1) / 2;
      const owner = game.boxes[box] ?? 0;

      return (
        <span
          aria-hidden="true"
          className={classNames(
            styles.box,
            owner === 1 && styles.boxYou,
            owner === 2 && styles.boxCpu
          )}
          key={index}
        >
          {owner > 0 ? owner : ''}
        </span>
      );
    }

    const horizontal = rowIsDot;

    const edge = horizontal
      ? horizontalEdge(gridRow / 2, (gridColumn - 1) / 2)
      : verticalEdge((gridRow - 1) / 2, gridColumn / 2);

    const owner = game.edges[edge] ?? 0;

    const position = horizontal
      ? t('play.dotsAndBoxes.horizontal', {
          column: (gridColumn - 1) / 2 + 1,
          row: gridRow / 2 + 1,
        })
      : t('play.dotsAndBoxes.vertical', { column: gridColumn / 2 + 1, row: (gridRow - 1) / 2 + 1 });

    return (
      <button
        aria-label={
          owner === 0 ? position : t('play.dotsAndBoxes.drawn', { name: names[owner], position })
        }
        className={classNames(
          styles.edge,
          horizontal ? styles.horizontal : styles.vertical,
          owner === 1 && styles.edgeYou,
          owner === 2 && styles.edgeCpu,
          lastEdge === edge && styles.last
        )}
        disabled={owner !== 0 || !humanTurn}
        key={index}
        onClick={() => {
          play(positionAfter(edge));
          if (isOnline) sendMove({ index: edge });
        }}
        type="button"
      />
    );
  });

  return (
    <div className={layout.stack}>
      <ScoreBoard
        cpu={{ active: !over && turn === 2, label: names[2], score: points[2] }}
        middle={t('play.dotsAndBoxes.boxes', { count: BOXES * BOXES })}
        you={{ active: !over && turn === 1, label: names[1], score: points[1] }}
      />

      <div
        aria-label={t('play.dotsAndBoxes.boardLabel')}
        className={styles.board}
        role="group"
        style={{ '--cells': GRID_CELLS } as React.CSSProperties}
      >
        {cells}
      </div>

      <BoardControls {...controls} isTakingBackAllowed={!isOnline} />

      <StatusLine tone={status.tone}>{status.text}</StatusLine>
    </div>
  );
}

DotsAndBoxes.displayName = 'DotsAndBoxes';

export default DotsAndBoxes;
