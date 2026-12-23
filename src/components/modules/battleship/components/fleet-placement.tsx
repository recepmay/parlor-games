'use client';

import { useState } from 'react';

import StatusLine from '@/components/atoms/status-line/status-line';
import Button from '@/components/molecules/button/button';
import { useT } from '@/libraries/contexts/i18n-context';
import { useWindowKey } from '@/libraries/hooks/use-window-key';
import { shipJoins } from '@/libraries/utilities/ship-joins';
import layout from '@/styles/layout.module.scss';

import BattleshipGrid, { type GridCell } from '../battleship-grid';
import {
  type BattleshipState,
  BOARD_SIZE,
  clearFleet,
  columnOf,
  FLEET,
  isFleetComplete,
  type Orientation,
  placeFleetRandomly,
  placeShip,
  removeShip,
  rowOf,
  type ShipId,
} from '../battleship.logic';
import styles from '../battleship.module.scss';
import { SHIP_NAME_KEYS } from './ship-names';

export interface FleetPlacementProps {
  /** The game while `game.placing` puts their ships on the board. */
  game: BattleshipState;
  onChange: (game: BattleshipState) => void;
  onReady: () => void;
  /** Whose fleet it is, on a device that is shared. Left out when it can only be this person's. */
  playerName?: string;
  tone: 'cpu' | 'you';
}

type PlacementRefusal = 'alreadyPlaced' | 'outOfBounds' | 'overlap';

/** The screen on which one person puts the five ships on their board. */
function FleetPlacement({ game, onChange, onReady, playerName, tone }: FleetPlacementProps) {
  const { t } = useT();
  const fleet = game.fleets[game.placing];
  const isComplete = isFleetComplete(fleet);
  const [orientation, setOrientation] = useState<Orientation>('horizontal');
  const [selectedShip, setSelectedShip] = useState<null | ShipId>(isComplete ? null : 'carrier');
  const [refusal, setRefusal] = useState<null | PlacementRefusal>(null);

  const rotate = () =>
    setOrientation((current) => (current === 'horizontal' ? 'vertical' : 'horizontal'));
  useWindowKey('keydown', (event) => {
    if (event.key.toLowerCase() === 'r') rotate();
  });

  const nextShipOf = (state: BattleshipState): null | ShipId =>
    FLEET.find((design) => !state.fleets[game.placing].some((ship) => ship.id === design.id))?.id ??
    null;
  const shipOn = (cell: number) => fleet.find((ship) => ship.cells.includes(cell));

  const pickUp = (shipId: ShipId) => {
    onChange(removeShip(game, shipId));
    setSelectedShip(shipId);
    setRefusal(null);
  };

  const pressCell = (cell: number) => {
    const occupant = shipOn(cell);
    if (occupant) {
      pickUp(occupant.id);
      return;
    }
    if (!selectedShip) return;
    const placed = placeShip(game, selectedShip, cell, orientation);
    if (placed.ok) {
      onChange(placed.state);
      setSelectedShip(nextShipOf(placed.state));
      setRefusal(null);
    } else if (placed.reason !== 'notPlacing' && placed.reason !== 'unknownShip') {
      setRefusal(placed.reason);
    }
  };

  const joins = shipJoins(fleet, BOARD_SIZE);
  const cells: GridCell[] = Array.from({ length: BOARD_SIZE * BOARD_SIZE }, (_, cell) => ({
    join: joins.get(cell),
    mark: null,
    ship: shipOn(cell) !== undefined,
  }));

  const instruction = (() => {
    if (isComplete) {
      return playerName === undefined
        ? t('play.battleship.fleetReadyOwn')
        : t('play.battleship.fleetReady', { name: playerName });
    }
    const design = FLEET.find((candidate) => candidate.id === (selectedShip ?? nextShipOf(game)));
    if (!design) return '';
    const ship = t(SHIP_NAME_KEYS[design.id]);
    return playerName === undefined
      ? t('play.battleship.placePromptOwn', { length: design.length, ship })
      : t('play.battleship.placePrompt', { length: design.length, name: playerName, ship });
  })();

  return (
    <div className={layout.stack}>
      <h3 className={styles.heading}>
        {playerName === undefined
          ? t('play.battleship.placeHeadingOwn')
          : t('play.battleship.placeHeading', { name: playerName })}
      </h3>
      <div aria-label={t('play.battleship.shipsLabel')} className={styles.shipList} role="group">
        {FLEET.map((design) => {
          const isPlaced = fleet.some((ship) => ship.id === design.id);
          return (
            <Button
              aria-pressed={selectedShip === design.id}
              key={design.id}
              onClick={() => pickUp(design.id)}
              size="sm"
              variant={selectedShip === design.id ? 'primary' : 'secondary'}
            >
              {t(isPlaced ? 'play.battleship.shipPlaced' : 'play.battleship.shipChoice', {
                length: design.length,
                ship: t(SHIP_NAME_KEYS[design.id]),
              })}
            </Button>
          );
        })}
      </div>

      <BattleshipGrid
        cells={cells}
        describeCell={(cell) => {
          const occupant = shipOn(cell);
          return t('play.battleship.cellLabel', {
            column: columnOf(cell) + 1,
            description: occupant ? t(SHIP_NAME_KEYS[occupant.id]) : t('play.battleship.cellWater'),
            row: rowOf(cell) + 1,
          });
        }}
        onPress={pressCell}
      />

      <div className={styles.actions}>
        <Button icon="restart" onClick={rotate} variant="secondary">
          {orientation === 'horizontal'
            ? t('play.battleship.horizontal')
            : t('play.battleship.vertical')}
        </Button>
        <Button
          icon="shuffle"
          onClick={() => {
            onChange(placeFleetRandomly(game, Math.random));
            setSelectedShip(null);
            setRefusal(null);
          }}
          variant="secondary"
        >
          {t('play.battleship.randomise')}
        </Button>
        <Button
          onClick={() => {
            onChange(clearFleet(game));
            setSelectedShip('carrier');
            setRefusal(null);
          }}
          variant="ghost"
        >
          {t('play.battleship.clearFleet')}
        </Button>
        <Button disabled={!isComplete} icon="check" onClick={onReady} variant="accent">
          {t('play.battleship.ready')}
        </Button>
      </div>
      <p className={layout.hint}>{t('play.battleship.placeHint')}</p>
      <StatusLine tone={refusal ? 'danger' : tone}>
        {refusal ? t(`play.battleship.${refusal}`) : instruction}
      </StatusLine>
    </div>
  );
}

FleetPlacement.displayName = 'FleetPlacement';

export default FleetPlacement;
