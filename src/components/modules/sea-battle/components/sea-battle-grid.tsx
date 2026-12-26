'use client';

import classNames from 'classnames';

import type { ShipJoin } from '@/libraries/utilities/game/ship-joins';

import { useGridNavigation } from '@/libraries/hooks/game/use-grid-navigation';

import { BOARD_SIZE, type CellMark } from '../sea-battle.logic';
import styles from './sea-battle-grid.module.scss';

export interface GridCell {
  /** Which way the ship goes on from here, so that its cells are drawn as one piece. */
  join?: ShipJoin;
  mark: CellMark;
  /** True where this board's owner has a ship, which is only ever drawn on a board its owner may see. */
  ship: boolean;
}

export interface SeaBattleGridProps {
  cells: readonly GridCell[];
  describeCell: (cell: number) => string;
  /** When set, the cells are buttons and this is called when one is pressed. Without it the grid is only a picture. */
  onPress?: (cell: number) => void;
  /** The text read out for a picture-only grid. */
  pictureLabel?: string;
  /** Whether pressing a cell currently does anything. */
  pressable?: boolean;
  small?: boolean;
}

/** A ten by ten sea. Either an interactive grid of buttons, or a picture for a board that is only to be looked at. */
function SeaBattleGrid({
  cells,
  describeCell,
  onPress,
  pictureLabel,
  pressable = true,
  small = false,
}: SeaBattleGridProps) {
  const navigation = useGridNavigation(BOARD_SIZE, BOARD_SIZE * BOARD_SIZE);

  const classesFor = (cell: GridCell) =>
    classNames(
      styles.cell,
      cell.ship && styles.ship,
      cell.join === 'right' && styles.joinsRight,
      cell.join === 'down' && styles.joinsDown,
      cell.mark === 'miss' && styles.miss,
      cell.mark === 'hit' && styles.hit,
      cell.mark === 'sunk' && styles.sunk
    );

  if (!onPress) {
    return (
      <div
        aria-label={pictureLabel}
        className={classNames(styles.grid, small && styles.small)}
        role="img"
      >
        {cells.map((cell, index) => (
          <span aria-hidden="true" className={classesFor(cell)} key={index} />
        ))}
      </div>
    );
  }

  return (
    <div className={classNames(styles.grid, small && styles.small)} role="group">
      {cells.map((cell, index) => (
        <button
          {...navigation.cellProps(index)}
          aria-disabled={!pressable}
          aria-label={describeCell(index)}
          className={classNames(
            classesFor(cell),
            pressable && cell.mark === null && styles.pressable
          )}
          key={index}
          onClick={() => onPress(index)}
          type="button"
        />
      ))}
    </div>
  );
}

SeaBattleGrid.displayName = 'SeaBattleGrid';

export default SeaBattleGrid;
