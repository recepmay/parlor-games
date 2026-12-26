'use client';

import classNames from 'classnames';
import { useEffect, useRef, useState } from 'react';

import type { Player } from '@/libraries/utilities/game/two-player';
import type { GameProps } from '@/types/game';

import ScoreBoard from '@/components/atoms/score-board/score-board';
import StatusLine from '@/components/atoms/status-line/status-line';
import Button from '@/components/molecules/button/button';
import { useT } from '@/libraries/contexts/i18n-context';
import { useLater } from '@/libraries/hooks/browser/use-later';
import { useTurnCue } from '@/libraries/hooks/game/use-turn-cue';
import { useOnlineTurns } from '@/libraries/hooks/online/use-online-turns';
import layout from '@/styles/layout.module.scss';

import Hand from './components/hand';
import { chooseCpuMove, compareMoves, isMove, type Move, MOVES } from './rock-paper-scissors.logic';
import styles from './rock-paper-scissors.module.scss';

const ROUNDS_TO_WIN = 2;

interface MovePayload {
  move: Move;
}

type Phase = 'handOver' | 'pickFirst' | 'pickSecond' | 'reveal' | 'waitForOpponent';

interface Reveal {
  first: Move;
  second: Move;
  winner: 'draw' | 'first' | 'second';
}

/** A pick from the network is only trusted when it names one of the three moves. */
function parsePick(payload: unknown): MovePayload | null {
  if (typeof payload !== 'object' || payload === null) return null;
  const { move } = payload as { move?: unknown };

  return isMove(move) ? { move } : null;
}

function RockPaperScissors({ difficulty, mode, onFinish, online, players }: GameProps) {
  const { t } = useT();
  const later = useLater();

  const {
    isOnline,
    sendMove,
    viewer: localPlayer,
  } = useOnlineTurns({
    online,
    onRemoteMove: handleRemoteMove,
    parseMove: parsePick,
  });

  const local = mode === 'local';
  const [phase, setPhase] = useState<Phase>('pickFirst');
  const [firstPick, setFirstPick] = useState<Move | null>(null);
  const [reveal, setReveal] = useState<null | Reveal>(null);
  const [scores, setScores] = useState({ first: 0, second: 0 });
  const history = useRef<Move[]>([]);
  // Online, both people choose at the same time, so a pick can arrive before this one is made.
  const ownPick = useRef<Move | null>(null);
  const opponentPick = useRef<Move | null>(null);
  const nextRef = useRef<HTMLButtonElement>(null);

  const matchOver = scores.first >= ROUNDS_TO_WIN || scores.second >= ROUNDS_TO_WIN;
  useTurnCue(isOnline && phase === 'reveal' && !matchOver);
  const opponentSeatIndex = localPlayer === 1 ? 1 : 0;

  const names = {
    first: isOnline
      ? (players[localPlayer - 1]?.name ?? t('common.you'))
      : local
        ? (players[0]?.name ?? t('common.player1'))
        : t('common.you'),
    second: isOnline
      ? (players[opponentSeatIndex]?.name ?? t('common.player2'))
      : local
        ? (players[1]?.name ?? t('common.player2'))
        : t('common.cpu'),
  };

  const show = (first: Move, second: Move) => {
    const winner = compareMoves(first, second);
    setReveal({ first, second, winner });
    setScores((previousScores) => ({
      first: previousScores.first + (winner === 'first' ? 1 : 0),
      second: previousScores.second + (winner === 'second' ? 1 : 0),
    }));
    setPhase('reveal');
  };

  /** Shows the round once both people have chosen, and starts the next one clean. */
  const revealOnlineRound = () => {
    if (!ownPick.current || !opponentPick.current) return;
    show(ownPick.current, opponentPick.current);
    ownPick.current = null;
    opponentPick.current = null;
  };

  /** The other person's pick, or, after a refresh, one this person made before it. */
  function handleRemoteMove(payload: MovePayload, player: Player) {
    if (player === localPlayer) {
      ownPick.current = payload.move;
      setReveal(null);
      setPhase('waitForOpponent');
      revealOnlineRound();

      return;
    }

    if (opponentPick.current) return;
    opponentPick.current = payload.move;
    revealOnlineRound();
  }

  const pick = (move: Move) => {
    if (isOnline) {
      if (phase !== 'pickFirst') return;
      ownPick.current = move;
      sendMove({ move });
      setPhase('waitForOpponent');
      revealOnlineRound();

      return;
    }

    if (phase === 'pickFirst') {
      if (local) {
        setFirstPick(move);
        setPhase('handOver');
      } else {
        const cpu = chooseCpuMove(history.current, difficulty);
        history.current.push(move);
        show(move, cpu);
      }
    } else if (phase === 'pickSecond' && firstPick) {
      show(firstPick, move);
    }
  };

  useEffect(() => {
    if (phase === 'reveal') nextRef.current?.focus();
  }, [phase]);

  const summary =
    local || isOnline
      ? t('race.summaryNamed', {
          first: names.first,
          firstScore: scores.first,
          second: names.second,
          secondScore: scores.second,
        })
      : t('race.summary', { cpu: scores.second, you: scores.first });

  useEffect(() => {
    if (!matchOver) return;

    return later(() => {
      onFinish({
        outcome: scores.first > scores.second ? 'win' : 'lose',
        summary,
      });
    }, 1400);
  }, [matchOver, scores, later, onFinish, summary]);

  const nextRound = () => {
    setFirstPick(null);
    setReveal(null);
    setPhase('pickFirst');
  };

  const status = (() => {
    if (phase === 'reveal' && reveal) {
      if (reveal.winner === 'draw')
        return { text: t('play.rockPaperScissors.draw'), tone: 'neutral' as const };

      return {
        text:
          reveal.winner === 'first' && !local
            ? t('play.rockPaperScissors.roundWonYou')
            : t('play.rockPaperScissors.roundWon', { name: names[reveal.winner] }),
        tone: reveal.winner === 'first' ? ('you' as const) : ('cpu' as const),
      };
    }

    if (phase === 'waitForOpponent')
      return {
        text: t('play.rockPaperScissors.waiting', { name: names.second }),
        tone: 'neutral' as const,
      };
    if (phase === 'handOver')
      return {
        text: t('play.rockPaperScissors.handOver', { name: names.second }),
        tone: 'neutral' as const,
      };
    if (phase === 'pickSecond')
      return {
        text: t('play.rockPaperScissors.pick', { name: names.second }),
        tone: 'cpu' as const,
      };

    return { text: t('play.rockPaperScissors.pick', { name: names.first }), tone: 'you' as const };
  })();

  const picking = phase === 'pickFirst' || phase === 'pickSecond';

  return (
    <div className={layout.stack}>
      <ScoreBoard
        cpu={{ label: names.second, score: scores.second }}
        middle={t('play.rockPaperScissors.firstTo', { count: ROUNDS_TO_WIN })}
        you={{ label: names.first, score: scores.first }}
      />

      <div aria-live="polite" className={styles.arena}>
        <Slot label={names.first} move={reveal?.first} tone="you" />

        <span className={styles.versus}>{t('play.rockPaperScissors.versus')}</span>

        <Slot label={names.second} move={reveal?.second} tone="cpu" />
      </div>

      <StatusLine tone={status.tone}>{status.text}</StatusLine>

      <div className={styles.controls}>
        <div
          aria-label={t('play.rockPaperScissors.chooseMove')}
          className={classNames(styles.moves, !picking && styles.movesDimmed)}
          inert={!picking}
          role="group"
        >
          {MOVES.map((move) => (
            <button className={styles.move} key={move} onClick={() => pick(move)} type="button">
              <Hand className={styles.moveArt} move={move} />

              <span>{t(`play.rockPaperScissors.move.${move}`)}</span>
            </button>
          ))}
        </div>

        {phase === 'handOver' && (
          <div className={styles.controlAction}>
            <Button icon="next" iconAfter onClick={() => setPhase('pickSecond')} variant="accent">
              {t('play.rockPaperScissors.ready', { name: names.second })}
            </Button>
          </div>
        )}

        {phase === 'reveal' && !matchOver && (
          <div className={styles.controlAction}>
            <Button icon="next" iconAfter onClick={nextRound} ref={nextRef} variant="accent">
              {reveal?.winner === 'draw'
                ? t('play.rockPaperScissors.replay')
                : t('play.rockPaperScissors.nextRound')}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

function Slot({ label, move, tone }: { label: string; move?: Move; tone: 'cpu' | 'you' }) {
  const { t } = useT();

  return (
    <div className={classNames(styles.slot, styles[tone])}>
      <span className={styles.slotLabel}>{label}</span>

      <div className={classNames(styles.slotArt, move && styles.landed)} key={move ?? 'hidden'}>
        {move ? (
          <Hand className={styles.revealed} move={move} />
        ) : (
          <span className={styles.hidden}>{t('play.rockPaperScissors.hidden')}</span>
        )}
      </div>

      <span
        aria-hidden={!move}
        className={classNames(styles.slotMove, !move && styles.slotMoveEmpty)}
      >
        {move ? t(`play.rockPaperScissors.move.${move}`) : '\u00a0'}
      </span>
    </div>
  );
}

RockPaperScissors.displayName = 'RockPaperScissors';

export default RockPaperScissors;
