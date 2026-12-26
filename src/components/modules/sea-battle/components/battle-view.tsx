'use client';

import type { ReactNode } from 'react';

import ScoreBoard from '@/components/atoms/score-board/score-board';
import { useT } from '@/libraries/contexts/i18n-context';
import { shipJoins } from '@/libraries/utilities/game/ship-joins';
import { opponentOf, type Player, PLAYERS } from '@/libraries/utilities/game/two-player';
import layout from '@/styles/layout.module.scss';

import {
  BOARD_SIZE,
  columnOf,
  FLEET,
  marksOnBoardOf,
  rowOf,
  type SeaBattleState,
  shipsAfloat,
} from '../sea-battle.logic';
import styles from '../sea-battle.module.scss';
import SeaBattleGrid, { type GridCell } from './sea-battle-grid';

export interface BattleViewProps {
  /** Whether pressing a cell of the enemy waters fires at it right now. */
  canFire: boolean;
  /** The status line, and a button below the boards when there is one. */
  children: ReactNode;
  game: SeaBattleState;
  names: Readonly<Record<Player, string>>;
  onFire: (cell: number) => void;
  /** Whose fleet is drawn. The other one stays hidden until the battle is over. */
  viewer: Player;
}

/** The two boards of a battle as one player may see them, and both fleets when it is over. */
function BattleView({ canFire, children, game, names, onFire, viewer }: BattleViewProps) {
  const { t } = useT();
  const isFinished = game.phase === 'finished';
  const enemy = opponentOf(viewer);

  const gridOf = (player: Player, showsShips: boolean): GridCell[] => {
    const fleetCells = new Set(game.fleets[player].flatMap((ship) => ship.cells));
    const joins = shipJoins(game.fleets[player], BOARD_SIZE);

    return marksOnBoardOf(game, player).map((mark, cell) => ({
      join: showsShips ? joins.get(cell) : undefined,
      mark,
      ship: showsShips && fleetCells.has(cell),
    }));
  };

  const enemyWaters = gridOf(enemy, false);

  const markNames = {
    hit: t('play.seaBattle.cellHit'),
    miss: t('play.seaBattle.cellMiss'),
    sunk: t('play.seaBattle.cellSunk'),
    unknown: t('play.seaBattle.cellUnknown'),
  };

  const describeWaters = (cell: number) =>
    t('play.seaBattle.cellLabel', {
      column: columnOf(cell) + 1,
      description: markNames[enemyWaters[cell]?.mark ?? 'unknown'],
      row: rowOf(cell) + 1,
    });

  const sunkBy = (player: Player) => FLEET.length - shipsAfloat(game, opponentOf(player));

  return (
    <div className={layout.stack}>
      <ScoreBoard
        cpu={{ active: !isFinished && game.turn === 2, label: names[2], score: sunkBy(2) }}
        middle={t('play.seaBattle.sunkShips')}
        you={{ active: !isFinished && game.turn === 1, label: names[1], score: sunkBy(1) }}
      />

      {isFinished ? (
        <div className={styles.reveal}>
          {PLAYERS.map((player) => (
            <figure className={styles.figure} key={player}>
              <figcaption>{t('play.seaBattle.revealCaption', { name: names[player] })}</figcaption>

              <SeaBattleGrid
                cells={gridOf(player, true)}
                describeCell={() => ''}
                pictureLabel={t('play.seaBattle.revealCaption', { name: names[player] })}
                small
              />
            </figure>
          ))}
        </div>
      ) : (
        <div className={styles.boards}>
          <div className={styles.board}>
            <h3 className={styles.heading}>{t('play.seaBattle.enemyWaters')}</h3>

            <SeaBattleGrid
              cells={enemyWaters}
              describeCell={describeWaters}
              onPress={onFire}
              pressable={canFire}
            />
          </div>

          <div className={styles.board}>
            <h3 className={styles.heading}>{t('play.seaBattle.yourFleet')}</h3>

            <SeaBattleGrid
              cells={gridOf(viewer, true)}
              describeCell={() => ''}
              pictureLabel={t('play.seaBattle.fleetPicture', { count: shipsAfloat(game, viewer) })}
              small
            />
          </div>
        </div>
      )}

      {children}
    </div>
  );
}

BattleView.displayName = 'BattleView';

export default BattleView;
