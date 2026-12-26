'use client';

import { useState } from 'react';

import StatusLine from '@/components/atoms/status-line/status-line';
import Button from '@/components/molecules/button/button';
import { useT } from '@/libraries/contexts/i18n-context';
import { useWindowKey } from '@/libraries/hooks/browser/use-window-key';
import { shipJoins } from '@/libraries/utilities/game/ship-joins';
import layout from '@/styles/layout.module.scss';

import {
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
  type SeaBattleState,
  type ShipId,
} from '../sea-battle.logic';
import styles from '../sea-battle.module.scss';
import { SHIP_NAME_KEYS } from '../sea-battle.ship-names';
import SeaBattleGrid, { type GridCell } from './sea-battle-grid';

export interface FleetPlacementProps {
  /** The game while `game.placing` puts their ships on the board. */
  game: SeaBattleState;
  onChange: (game: SeaBattleState) => void;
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
  const [selectedShip, setSelectedShip] = useState<null | ShipId>(isComplete ? null : 'tanker');
  const [refusal, setRefusal] = useState<null | PlacementRefusal>(null);

  const rotate = () =>
    setOrientation((current) => (current === 'horizontal' ? 'vertical' : 'horizontal'));

  useWindowKey('keydown', (event) => {
    if (event.key.toLowerCase() === 'r') rotate();
  });

  const nextShipOf = (state: SeaBattleState): null | ShipId =>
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
        ? t('play.seaBattle.fleetReadyOwn')
        : t('play.seaBattle.fleetReady', { name: playerName });
    }

    const design = FLEET.find((candidate) => candidate.id === (selectedShip ?? nextShipOf(game)));
    if (!design) return '';
    const ship = t(SHIP_NAME_KEYS[design.id]);

    return playerName === undefined
      ? t('play.seaBattle.placePromptOwn', { length: design.length, ship })
      : t('play.seaBattle.placePrompt', { length: design.length, name: playerName, ship });
  })();

  return (
    <div className={layout.stack}>
      <h3 className={styles.heading}>
        {playerName === undefined
          ? t('play.seaBattle.placeHeadingOwn')
          : t('play.seaBattle.placeHeading', { name: playerName })}
      </h3>

      <div aria-label={t('play.seaBattle.shipsLabel')} className={styles.shipList} role="group">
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
              {t(isPlaced ? 'play.seaBattle.shipPlaced' : 'play.seaBattle.shipChoice', {
                length: design.length,
                ship: t(SHIP_NAME_KEYS[design.id]),
              })}
            </Button>
          );
        })}
      </div>

      <SeaBattleGrid
        cells={cells}
        describeCell={(cell) => {
          const occupant = shipOn(cell);

          return t('play.seaBattle.cellLabel', {
            column: columnOf(cell) + 1,
            description: occupant ? t(SHIP_NAME_KEYS[occupant.id]) : t('play.seaBattle.cellWater'),
            row: rowOf(cell) + 1,
          });
        }}
        onPress={pressCell}
      />

      <div className={styles.actions}>
        <Button icon="restart" onClick={rotate} variant="secondary">
          {orientation === 'horizontal'
            ? t('play.seaBattle.horizontal')
            : t('play.seaBattle.vertical')}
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
          {t('play.seaBattle.randomise')}
        </Button>

        <Button
          onClick={() => {
            onChange(clearFleet(game));
            setSelectedShip('tanker');
            setRefusal(null);
          }}
          variant="ghost"
        >
          {t('play.seaBattle.clearFleet')}
        </Button>

        <Button disabled={!isComplete} icon="check" onClick={onReady} variant="accent">
          {t('play.seaBattle.ready')}
        </Button>
      </div>

      <p className={layout.hint}>{t('play.seaBattle.placeHint')}</p>

      <StatusLine tone={refusal ? 'danger' : tone}>
        {refusal ? t(`play.seaBattle.${refusal}`) : instruction}
      </StatusLine>
    </div>
  );
}

FleetPlacement.displayName = 'FleetPlacement';

export default FleetPlacement;
