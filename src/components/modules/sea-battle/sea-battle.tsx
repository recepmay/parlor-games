'use client';

import { useMemo, useState } from 'react';

import type { GameProps, GameResult, OnlineMatch } from '@/types/game';

import StatusLine from '@/components/atoms/status-line/status-line';
import Button from '@/components/molecules/button/button';
import PassScreen from '@/components/molecules/pass-screen/pass-screen';
import { useT } from '@/libraries/contexts/i18n-context';
import { useCpuTurn } from '@/libraries/hooks/game/use-cpu-turn';
import { useMatchResult } from '@/libraries/hooks/game/use-match-result';
import { useSideNames } from '@/libraries/hooks/game/use-side-names';
import { useTurnCue } from '@/libraries/hooks/game/use-turn-cue';
import { useOnlineTurns } from '@/libraries/hooks/online/use-online-turns';
import { opponentOf, outcomeFor, type Player } from '@/libraries/utilities/game/two-player';
import { playerOfSeat } from '@/libraries/utilities/online/online-moves';
import layout from '@/styles/layout.module.scss';

import BattleView from './components/battle-view';
import FleetPlacement from './components/fleet-placement';
import SeaBattleGrid from './components/sea-battle-grid';
import { chooseCpuShot, enemyWatersOf } from './sea-battle.cpu';
import {
  beginBattle,
  BOARD_CELL_COUNT,
  columnOf,
  confirmFleet,
  fire,
  newGame,
  placeFleetRandomly,
  receiveReport,
  revealFleet,
  rowOf,
  type SeaBattleState,
} from './sea-battle.logic';
import { type BattleMessage, parseBattleMessage, parseFleet } from './sea-battle.messages';
import styles from './sea-battle.module.scss';
import { SHIP_NAME_KEYS } from './sea-battle.ship-names';

interface HandOver {
  player: Player;
  purpose: 'battle' | 'placing';
}

const toneOf = (player: Player) => (player === 1 ? 'you' : 'cpu');

function SeaBattle({ difficulty, mode, onFinish, online, players }: GameProps) {
  const { t } = useT();
  const [game, setGame] = useState<SeaBattleState>(() => startingGame(online));

  const {
    isOnline,
    sendMove,
    viewer: localPlayer,
  } = useOnlineTurns({
    online,
    onRemoteMove: handleRemoteMessage,
    parseMove: parseBattleMessage,
  });

  const isAgainstCpu = mode === 'cpu';
  const isShared = !isOnline && !isAgainstCpu;
  const names = useSideNames({ isAgainstCpu, players });

  /** While set, only the hand-over screen is drawn, so that no board is on screen between players. */
  const [handOver, setHandOver] = useState<HandOver | null>(
    isShared ? { player: 1, purpose: 'placing' } : null
  );

  const [sharedViewer, setSharedViewer] = useState<Player>(1);

  /** Online, who has said that their fleet is in place. */
  const [readiness, setReadiness] = useState<Readonly<Record<Player, boolean>>>({
    1: false,
    2: false,
  });

  /** Online, the cell this person fired at, until the other device says what was there. */
  const [pendingShot, setPendingShot] = useState<null | number>(null);
  const viewer = isShared ? sharedViewer : localPlayer;
  const enemy = opponentOf(viewer);
  const isFinished = game.phase === 'finished';
  useTurnCue(isOnline && game.phase === 'battle' && game.turn === localPlayer);

  useCpuTurn({
    isCpuTurn: isAgainstCpu && game.phase === 'battle' && game.turn === 2,
    onTurn: () => fireAt(chooseCpuShot(enemyWatersOf(game, 1), difficulty)),
    position: game,
  });

  const result = useMemo<GameResult | null>(() => {
    if (!isFinished) return null;

    return {
      outcome: outcomeFor(game.winner, localPlayer),
      summary: t('play.seaBattle.finalSummary', {
        shots: game.winner ? game.shotsReceived[opponentOf(game.winner)].length : 0,
      }),
    };
  }, [game, isFinished, localPlayer, t]);

  useMatchResult(result, onFinish);

  /** Fires for whoever's turn it is, at a fleet this device knows. */
  function fireAt(cell: number) {
    const shot = fire(game, cell);
    if (shot.ok) setGame(shot.state);
  }

  function markReady(player: Player) {
    const nextReadiness = { ...readiness, [player]: true };
    setReadiness(nextReadiness);
    if (nextReadiness[1] && nextReadiness[2]) setGame(beginBattle(game));
  }

  /**
   * A message from the other device. After a refresh this person's own messages are played back too:
   * they restore what was going on, and are not answered again.
   */
  function handleRemoteMessage(message: BattleMessage, player: Player) {
    const isOwn = player === localPlayer;

    if (message.kind === 'ready') {
      markReady(player);
    } else if (message.kind === 'shot') {
      if (game.phase !== 'battle' || game.turn !== player) return;

      if (isOwn) {
        setPendingShot(message.cell);

        return;
      }

      const shot = fire(game, message.cell);
      if (!shot.ok) return;
      setGame(shot.state);
      const { lastShot } = shot.state;
      const sunkShip = shot.state.fleets[localPlayer].find((ship) => ship.id === lastShot?.shipId);
      sendMove({
        cell: message.cell,
        kind: 'report',
        outcome: lastShot?.outcome ?? 'miss',
        ship: sunkShip ?? null,
      });
    } else if (message.kind === 'report') {
      if (isOwn || game.turn !== localPlayer || message.cell !== pendingShot) return;
      const answered = receiveReport(game, message);
      if (!answered.ok) return;
      setPendingShot(null);
      setGame(answered.state);

      if (answered.state.phase === 'finished') {
        sendMove({ fleet: answered.state.fleets[localPlayer], kind: 'fleet' });
      }
    } else if (!isOwn) {
      setGame(revealFleet(game, player, message.fleet));
    }
  }

  const confirmPlacement = () => {
    if (isOnline) {
      online?.writePrivateNote(game.fleets[localPlayer]);
      sendMove({ kind: 'ready' });
      markReady(localPlayer);

      return;
    }

    const confirmed = confirmFleet(game);
    if (!confirmed.ok) return;

    if (isAgainstCpu) {
      const started = confirmFleet(placeFleetRandomly(confirmed.state, Math.random));
      if (started.ok) setGame(started.state);

      return;
    }

    setGame(confirmed.state);
    setHandOver(
      confirmed.state.phase === 'battle'
        ? { player: 1, purpose: 'battle' }
        : { player: confirmed.state.placing, purpose: 'placing' }
    );
  };

  if (handOver) {
    const name = names[handOver.player];
    const other = names[opponentOf(handOver.player)];

    return (
      <div className={layout.stack}>
        <PassScreen
          buttonLabel={t('play.seaBattle.passReady', { name })}
          description={
            handOver.purpose === 'placing'
              ? t('play.seaBattle.passPlacing', { name, other })
              : t('play.seaBattle.passBattle', { name, other })
          }
          onReady={() => {
            setSharedViewer(handOver.player);
            setHandOver(null);
          }}
          title={t('play.seaBattle.passTitle', { name })}
          tone={toneOf(handOver.player)}
        />
      </div>
    );
  }

  if (game.phase === 'placing' && isOnline && readiness[localPlayer]) {
    const ownFleetCells = new Set(game.fleets[localPlayer].flatMap((ship) => ship.cells));

    return (
      <div className={layout.stack}>
        <h3 className={styles.heading}>{t('play.seaBattle.yourFleet')}</h3>

        <SeaBattleGrid
          cells={Array.from({ length: BOARD_CELL_COUNT }, (_, cell) => ({
            mark: null,
            ship: ownFleetCells.has(cell),
          }))}
          describeCell={() => ''}
          pictureLabel={t('play.seaBattle.yourFleet')}
        />

        <StatusLine>{t('play.seaBattle.waitForFleet', { name: names[enemy] })}</StatusLine>
      </div>
    );
  }

  if (game.phase === 'placing') {
    return (
      <FleetPlacement
        game={game}
        key={viewer}
        onChange={setGame}
        onReady={confirmPlacement}
        playerName={isShared ? names[viewer] : undefined}
        tone={toneOf(viewer)}
      />
    );
  }

  const isMyTurn = !isFinished && game.turn === viewer;
  const canFire = isMyTurn && pendingShot === null;
  /** On a shared device the turn ends with a button, so that the result of the shot can be read. */
  const isTurnOver = isShared && !isFinished && game.turn !== viewer;

  const lastShotText = (() => {
    const shot = game.lastShot;
    if (!shot) return null;

    const location = t('play.seaBattle.location', {
      column: columnOf(shot.cell) + 1,
      row: rowOf(shot.cell) + 1,
    });

    const name = names[shot.by];

    if (shot.outcome === 'sunk' && shot.shipId) {
      const ship = t(SHIP_NAME_KEYS[shot.shipId]);

      return t('play.seaBattle.shotSunk', { location, name, ship });
    }

    return shot.outcome === 'miss'
      ? t('play.seaBattle.shotMiss', { location, name })
      : t('play.seaBattle.shotHit', { location, name });
  })();

  const statusText = (() => {
    if (game.winner) return t('play.seaBattle.winner', { name: names[game.winner] });

    if (isShared) {
      return isTurnOver ? lastShotText : t('play.seaBattle.fire', { name: names[viewer] });
    }

    if (pendingShot !== null) return t('play.seaBattle.waitForAnswer', { name: names[enemy] });
    if (!isMyTurn) return lastShotText ?? t('play.seaBattle.waitForShot', { name: names[enemy] });

    return [lastShotText, t('play.seaBattle.fireOwn')].filter(Boolean).join(' ');
  })();

  const pressEnemyWaters = (cell: number) => {
    if (!canFire) return;

    if (!isOnline) {
      fireAt(cell);

      return;
    }

    if (game.shotsReceived[enemy].includes(cell)) return;
    setPendingShot(cell);
    sendMove({ cell, kind: 'shot' });
  };

  return (
    <BattleView
      canFire={canFire}
      game={game}
      names={names}
      onFire={pressEnemyWaters}
      viewer={viewer}
    >
      {isShared && (
        <div className={layout.actionSlot}>
          {isTurnOver && (
            <Button
              icon="next"
              iconAfter
              onClick={() => setHandOver({ player: game.turn, purpose: 'battle' })}
              variant="accent"
            >
              {t('play.seaBattle.endTurn')}
            </Button>
          )}
        </div>
      )}

      <StatusLine tone={toneOf(game.winner ?? viewer)}>{statusText}</StatusLine>
    </BattleView>
  );
}

/** Online, a person places only their own fleet, and gets it back after refreshing the page. */
function startingGame(online: OnlineMatch | undefined): SeaBattleState {
  if (!online) return newGame();
  const localPlayer = playerOfSeat(online.localSeatId);
  const game = newGame(localPlayer);
  const keptFleet = parseFleet(online.readPrivateNote());

  return keptFleet ? { ...game, fleets: { ...game.fleets, [localPlayer]: keptFleet } } : game;
}

SeaBattle.displayName = 'SeaBattle';

export default SeaBattle;
