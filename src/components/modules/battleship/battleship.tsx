'use client';

import { useMemo, useState } from 'react';

import type { GameProps, GameResult } from '@/types/game';

import ScoreBoard from '@/components/atoms/score-board/score-board';
import StatusLine from '@/components/atoms/status-line/status-line';
import Button from '@/components/molecules/button/button';
import PassScreen from '@/components/molecules/pass-screen/pass-screen';
import { useT } from '@/libraries/contexts/i18n-context';
import { useMatchResult } from '@/libraries/hooks/use-match-result';
import { useWindowKey } from '@/libraries/hooks/use-window-key';
import { opponentOf, outcomeOf, type Player } from '@/libraries/utilities/two-player';
import layout from '@/styles/layout.module.scss';

import BattleshipGrid, { type GridCell } from './battleship-grid';
import {
  type BattleshipState,
  BOARD_SIZE,
  clearFleet,
  confirmFleet,
  fire,
  FLEET,
  isFleetComplete,
  marksOnBoardOf,
  newGame,
  type Orientation,
  placeFleetRandomly,
  placeShip,
  removeShip,
  type ShipId,
  shipsAfloat,
} from './battleship.logic';
import styles from './battleship.module.scss';

interface HandOver {
  player: Player;
  purpose: 'battle' | 'placing';
}

type PlacementRefusal = 'alreadyPlaced' | 'outOfBounds' | 'overlap';

function Battleship({ onFinish }: GameProps) {
  const { t } = useT();
  const [game, setGame] = useState<BattleshipState>(newGame);
  /** While set, only the hand-over screen is drawn, so that no board is on screen between players. */
  const [handOver, setHandOver] = useState<HandOver | null>({ player: 1, purpose: 'placing' });
  const [viewer, setViewer] = useState<Player>(1);
  const [orientation, setOrientation] = useState<Orientation>('horizontal');
  const [selectedShip, setSelectedShip] = useState<null | ShipId>('carrier');
  const [refusal, setRefusal] = useState<null | PlacementRefusal>(null);
  const names: Record<Player, string> = { 1: t('common.player1'), 2: t('common.player2') };
  const shipNames: Record<ShipId, string> = {
    battleship: t('play.battleship.shipBattleship'),
    carrier: t('play.battleship.shipCarrier'),
    cruiser: t('play.battleship.shipCruiser'),
    destroyer: t('play.battleship.shipDestroyer'),
    submarine: t('play.battleship.shipSubmarine'),
  };

  const result = useMemo<GameResult | null>(() => {
    if (game.phase !== 'finished') return null;
    return {
      outcome: outcomeOf(game.winner),
      summary: t('play.battleship.finalSummary', {
        shots: game.winner ? game.shotsReceived[opponentOf(game.winner)].length : 0,
      }),
    };
  }, [game, t]);
  useMatchResult(result, onFinish);

  const placing = game.phase === 'placing' && handOver === null;
  useWindowKey(
    'keydown',
    (event) => {
      if (event.key.toLowerCase() === 'r') {
        setOrientation((current) => (current === 'horizontal' ? 'vertical' : 'horizontal'));
      }
    },
    { enabled: placing }
  );

  if (handOver) {
    const other = opponentOf(handOver.player);
    return (
      <div className={layout.stack}>
        <PassScreen
          buttonLabel={t('play.battleship.passReady', { name: names[handOver.player] })}
          description={
            handOver.purpose === 'placing'
              ? t('play.battleship.passPlacing', {
                  name: names[handOver.player],
                  other: names[other],
                })
              : t('play.battleship.passBattle', {
                  name: names[handOver.player],
                  other: names[other],
                })
          }
          onReady={() => {
            setViewer(handOver.player);
            setHandOver(null);
          }}
          title={t('play.battleship.passTitle', { name: names[handOver.player] })}
          tone={handOver.player === 1 ? 'you' : 'cpu'}
        />
      </div>
    );
  }

  const myFleet = game.fleets[viewer];
  const nextShip = FLEET.find((design) => !myFleet.some((ship) => ship.id === design.id));
  const shipOwnerOf = (cell: number) => myFleet.find((ship) => ship.cells.includes(cell));

  const gridOf = (player: Player, showShips: boolean): GridCell[] => {
    const marks = marksOnBoardOf(game, player);
    const shipCells = new Set(game.fleets[player].flatMap((ship) => ship.cells));
    return marks.map((mark, cell) => ({ mark, ship: showShips && shipCells.has(cell) }));
  };

  const describeWaters = (cell: number, marks: GridCell[]) => {
    const row = Math.floor(cell / BOARD_SIZE) + 1;
    const column = (cell % BOARD_SIZE) + 1;
    const mark = marks[cell]?.mark ?? null;
    const description = {
      hit: t('play.battleship.cellHit'),
      miss: t('play.battleship.cellMiss'),
      sunk: t('play.battleship.cellSunk'),
      unknown: t('play.battleship.cellUnknown'),
    }[mark ?? 'unknown'];
    return t('play.battleship.cellLabel', { column, description, row });
  };

  const startBattle = (nextState: BattleshipState) => {
    setGame(nextState);
    setRefusal(null);
    setOrientation('horizontal');
    setSelectedShip('carrier');
    setHandOver(
      nextState.phase === 'battle'
        ? { player: 1, purpose: 'battle' }
        : { player: nextState.placing, purpose: 'placing' }
    );
  };

  /* ---------- Placing the fleet ---------- */
  if (game.phase === 'placing') {
    const complete = isFleetComplete(myFleet);
    const placementGrid: GridCell[] = Array.from(
      { length: BOARD_SIZE * BOARD_SIZE },
      (_, cell) => ({
        mark: null,
        ship: Boolean(shipOwnerOf(cell)),
      })
    );

    const pressPlacement = (cell: number) => {
      const occupant = shipOwnerOf(cell);
      if (occupant) {
        setGame(removeShip(game, occupant.id));
        setSelectedShip(occupant.id);
        setRefusal(null);
        return;
      }
      if (!selectedShip) return;
      const placed = placeShip(game, selectedShip, cell, orientation);
      if (!placed.ok) {
        setRefusal(
          placed.reason === 'outOfBounds' ||
            placed.reason === 'overlap' ||
            placed.reason === 'alreadyPlaced'
            ? placed.reason
            : null
        );
        return;
      }
      setRefusal(null);
      setGame(placed.state);
      const following = FLEET.find(
        (design) => !placed.state.fleets[viewer].some((ship) => ship.id === design.id)
      );
      setSelectedShip(following?.id ?? null);
    };

    const refusalTexts: Record<PlacementRefusal, string> = {
      alreadyPlaced: t('play.battleship.alreadyPlaced'),
      outOfBounds: t('play.battleship.outOfBounds'),
      overlap: t('play.battleship.overlap'),
    };
    const status = refusal
      ? { text: refusalTexts[refusal], tone: 'danger' as const }
      : {
          text: complete
            ? t('play.battleship.fleetReady', { name: names[viewer] })
            : t('play.battleship.placePrompt', {
                length:
                  FLEET.find((design) => design.id === (selectedShip ?? nextShip?.id))?.length ?? 0,
                name: names[viewer],
                ship: shipNames[selectedShip ?? nextShip?.id ?? 'carrier'],
              }),
          tone: viewer === 1 ? ('you' as const) : ('cpu' as const),
        };

    return (
      <div className={layout.stack}>
        <h3 className={styles.heading}>
          {t('play.battleship.placeHeading', { name: names[viewer] })}
        </h3>
        <div aria-label={t('play.battleship.shipsLabel')} className={styles.shipList} role="group">
          {FLEET.map((design) => {
            const isPlaced = myFleet.some((ship) => ship.id === design.id);
            return (
              <Button
                aria-pressed={selectedShip === design.id}
                key={design.id}
                onClick={() => {
                  setGame(removeShip(game, design.id));
                  setSelectedShip(design.id);
                  setRefusal(null);
                }}
                size="sm"
                variant={selectedShip === design.id ? 'primary' : 'secondary'}
              >
                {t(isPlaced ? 'play.battleship.shipPlaced' : 'play.battleship.shipChoice', {
                  length: design.length,
                  ship: shipNames[design.id],
                })}
              </Button>
            );
          })}
        </div>

        <BattleshipGrid
          cells={placementGrid}
          describeCell={(cell) => {
            const occupant = shipOwnerOf(cell);
            const row = Math.floor(cell / BOARD_SIZE) + 1;
            const column = (cell % BOARD_SIZE) + 1;
            return t('play.battleship.cellLabel', {
              column,
              description: occupant ? shipNames[occupant.id] : t('play.battleship.cellWater'),
              row,
            });
          }}
          onPress={pressPlacement}
        />

        <div className={styles.actions}>
          <Button
            icon="restart"
            onClick={() => setOrientation(orientation === 'horizontal' ? 'vertical' : 'horizontal')}
            variant="secondary"
          >
            {orientation === 'horizontal'
              ? t('play.battleship.horizontal')
              : t('play.battleship.vertical')}
          </Button>
          <Button
            icon="shuffle"
            onClick={() => {
              setGame(placeFleetRandomly(game, Math.random));
              setSelectedShip(null);
              setRefusal(null);
            }}
            variant="secondary"
          >
            {t('play.battleship.randomise')}
          </Button>
          <Button
            onClick={() => {
              setGame(clearFleet(game));
              setSelectedShip('carrier');
              setRefusal(null);
            }}
            variant="ghost"
          >
            {t('play.battleship.clearFleet')}
          </Button>
          <Button
            disabled={!complete}
            icon="check"
            onClick={() => {
              const confirmed = confirmFleet(game);
              if (confirmed.ok) startBattle(confirmed.state);
            }}
            variant="accent"
          >
            {t('play.battleship.ready')}
          </Button>
        </div>
        <p className={layout.hint}>{t('play.battleship.placeHint')}</p>
        <StatusLine tone={status.tone}>{status.text}</StatusLine>
      </div>
    );
  }

  /* ---------- The battle ---------- */
  const finished = game.phase === 'finished';
  const enemy = opponentOf(viewer);
  const firedThisTurn = game.lastShot?.by === viewer && (finished || game.turn !== viewer);
  const attackGrid = gridOf(enemy, false);

  const shotDescription = (() => {
    const shot = game.lastShot;
    if (!shot) return null;
    const location = t('play.battleship.location', {
      column: (shot.cell % BOARD_SIZE) + 1,
      row: Math.floor(shot.cell / BOARD_SIZE) + 1,
    });
    if (shot.outcome === 'sunk' && shot.shipId) {
      return t('play.battleship.shotSunk', {
        location,
        name: names[shot.by],
        ship: shipNames[shot.shipId],
      });
    }
    return shot.outcome === 'hit'
      ? t('play.battleship.shotHit', { location, name: names[shot.by] })
      : t('play.battleship.shotMiss', { location, name: names[shot.by] });
  })();

  const status = (() => {
    const tone = viewer === 1 ? ('you' as const) : ('cpu' as const);
    if (finished && game.winner) {
      return { text: t('play.battleship.winner', { name: names[game.winner] }), tone };
    }
    if (firedThisTurn && shotDescription) return { text: shotDescription, tone };
    return { text: t('play.battleship.fire', { name: names[viewer] }), tone };
  })();

  const pressAttack = (cell: number) => {
    if (finished || firedThisTurn) return;
    const shot = fire(game, cell);
    if (shot.ok) setGame(shot.state);
  };

  const sunkBy = (player: Player) => FLEET.length - shipsAfloat(game, opponentOf(player));

  return (
    <div className={layout.stack}>
      <ScoreBoard
        cpu={{ active: !finished && viewer === 2, label: names[2], score: sunkBy(2) }}
        middle={t('play.battleship.sunkShips')}
        you={{ active: !finished && viewer === 1, label: names[1], score: sunkBy(1) }}
      />

      {finished ? (
        <div className={styles.reveal}>
          {([1, 2] as const).map((player) => (
            <figure className={styles.figure} key={player}>
              <figcaption>{t('play.battleship.revealCaption', { name: names[player] })}</figcaption>
              <BattleshipGrid
                cells={gridOf(player, true)}
                describeCell={() => ''}
                pictureLabel={t('play.battleship.revealCaption', { name: names[player] })}
                small
              />
            </figure>
          ))}
        </div>
      ) : (
        <>
          <h3 className={styles.heading}>{t('play.battleship.enemyWaters')}</h3>
          <BattleshipGrid
            cells={attackGrid}
            describeCell={(cell) => describeWaters(cell, attackGrid)}
            onPress={pressAttack}
            pressable={!firedThisTurn}
          />
          <h3 className={styles.heading}>{t('play.battleship.yourFleet')}</h3>
          <BattleshipGrid
            cells={gridOf(viewer, true)}
            describeCell={() => ''}
            pictureLabel={t('play.battleship.fleetPicture', { count: shipsAfloat(game, viewer) })}
            small
          />
        </>
      )}

      <div className={layout.actionSlot}>
        {firedThisTurn && !finished && (
          <Button
            icon="next"
            iconAfter
            onClick={() => setHandOver({ player: game.turn, purpose: 'battle' })}
            variant="accent"
          >
            {t('play.battleship.endTurn')}
          </Button>
        )}
      </div>
      <StatusLine tone={status.tone}>{status.text}</StatusLine>
    </div>
  );
}

Battleship.displayName = 'Battleship';

export default Battleship;
