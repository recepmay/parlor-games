'use client';

import classNames from 'classnames';
import { useMemo, useState } from 'react';

import type { GameProps, GameResult } from '@/types/game';

import ScoreBoard from '@/components/atoms/score-board/score-board';
import SegmentedControl from '@/components/atoms/segmented-control/segmented-control';
import SettingsSlot from '@/components/atoms/settings-slot/settings-slot';
import StatusLine from '@/components/atoms/status-line/status-line';
import BoardControls from '@/components/molecules/board-controls/board-controls';
import Button from '@/components/molecules/button/button';
import { useT } from '@/libraries/contexts/i18n-context';
import { useBoardPosition } from '@/libraries/hooks/game/use-board-position';
import { useCpuTurn } from '@/libraries/hooks/game/use-cpu-turn';
import { useGridNavigation } from '@/libraries/hooks/game/use-grid-navigation';
import { useMatchResult } from '@/libraries/hooks/game/use-match-result';
import { useSideNames } from '@/libraries/hooks/game/use-side-names';
import { useTurnCue } from '@/libraries/hooks/game/use-turn-cue';
import { useOnlineTurns } from '@/libraries/hooks/online/use-online-turns';
import { opponentOf, outcomeFor, type Player } from '@/libraries/utilities/game/two-player';
import { type IndexMove, parseIndexMove } from '@/libraries/utilities/online/online-moves';
import layout from '@/styles/layout.module.scss';

import {
  BOARD_SIZES,
  type BoardSize,
  chooseCpuCell,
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

/** Both devices must start from the same board, so an online match uses the standard one. */
const ONLINE_BOARD_SIZE = 8;
const ONLINE_TURNS_PER_PLAYER = 12;
const LARGEST_BOARD_CELL_COUNT = Math.max(...BOARD_SIZES) ** 2;

const parseCell = (payload: unknown) => parseIndexMove(payload, LARGEST_BOARD_CELL_COUNT);

function startingGame(isOnline: boolean): null | TerritoryState {
  if (!isOnline) return null;
  const created = createTerritory(ONLINE_BOARD_SIZE, ONLINE_TURNS_PER_PLAYER);

  return created.ok ? created.state : null;
}

function TerritoryCapture({ difficulty, mode, onFinish, online, players, progress }: GameProps) {
  const { t } = useT();
  const [size, setSize] = useState<BoardSize>(8);
  const [turnsPerPlayer, setTurnsPerPlayer] = useState<number>(12);

  const {
    controls,
    hasHelp,
    isReviewing,
    play,
    position: game,
    setPosition: setGame,
  } = useBoardPosition<null | TerritoryState>({
    createExample: () => startingGame(true),
    createStart: () => startingGame(online !== undefined),
    isOver: (position) => position !== null && position.status !== 'playing',
    progress,
    suggest: (position) => {
      const cell = chooseCpuCell(position, 'hard');
      const claimed = cell === undefined ? null : claimCell(position, cell);

      return claimed?.ok ? claimed.state : null;
    },
  });

  const [refusal, setRefusal] = useState<null | string>(null);
  const [notice, setNotice] = useState<Notice>(null);
  const navigation = useGridNavigation(game?.size ?? size, (game?.size ?? size) ** 2);

  const { isOnline, localPlayer, sendMove } = useOnlineTurns({
    online,
    onRemoteMove: handleRemoteMove,
    parseMove: parseCell,
  });

  const isAgainstCpu = mode === 'cpu';
  const names = useSideNames({ isAgainstCpu, players });

  const isMyTurn = !isReviewing && ((!isOnline && !isAgainstCpu) || game?.turn === localPlayer);

  useTurnCue(isOnline && game?.status === 'playing' && isMyTurn);

  const claimable = useMemo(
    () =>
      new Set(game && game.status === 'playing' && isMyTurn ? claimableCells(game, game.turn) : []),
    [game, isMyTurn]
  );

  /** A cell another person claimed on their device. */
  function handleRemoteMove(move: IndexMove, player: Player) {
    if (game?.turn === player) claim(move.index, setGame);
  }

  /** Claims a cell for whoever is to move, and says so when the other side has to pass. */
  function claim(cell: number, show: (next: TerritoryState) => void) {
    if (!game) return;
    const claimed = claimCell(game, cell);
    if (!claimed.ok) return;
    setRefusal(null);
    setNotice(
      hasPassed(game, claimed.state)
        ? { name: names[opponentOf(game.turn)], next: names[game.turn] }
        : null
    );
    show(claimed.state);
  }

  useCpuTurn({
    isCpuTurn: isAgainstCpu && !isReviewing && game?.status === 'playing' && game.turn === 2,
    onTurn: playCpuTurn,
    position: game,
  });

  function playCpuTurn() {
    const cell = game ? chooseCpuCell(game, difficulty) : undefined;
    if (cell !== undefined) claim(cell, setGame);
  }

  const result = useMemo<GameResult | null>(() => {
    if (!game || game.status === 'playing') return null;

    return {
      isAssisted: hasHelp,
      outcome: outcomeFor(game.winner, localPlayer),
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
  }, [game, hasHelp, t, localPlayer]);

  useMatchResult(result, onFinish);

  if (!game) {
    return (
      <div className={layout.stack}>
        <SettingsSlot>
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
        </SettingsSlot>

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
    if (!playing || !isMyTurn) return;
    const move = claimCell(game, cell);

    if (!move.ok) {
      setRefusal(
        move.reason === 'occupied' ? t('play.territory.occupied') : t('play.territory.notAdjacent')
      );

      return;
    }

    claim(cell, play);
    if (isOnline) sendMove({ index: cell });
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
      1: t('play.territory.ownedBy', { name: names[1] }),
      2: t('play.territory.ownedBy', { name: names[2] }),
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
          firstName: names[1],
          second: turnsLeft(game, 2),
          secondName: names[2],
        })}
      </p>

      <BoardControls
        {...controls}
        isTakingBackAllowed={!isOnline}
        onTakenBack={() => setRefusal(null)}
      />

      <StatusLine tone={status.tone}>{status.text}</StatusLine>
    </div>
  );
}

TerritoryCapture.displayName = 'TerritoryCapture';

export default TerritoryCapture;
