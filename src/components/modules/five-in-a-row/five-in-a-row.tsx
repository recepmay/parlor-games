'use client';

import classNames from 'classnames';
import { useMemo, useState } from 'react';

import type { GameProps, GameResult } from '@/types/game';

import ScoreBoard from '@/components/atoms/score-board/score-board';
import StatusLine from '@/components/atoms/status-line/status-line';
import { useT } from '@/libraries/contexts/i18n-context';
import { useGridNavigation } from '@/libraries/hooks/use-grid-navigation';
import { useMatchResult } from '@/libraries/hooks/use-match-result';
import { outcomeOf, type Player } from '@/libraries/utilities/two-player';
import layout from '@/styles/layout.module.scss';

import { countStones, newGame, placeStone, SIZE } from './five-in-a-row.logic';
import styles from './five-in-a-row.module.scss';

function FiveInARow({ onFinish }: GameProps) {
  const { t } = useT();
  const [state, setState] = useState(newGame);
  const [refusal, setRefusal] = useState<null | string>(null);
  const navigation = useGridNavigation(SIZE, SIZE * SIZE);
  const names: Record<Player, string> = { 1: t('common.player1'), 2: t('common.player2') };
  const playing = state.status === 'playing';

  const result = useMemo<GameResult | null>(() => {
    if (state.status === 'playing') return null;
    return {
      outcome: outcomeOf(state.winner),
      summary:
        state.winner === null
          ? t('play.fiveInARow.drawSummary')
          : t('play.fiveInARow.winnerSummary', {
              moves: state.moveCount,
              name: state.winner === 1 ? t('common.player1') : t('common.player2'),
            }),
    };
  }, [state, t]);
  useMatchResult(result, onFinish);

  const place = (index: number) => {
    const move = placeStone(state, index);
    if (!move.ok) {
      if (move.reason === 'occupied') setRefusal(t('play.fiveInARow.taken'));
      return;
    }
    setRefusal(null);
    setState(move.state);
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
