'use client';

import classNames from 'classnames';
import { useMemo, useState } from 'react';

import type { GameProps, GameResult } from '@/types/game';

import ScoreBoard from '@/components/atoms/score-board/score-board';
import StatusLine from '@/components/atoms/status-line/status-line';
import { useT } from '@/libraries/contexts/i18n-context';
import { useGridNavigation } from '@/libraries/hooks/use-grid-navigation';
import { useMatchResult } from '@/libraries/hooks/use-match-result';
import { useOnlineTurns } from '@/libraries/hooks/use-online-turns';
import { type IndexMove, parseIndexMove } from '@/libraries/utilities/online-moves';
import { outcomeFor, type Player } from '@/libraries/utilities/two-player';
import layout from '@/styles/layout.module.scss';

import { countStones, newGame, placeStone, SIZE } from './five-in-a-row.logic';
import styles from './five-in-a-row.module.scss';

const parseCell = (payload: unknown) => parseIndexMove(payload, SIZE * SIZE);

function FiveInARow({ onFinish, online, players }: GameProps) {
  const { t } = useT();
  const [state, setState] = useState(newGame);
  const [refusal, setRefusal] = useState<null | string>(null);
  const navigation = useGridNavigation(SIZE, SIZE * SIZE);
  const { isOnline, localPlayer, sendMove } = useOnlineTurns({
    online,
    onRemoteMove: handleRemoteMove,
    parseMove: parseCell,
  });
  // Online, each person plays from their own device under the name they gave the room.
  const firstName = (isOnline && players[0]?.name) || t('common.player1');
  const secondName = (isOnline && players[1]?.name) || t('common.player2');
  const names: Record<Player, string> = { 1: firstName, 2: secondName };
  const playing = state.status === 'playing';

  const result = useMemo<GameResult | null>(() => {
    if (state.status === 'playing') return null;
    return {
      outcome: outcomeFor(state.winner, localPlayer),
      summary:
        state.winner === null
          ? t('play.fiveInARow.drawSummary')
          : t('play.fiveInARow.winnerSummary', {
              moves: state.moveCount,
              name: state.winner === 1 ? firstName : secondName,
            }),
    };
  }, [state, t, firstName, secondName, localPlayer]);
  useMatchResult(result, onFinish);

  /** A stone another person placed from their device. */
  function handleRemoteMove(move: IndexMove, player: Player) {
    if (state.turn !== player) return;
    const placed = placeStone(state, move.index);
    if (placed.ok) setState(placed.state);
  }

  const place = (index: number) => {
    // Online, only the person whose turn it is can place a stone on this device.
    if (isOnline && state.turn !== localPlayer) return;
    const move = placeStone(state, index);
    if (!move.ok) {
      if (move.reason === 'occupied') setRefusal(t('play.fiveInARow.taken'));
      return;
    }
    setRefusal(null);
    setState(move.state);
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
              aria-disabled={!playing || owner !== 0}
              aria-label={t('play.fiveInARow.cellLabel', { column, row, state: occupant })}
              className={classNames(
                styles.point,
                playing && owner === 0 && styles.open,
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

      <StatusLine tone={status.tone}>{status.text}</StatusLine>
    </div>
  );
}

FiveInARow.displayName = 'FiveInARow';

export default FiveInARow;
