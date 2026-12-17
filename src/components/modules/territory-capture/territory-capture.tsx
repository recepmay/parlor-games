'use client';

import classNames from 'classnames';
import { useMemo, useState } from 'react';

import type { GameProps, GameResult } from '@/types/game';

import GameSettings from '@/components/atoms/game-settings/game-settings';
import ScoreBoard from '@/components/atoms/score-board/score-board';
import SegmentedControl from '@/components/atoms/segmented-control/segmented-control';
import StatusLine from '@/components/atoms/status-line/status-line';
import Button from '@/components/molecules/button/button';
import { useT } from '@/libraries/contexts/i18n-context';
import { useGridNavigation } from '@/libraries/hooks/use-grid-navigation';
import { useMatchResult } from '@/libraries/hooks/use-match-result';
import { opponentOf, outcomeOf, type Player } from '@/libraries/utilities/two-player';
import layout from '@/styles/layout.module.scss';

import {
  BOARD_SIZES,
  type BoardSize,
  claimableCells,
  claimCell,
  countCells,
  createTerritory,
  hasPassed,
  ownerAt,
  type TerritoryState,
  TURNS_PER_PLAYER_OPTIONS,
  turnsLeft,
} from './territory-capture.logic';
import styles from './territory-capture.module.scss';

type Notice = null | { name: string; next: string };

function TerritoryCapture({ onFinish }: GameProps) {
  const { t } = useT();
  const [size, setSize] = useState<BoardSize>(8);
  const [turnsPerPlayer, setTurnsPerPlayer] = useState<number>(12);
  const [game, setGame] = useState<null | TerritoryState>(null);
  const [refusal, setRefusal] = useState<null | string>(null);
  const [notice, setNotice] = useState<Notice>(null);
  const navigation = useGridNavigation(game?.size ?? size, (game?.size ?? size) ** 2);
  const names: Record<Player, string> = { 1: t('common.player1'), 2: t('common.player2') };

  const claimable = useMemo(
    () => new Set(game && game.status === 'playing' ? claimableCells(game, game.turn) : []),
    [game]
  );

  const result = useMemo<GameResult | null>(() => {
    if (!game || game.status === 'playing') return null;
    return {
      outcome: outcomeOf(game.winner),
      summary: t(
        game.endReason === 'turnLimit'
          ? 'play.territory.endedByTurns'
          : 'play.territory.endedByMoves',
        {
          first: countCells(game, 1),
          second: countCells(game, 2),
        }
      ),
    };
  }, [game, t]);
  useMatchResult(result, onFinish);

  if (!game) {
    return (
      <div className={layout.stack}>
        <GameSettings>
          <SegmentedControl
            label={t('play.territory.sizeLabel')}
            onChange={(value) => setSize(Number(value) as BoardSize)}
            options={BOARD_SIZES.map((option) => ({
              label: t('play.territory.sizeOption', { size: option }),
              value: String(option),
            }))}
            value={String(size)}
          />
          <SegmentedControl
            label={t('play.territory.turnsLabel')}
            onChange={(value) => setTurnsPerPlayer(Number(value))}
            options={TURNS_PER_PLAYER_OPTIONS.map((option) => ({
              label: t('play.territory.turnsOption', { turns: option }),
              value: String(option),
            }))}
            value={String(turnsPerPlayer)}
          />
        </GameSettings>
        <p className={layout.hint}>{t('play.territory.setupHint')}</p>
        <Button
          icon="play"
          onClick={() => {
            const created = createTerritory(size, turnsPerPlayer);
            if (created.ok) setGame(created.state);
          }}
          variant="start"
        >
          {t('play.territory.start')}
        </Button>
      </div>
    );
  }

  const playing = game.status === 'playing';

  const press = (cell: number) => {
    if (!playing) return;
    const move = claimCell(game, cell);
    if (!move.ok) {
      setRefusal(
        move.reason === 'occupied' ? t('play.territory.occupied') : t('play.territory.notAdjacent')
      );
      return;
    }
    setRefusal(null);
    setNotice(
      hasPassed(game, move.state)
        ? { name: names[opponentOf(game.turn)], next: names[game.turn] }
        : null
    );
    setGame(move.state);
  };

  const status = (() => {
    if (game.status === 'won' && game.winner) {
      return {
        text: t('play.territory.winner', { name: names[game.winner] }),
        tone: game.winner === 1 ? ('you' as const) : ('cpu' as const),
      };
    }
    if (game.status === 'draw') return { text: t('play.territory.draw'), tone: 'neutral' as const };
    const tone = game.turn === 1 ? ('you' as const) : ('cpu' as const);
    if (refusal) return { text: refusal, tone: 'danger' as const };
    if (notice) {
      return { text: t('play.territory.passed', { name: notice.name, next: notice.next }), tone };
    }
    return {
      text: t('play.territory.turn', { name: names[game.turn], turns: turnsLeft(game, game.turn) }),
      tone,
    };
  })();

  const cellLabel = (cell: number, owner: 0 | Player) => {
    const description = {
      0: claimable.has(cell) ? t('play.territory.canClaim') : t('play.territory.unclaimed'),
      1: t('play.territory.ownedByFirst'),
      2: t('play.territory.ownedBySecond'),
    }[owner];
    return t('play.territory.cellLabel', {
      column: (cell % game.size) + 1,
      description,
      row: Math.floor(cell / game.size) + 1,
    });
  };

  return (
    <div className={layout.stack}>
      <ScoreBoard
        cpu={{ active: playing && game.turn === 2, label: names[2], score: countCells(game, 2) }}
        middle={t('play.territory.cells')}
        you={{ active: playing && game.turn === 1, label: names[1], score: countCells(game, 1) }}
      />

      <div
        aria-label={t('play.territory.boardLabel')}
        className={styles.board}
        role="group"
        style={{ gridTemplateColumns: `repeat(${game.size}, minmax(0, 1fr))` }}
      >
        {game.board.map((owner, cell) => {
          const row = Math.floor(cell / game.size);
          const column = cell % game.size;
          const edges = {
            bottom: ownerAt(game, row + 1, column) !== owner,
            left: ownerAt(game, row, column - 1) !== owner,
            right: ownerAt(game, row, column + 1) !== owner,
            top: ownerAt(game, row - 1, column) !== owner,
          };
          return (
            <button
              {...navigation.cellProps(cell)}
              aria-disabled={!claimable.has(cell)}
              aria-label={cellLabel(cell, owner)}
              className={classNames(
                styles.cell,
                owner === 1 && styles.first,
                owner === 2 && styles.second,
                owner !== 0 && edges.top && styles.edgeTop,
                owner !== 0 && edges.right && styles.edgeRight,
                owner !== 0 && edges.bottom && styles.edgeBottom,
                owner !== 0 && edges.left && styles.edgeLeft,
                claimable.has(cell) && styles.claimable,
                game.lastClaim === cell && styles.recent
              )}
              key={cell}
              onClick={() => press(cell)}
              type="button"
            />
          );
        })}
      </div>

      <p className={layout.hint}>
        {t('play.territory.turnsLeft', {
          first: turnsLeft(game, 1),
          second: turnsLeft(game, 2),
        })}
      </p>
      <StatusLine tone={status.tone}>{status.text}</StatusLine>
    </div>
  );
}

TerritoryCapture.displayName = 'TerritoryCapture';

export default TerritoryCapture;
