'use client';

import classNames from 'classnames';
import { useCallback, useEffect, useMemo, useState } from 'react';

import type { GameProps } from '@/types/game';

import Heading from '@/components/atoms/heading/heading';
import ScoreBoard from '@/components/atoms/score-board/score-board';
import StatusLine from '@/components/atoms/status-line/status-line';
import Button from '@/components/molecules/button/button';
import { useT } from '@/libraries/contexts/i18n-context';
import { useLater } from '@/libraries/hooks/browser/use-later';
import { type ShipJoin, shipJoins } from '@/libraries/utilities/game/ship-joins';
import layout from '@/styles/layout.module.scss';

import {
  allSunk,
  chooseShot,
  emptyShots,
  fire,
  isSunk,
  type Knowledge,
  type Orientation,
  overlaps,
  randomFleet,
  type Ship,
  SHIP_LENGTHS,
  shipCells,
  type Shots,
  SIZE,
} from './sink-the-fleet.logic';
import styles from './sink-the-fleet.module.scss';

type Phase = 'battle' | 'over' | 'place';

/** Draws the cells of one ship as one piece. */
const joinClass = (joins: ReadonlyMap<number, ShipJoin>, cell: number) => {
  const join = joins.get(cell);

  return join && (join === 'right' ? styles.joinsRight : styles.joinsDown);
};

function SinkTheFleet({ difficulty, onFinish }: GameProps) {
  const { t } = useT();
  const later = useLater();
  const [phase, setPhase] = useState<Phase>('place');

  // Placement
  const [myShips, setMyShips] = useState<Ship[]>([]);
  const [orientation, setOrientation] = useState<Orientation>('h');
  const [hover, setHover] = useState<null | number>(null);

  // Battle
  const enemyShips = useMemo(() => randomFleet(), []);
  const [myShots, setMyShots] = useState<Shots>(emptyShots); // my shots at the enemy
  const [cpuShots, setCpuShots] = useState<Shots>(emptyShots); // enemy shots at me
  const [turn, setTurn] = useState<'cpu' | 'you'>('you');

  const [message, setMessage] = useState<null | {
    text: string;
    tone: 'cpu' | 'danger' | 'neutral' | 'success' | 'you';
  }>(null);

  const [cpuKnowledge, setCpuKnowledge] = useState<{ remaining: number[]; sunk: number[] }>({
    remaining: [...SHIP_LENGTHS],
    sunk: [],
  });

  const nextLength = SHIP_LENGTHS[myShips.length];

  const preview =
    nextLength !== undefined && hover !== null ? shipCells(hover, nextLength, orientation) : null;

  const previewValid = preview !== null && !overlaps(myShips, preview);

  const placeShip = (start: number) => {
    if (nextLength === undefined) return;
    const cells = shipCells(start, nextLength, orientation);
    if (!cells || overlaps(myShips, cells)) return;
    setMyShips((ships) => [...ships, { cells, id: ships.length, length: nextLength }]);
  };

  const startBattle = () => {
    setPhase('battle');
    setMessage({ text: t('play.sinkTheFleet.yourShot'), tone: 'neutral' });
  };

  const finish = useCallback(
    (won: boolean) => {
      setPhase('over');
      later(() => onFinish({ outcome: won ? 'win' : 'lose' }), 1200);
    },
    [later, onFinish]
  );

  const shoot = (index: number) => {
    if (phase !== 'battle' || turn !== 'you' || myShots[index] !== null) return;
    const result = fire(enemyShips, myShots, index);
    setMyShots(result.shots);

    if (allSunk(enemyShips, result.shots)) {
      setMessage({ text: t('play.sinkTheFleet.youSankAll'), tone: 'you' });
      finish(true);

      return;
    }

    setMessage({
      text:
        result.result === 'sunk'
          ? t('play.sinkTheFleet.youSunk', { length: result.sunk?.length ?? 0 })
          : result.result === 'hit'
            ? t('play.sinkTheFleet.youHit')
            : t('play.sinkTheFleet.youMissed'),
      tone: 'you',
    });
    setTurn('cpu');
  };

  useEffect(() => {
    if (phase !== 'battle' || turn !== 'cpu') return;

    return later(() => {
      const knowledge: Knowledge = {
        remainingLengths: cpuKnowledge.remaining,
        shots: cpuShots,
        sunkCells: new Set(cpuKnowledge.sunk),
      };

      const index = chooseShot(knowledge, difficulty);
      const result = fire(myShips, cpuShots, index);
      setCpuShots(result.shots);

      if (result.sunk) {
        const sunk = result.sunk;
        setCpuKnowledge((previousCpuKnowledge) => ({
          remaining: previousCpuKnowledge.remaining.filter(
            (_, lengthIndex) => lengthIndex !== previousCpuKnowledge.remaining.indexOf(sunk.length)
          ),
          sunk: [...previousCpuKnowledge.sunk, ...sunk.cells],
        }));
      }

      if (allSunk(myShips, result.shots)) {
        setMessage({ text: t('play.sinkTheFleet.cpuSankAll'), tone: 'cpu' });
        finish(false);

        return;
      }

      setMessage({
        text:
          result.result === 'sunk'
            ? t('play.sinkTheFleet.cpuSunk', { length: result.sunk?.length ?? 0 })
            : result.result === 'hit'
              ? t('play.sinkTheFleet.cpuHit')
              : t('play.sinkTheFleet.cpuMissed'),
        tone: 'cpu',
      });
      setTurn('you');
    }, 750);
  }, [phase, turn, cpuShots, cpuKnowledge, myShips, difficulty, later, finish, t]);

  const enemyRemaining = enemyShips.filter((ship) => !isSunk(ship, myShots)).length;
  const myRemaining = myShips.filter((ship) => !isSunk(ship, cpuShots)).length;

  if (phase === 'place') {
    const myCells = new Set(myShips.flatMap((ship) => ship.cells));
    const myJoins = shipJoins(myShips, SIZE);

    return (
      <div className={layout.stack}>
        <Heading as="h2" className={styles.boardTitle} size="md">
          {nextLength === undefined
            ? t('play.sinkTheFleet.fleetReady')
            : t('play.sinkTheFleet.placeShip', { length: nextLength })}
        </Heading>

        <div
          aria-label={t('play.sinkTheFleet.yourWaters')}
          className={styles.grid}
          onPointerLeave={() => setHover(null)}
          role="group"
        >
          {Array.from({ length: SIZE * SIZE }, (_, index) => {
            const inPreview = preview?.includes(index);

            return (
              <button
                aria-label={t('play.sinkTheFleet.cellLabel', {
                  col: (index % SIZE) + 1,
                  row: Math.floor(index / SIZE) + 1,
                })}
                className={classNames(
                  styles.cell,
                  myCells.has(index) && styles.ship,
                  joinClass(myJoins, index),
                  inPreview && (previewValid ? styles.previewOk : styles.previewBad)
                )}
                disabled={nextLength === undefined}
                key={index}
                onClick={() => placeShip(index)}
                onFocus={() => setHover(index)}
                onPointerEnter={() => setHover(index)}
                type="button"
              />
            );
          })}
        </div>

        <div className={layout.center}>
          <Button
            disabled={nextLength === undefined}
            icon="restart"
            onClick={() =>
              setOrientation((previousOrientation) => (previousOrientation === 'h' ? 'v' : 'h'))
            }
            variant="secondary"
          >
            {orientation === 'h'
              ? t('play.sinkTheFleet.horizontal')
              : t('play.sinkTheFleet.vertical')}
          </Button>

          <Button icon="shuffle" onClick={() => setMyShips(randomFleet())} variant="secondary">
            {t('play.sinkTheFleet.randomise')}
          </Button>

          <Button disabled={myShips.length === 0} onClick={() => setMyShips([])} variant="ghost">
            {t('play.sinkTheFleet.clear')}
          </Button>

          <Button
            disabled={nextLength !== undefined}
            icon="play"
            onClick={startBattle}
            variant="start"
          >
            {t('play.sinkTheFleet.start')}
          </Button>
        </div>
      </div>
    );
  }

  const revealEnemy = phase === 'over';

  const sunkEnemyCells = new Set(
    enemyShips.filter((ship) => isSunk(ship, myShots)).flatMap((ship) => ship.cells)
  );

  const enemyCells = new Set(enemyShips.flatMap((ship) => ship.cells));
  const myCells = new Set(myShips.flatMap((ship) => ship.cells));
  const myJoins = shipJoins(myShips, SIZE);

  return (
    <div className={layout.stack}>
      <ScoreBoard
        cpu={{
          active: turn === 'cpu' && phase === 'battle',
          label: t('play.sinkTheFleet.enemyFleet'),
          score: enemyRemaining,
        }}
        middle={t('play.sinkTheFleet.shipsAfloat')}
        you={{
          active: turn === 'you' && phase === 'battle',
          label: t('play.sinkTheFleet.yourFleet'),
          score: myRemaining,
        }}
      />

      <div className={styles.boards}>
        <section aria-label={t('play.sinkTheFleet.enemyWaters')}>
          <Heading as="h3" className={styles.boardTitle} size="sm">
            {t('play.sinkTheFleet.enemyWaters')}
          </Heading>

          <div className={styles.grid} role="group">
            {Array.from({ length: SIZE * SIZE }, (_, index) => {
              const shot = myShots[index];

              return (
                <button
                  aria-label={t('play.sinkTheFleet.fireLabel', {
                    col: (index % SIZE) + 1,
                    row: Math.floor(index / SIZE) + 1,
                    state:
                      shot === 'hit'
                        ? t('play.sinkTheFleet.stateHit')
                        : shot === 'miss'
                          ? t('play.sinkTheFleet.stateMiss')
                          : t('play.sinkTheFleet.stateUnknown'),
                  })}
                  className={classNames(
                    styles.cell,
                    styles.target,
                    shot === 'hit' && styles.hit,
                    shot === 'miss' && styles.miss,
                    sunkEnemyCells.has(index) && styles.sunk,
                    revealEnemy && enemyCells.has(index) && shot === null && styles.reveal
                  )}
                  disabled={phase !== 'battle' || turn !== 'you' || shot !== null}
                  key={index}
                  onClick={() => shoot(index)}
                  type="button"
                />
              );
            })}
          </div>
        </section>

        <section aria-label={t('play.sinkTheFleet.yourWaters')}>
          <Heading as="h3" className={styles.boardTitle} size="sm">
            {t('play.sinkTheFleet.yourWaters')}
          </Heading>

          <div className={classNames(styles.grid, styles.small)} role="presentation">
            {Array.from({ length: SIZE * SIZE }, (_, index) => {
              const shot = cpuShots[index];

              return (
                <span
                  className={classNames(
                    styles.cell,
                    myCells.has(index) && styles.ship,
                    joinClass(myJoins, index),
                    shot === 'hit' && styles.hit,
                    shot === 'miss' && styles.miss
                  )}
                  key={index}
                />
              );
            })}
          </div>
        </section>
      </div>

      {message && <StatusLine tone={message.tone}>{message.text}</StatusLine>}
    </div>
  );
}

SinkTheFleet.displayName = 'SinkTheFleet';

export default SinkTheFleet;
