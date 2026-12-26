'use client';

import classNames from 'classnames';
import { useMemo, useState } from 'react';

import type { GameProps, GameResult } from '@/types/game';

import ScoreBoard from '@/components/atoms/score-board/score-board';
import StatusLine from '@/components/atoms/status-line/status-line';
import BoardControls from '@/components/molecules/board-controls/board-controls';
import { useT } from '@/libraries/contexts/i18n-context';
import { useBoardPosition } from '@/libraries/hooks/game/use-board-position';
import { useCpuTurn } from '@/libraries/hooks/game/use-cpu-turn';
import { useGridNavigation } from '@/libraries/hooks/game/use-grid-navigation';
import { useMatchResult } from '@/libraries/hooks/game/use-match-result';
import { useSideNames } from '@/libraries/hooks/game/use-side-names';
import { useTurnCue } from '@/libraries/hooks/game/use-turn-cue';
import { useOnlineTurns } from '@/libraries/hooks/online/use-online-turns';
import { outcomeFor, type Player } from '@/libraries/utilities/game/two-player';
import { type IndexMove, parseIndexMove } from '@/libraries/utilities/online/online-moves';
import layout from '@/styles/layout.module.scss';

import { chooseCpuPoint, countStones, newGame, placeStone, SIZE } from './five-in-a-row.logic';
import styles from './five-in-a-row.module.scss';

const parseCell = (payload: unknown) => parseIndexMove(payload, SIZE * SIZE);

function FiveInARow({ difficulty, mode, onFinish, online, players, progress }: GameProps) {
  const { t } = useT();

  const {
    controls,
    hasHelp,
    isReviewing,
    play,
    position: state,
    setPosition: setState,
  } = useBoardPosition({
    createStart: newGame,
    isOver: ({ status }) => status !== 'playing',
    progress,
    suggest: (position) => {
      const point = chooseCpuPoint(position, 'hard');
      const placed = point === undefined || point === null ? null : placeStone(position, point);

      return placed?.ok ? placed.state : null;
    },
  });

  const [refusal, setRefusal] = useState<null | string>(null);
  const navigation = useGridNavigation(SIZE, SIZE * SIZE);

  const { isOnline, localPlayer, sendMove } = useOnlineTurns({
    online,
    onRemoteMove: handleRemoteMove,
    parseMove: parseCell,
  });

  const isAgainstCpu = mode === 'cpu';
  const names = useSideNames({ isAgainstCpu, players });
  const { 1: firstName, 2: secondName } = names;
  const playing = state.status === 'playing' && !isReviewing;
  const isMyTurn = (!isOnline && !isAgainstCpu) || state.turn === localPlayer;
  useTurnCue(isOnline && playing && isMyTurn);

  useCpuTurn({
    isCpuTurn: isAgainstCpu && playing && state.turn === 2,
    onTurn: playCpuTurn,
    position: state,
  });

  function playCpuTurn() {
    const point = chooseCpuPoint(state, difficulty);
    const placed = point === undefined ? undefined : placeStone(state, point);
    if (placed?.ok) setState(placed.state);
  }

  const result = useMemo<GameResult | null>(() => {
    if (state.status === 'playing') return null;

    return {
      isAssisted: hasHelp,
      outcome: outcomeFor(state.winner, localPlayer),
      summary:
        state.winner === null
          ? t('play.fiveInARow.drawSummary')
          : t('play.fiveInARow.winnerSummary', {
              moves: state.moveCount,
              name: state.winner === 1 ? firstName : secondName,
            }),
    };
  }, [state, hasHelp, t, firstName, secondName, localPlayer]);

  useMatchResult(result, onFinish);

  /** A stone another person placed from their device. */
  function handleRemoteMove(move: IndexMove, player: Player) {
    if (state.turn !== player) return;
    const placed = placeStone(state, move.index);
    if (placed.ok) setState(placed.state);
  }

  const place = (index: number) => {
    // Nobody can place a stone on somebody else's turn.
    if (!isMyTurn) return;
    const move = placeStone(state, index);

    if (!move.ok) {
      if (move.reason === 'occupied') setRefusal(t('play.fiveInARow.taken'));

      return;
    }

    setRefusal(null);
    play(move.state);
    if (isOnline) sendMove({ index });
  };

  const status = (() => {
    if (state.status === 'won' && state.winner) {
      return {
        text: t('play.fiveInARow.winner', { name: names[state.winner] }),
        tone: state.winner === 1 ? ('you' as const) : ('cpu' as const),
      };
    }

    if (state.status === 'draw')
      return { text: t('play.fiveInARow.draw'), tone: 'neutral' as const };
    if (refusal) return { text: refusal, tone: 'danger' as const };

    return {
      text: t('play.fiveInARow.turn', { name: names[state.turn] }),
      tone: state.turn === 1 ? ('you' as const) : ('cpu' as const),
    };
  })();

  return (
    <div className={layout.stack}>
      <ScoreBoard
        cpu={{
          active: playing && state.turn === 2,
          label: names[2],
          score: countStones(state, 2),
        }}
        middle={t('play.fiveInARow.stones')}
        you={{
          active: playing && state.turn === 1,
          label: names[1],
          score: countStones(state, 1),
        }}
      />

      <div aria-label={t('play.fiveInARow.boardLabel')} className={styles.board} role="group">
        {state.board.map((owner, index) => {
          const row = Math.floor(index / SIZE) + 1;
          const column = (index % SIZE) + 1;

          const occupant =
            owner === 0
              ? t('play.fiveInARow.empty')
              : t('play.fiveInARow.stone', { name: names[owner] });

          return (
            <button
              {...navigation.cellProps(index)}
              aria-disabled={!playing || !isMyTurn || owner !== 0}
              aria-label={t('play.fiveInARow.cellLabel', { column, row, state: occupant })}
              className={classNames(
                styles.point,
                playing && isMyTurn && owner === 0 && styles.open,
                state.lastMove === index && styles.last,
                state.line.includes(index) && styles.winning
              )}
              key={index}
              onClick={() => place(index)}
              type="button"
            >
              {owner !== 0 && (
                <span
                  className={classNames(styles.stone, owner === 1 ? styles.first : styles.second)}
                />
              )}
            </button>
          );
        })}
      </div>

      <BoardControls
        {...controls}
        isTakingBackAllowed={!isOnline}
        onTakenBack={() => setRefusal(null)}
      />

      <StatusLine tone={status.tone}>{status.text}</StatusLine>
    </div>
  );
}

FiveInARow.displayName = 'FiveInARow';

export default FiveInARow;
