'use client';

import classNames from 'classnames';
import { useMemo, useState } from 'react';

import type { GameProps, GameResult } from '@/types/game';

import ScoreBoard from '@/components/atoms/score-board/score-board';
import StatusLine from '@/components/atoms/status-line/status-line';
import { useT } from '@/libraries/contexts/i18n-context';
import { useCpuTurn } from '@/libraries/hooks/use-cpu-turn';
import { useMatchResult } from '@/libraries/hooks/use-match-result';
import { useOnlineTurns } from '@/libraries/hooks/use-online-turns';
import { useSideNames } from '@/libraries/hooks/use-side-names';
import { useTurnCue } from '@/libraries/hooks/use-turn-cue';
import { type IndexMove, parseIndexMove } from '@/libraries/utilities/online-moves';
import { opponentOf, outcomeFor, type Player } from '@/libraries/utilities/two-player';
import layout from '@/styles/layout.module.scss';

import {
  chooseCpuPit,
  FIRST_STORE,
  firstPitOf,
  newGame,
  PITS_PER_PLAYER,
  PLACE_COUNT,
  playablePits,
  SECOND_STORE,
  sow,
  storeOf,
} from './mancala.logic';
import styles from './mancala.module.scss';

/** The places in the order they are drawn: player 2's pits run right to left along the top. */
const TOP_ROW = Array.from(
  { length: PITS_PER_PLAYER },
  (_, offset) => firstPitOf(2) + PITS_PER_PLAYER - 1 - offset
);
const BOTTOM_ROW = Array.from({ length: PITS_PER_PLAYER }, (_, offset) => firstPitOf(1) + offset);

const parsePit = (payload: unknown) => parseIndexMove(payload, PLACE_COUNT);

function Mancala({ difficulty, mode, onFinish, online, players }: GameProps) {
  const { t } = useT();
  const [state, setState] = useState(newGame);
  const { isOnline, localPlayer, sendMove } = useOnlineTurns({
    online,
    onRemoteMove: handleRemoteMove,
    parseMove: parsePit,
  });
  const isAgainstCpu = mode === 'cpu';
  const names = useSideNames({ isAgainstCpu, isOnline, players });
  const playing = state.status === 'playing';
  const isMyTurn = (!isOnline && !isAgainstCpu) || state.turn === localPlayer;
  useTurnCue(isOnline && playing && isMyTurn);
  const playable = useMemo(() => new Set(isMyTurn ? playablePits(state) : []), [state, isMyTurn]);

  useCpuTurn({
    isCpuTurn: isAgainstCpu && state.status === 'playing' && state.turn === 2,
    onTurn: playCpuTurn,
    position: state,
  });

  function playCpuTurn() {
    const pit = chooseCpuPit(state, difficulty);
    const sown = pit === undefined ? undefined : sow(state, pit);
    if (sown?.ok) setState(sown.state);
  }

  const result = useMemo<GameResult | null>(() => {
    if (state.status === 'playing') return null;
    return {
      outcome: outcomeFor(state.winner, localPlayer),
      summary: t('play.mancala.finalScore', {
        first: state.places[FIRST_STORE] ?? 0,
        second: state.places[SECOND_STORE] ?? 0,
      }),
    };
  }, [state, t, localPlayer]);
  useMatchResult(result, onFinish);

  /** A pit another person chose on their device. */
  function handleRemoteMove(move: IndexMove, player: Player) {
    if (state.turn !== player) return;
    const sown = sow(state, move.index);
    if (sown.ok) setState(sown.state);
  }

  const choose = (place: number) => {
    if (!isMyTurn) return;
    const move = sow(state, place);
    if (!move.ok) return;
    setState(move.state);
    if (isOnline) sendMove({ index: place });
  };

  const status = (() => {
    if (state.status === 'won' && state.winner) {
      return {
        text: t('play.mancala.winner', { name: names[state.winner] }),
        tone: state.winner === 1 ? ('you' as const) : ('cpu' as const),
      };
    }
    if (state.status === 'draw') return { text: t('play.mancala.draw'), tone: 'neutral' as const };
    const last = state.lastMove;
    const tone = state.turn === 1 ? ('you' as const) : ('cpu' as const);
    if (!last) return { text: t('play.mancala.turn', { name: names[state.turn] }), tone };
    if (last.extraTurn) {
      return {
        text: t('play.mancala.extraTurn', { name: names[last.player], pit: last.pitNumber }),
        tone,
      };
    }
    if (last.captured > 0) {
      return {
        text: t('play.mancala.captured', {
          count: last.captured,
          name: names[last.player],
          next: names[opponentOf(last.player)],
        }),
        tone,
      };
    }
    return {
      text: t('play.mancala.played', {
        name: names[last.player],
        next: names[opponentOf(last.player)],
        pit: last.pitNumber,
      }),
      tone,
    };
  })();

  const renderPit = (place: number) => {
    const owner: Player = place < FIRST_STORE ? 1 : 2;
    const pitNumber = place - firstPitOf(owner) + 1;
    const stones = state.places[place] ?? 0;
    return (
      <button
        aria-label={t('play.mancala.pitLabel', {
          count: stones,
          name: names[owner],
          pit: pitNumber,
        })}
        className={classNames(
          styles.pit,
          owner === 1 ? styles.first : styles.second,
          playable.has(place) && styles.playable
        )}
        disabled={!playable.has(place)}
        key={place}
        onClick={() => choose(place)}
        type="button"
      >
        {stones}
      </button>
    );
  };

  const renderStore = (player: Player) => (
    <div
      aria-label={t('play.mancala.storeLabel', {
        count: state.places[storeOf(player)] ?? 0,
        name: names[player],
      })}
      className={classNames(styles.store, player === 1 ? styles.first : styles.second)}
      role="group"
    >
      {state.places[storeOf(player)] ?? 0}
    </div>
  );

  return (
    <div className={layout.stack}>
      <ScoreBoard
        cpu={{
          active: playing && state.turn === 2,
          label: names[2],
          score: state.places[SECOND_STORE] ?? 0,
        }}
        middle={t('play.mancala.stores')}
        you={{
          active: playing && state.turn === 1,
          label: names[1],
          score: state.places[FIRST_STORE] ?? 0,
        }}
      />

      <div aria-label={t('play.mancala.boardLabel')} className={styles.board} role="group">
        <div className={styles.leftStore}>{renderStore(2)}</div>
        <div className={classNames(styles.row, styles.topRow)}>{TOP_ROW.map(renderPit)}</div>
        <div className={classNames(styles.row, styles.bottomRow)}>{BOTTOM_ROW.map(renderPit)}</div>
        <div className={styles.rightStore}>{renderStore(1)}</div>
      </div>

      <StatusLine tone={status.tone}>{status.text}</StatusLine>
    </div>
  );
}

Mancala.displayName = 'Mancala';

export default Mancala;
