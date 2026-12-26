'use client';

import classNames from 'classnames';
import { useEffect, useRef, useState } from 'react';

import type { GameProps } from '@/types/game';

import ScoreBoard from '@/components/atoms/score-board/score-board';
import StatusLine from '@/components/atoms/status-line/status-line';
import Button from '@/components/molecules/button/button';
import StartGate from '@/components/molecules/start-gate/start-gate';
import { useT } from '@/libraries/contexts/i18n-context';
import { focusOnMount } from '@/libraries/utilities/browser/focus';
import layout from '@/styles/layout.module.scss';

import {
  buildSchedule,
  claimByPlayer,
  type Claims,
  claimsByCpu,
  DURATION_MS,
  FEEDBACK_MS,
  HOLE_COUNT,
  isLive,
  judge,
  POINTS,
  type Spawn,
  tally,
  type TargetKind,
} from './mole-hole.logic';
import styles from './mole-hole.module.scss';

type Phase = 'over' | 'playing' | 'ready';

/** Frame step for the clock. Hits are timed against the real clock, not this. */
const TICK_MS = 40;

function Art({ kind }: { kind: TargetKind }) {
  if (kind === 'bomb') return <Bomb />;

  return <Mole kind={kind} />;
}

function MoleHole({ difficulty, onFinish }: GameProps) {
  const { t } = useT();
  const [schedule] = useState(() => buildSchedule(difficulty));
  const [phase, setPhase] = useState<Phase>('ready');
  const [elapsed, setElapsed] = useState(0);
  const [claims, setClaims] = useState<Claims>({});
  const startedAt = useRef(0);

  const start = () => {
    startedAt.current = performance.now();
    setPhase('playing');
  };

  useEffect(() => {
    if (phase !== 'playing') return;

    const timer = window.setInterval(() => {
      const time = Math.min(performance.now() - startedAt.current, DURATION_MS);
      setElapsed(time);
      setClaims((current) => claimsByCpu(current, schedule, time));
      if (time >= DURATION_MS) setPhase('over');
    }, TICK_MS);

    return () => window.clearInterval(timer);
  }, [phase, schedule]);

  const tap = (hole: number) => {
    if (phase !== 'playing') return;
    const time = performance.now() - startedAt.current;
    setClaims((current) => {
      const spawn = schedule.find(
        (otherSpawn) => otherSpawn.hole === hole && isLive(otherSpawn, current, time)
      );

      return spawn ? claimByPlayer(current, spawn, time) : current;
    });
  };

  // Keys 1-9 tap the holes in reading order, matching the 3x3 grid.
  useEffect(() => {
    if (phase !== 'playing') return;

    const onKey = (event: KeyboardEvent) => {
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
      const hole = Number(event.key) - 1;
      if (Number.isInteger(hole) && hole >= 0 && hole < HOLE_COUNT) tap(hole);
    };

    window.addEventListener('keydown', onKey);

    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- tap only reads phase and refs/functional state
  }, [phase, schedule]);

  const score = tally(claims, schedule);
  const outcome = judge(score.you, score.cpu);
  const secondsLeft = Math.ceil((DURATION_MS - elapsed) / 1000);

  const visibleSpawn = (hole: number): Spawn | undefined =>
    schedule.find((spawn) => {
      if (spawn.hole !== hole || elapsed < spawn.at) return false;
      const claim = claims[spawn.id];

      return elapsed < (claim ? claim.at + FEEDBACK_MS : spawn.at + spawn.life);
    });

  const status = (() => {
    if (phase === 'ready')
      return { text: t('play.moleHole.readyPrompt'), tone: 'neutral' as const };
    if (phase === 'playing')
      return { text: t('play.moleHole.playPrompt'), tone: 'neutral' as const };
    if (outcome === 'win') return { text: t('play.moleHole.overWin'), tone: 'you' as const };
    if (outcome === 'lose') return { text: t('play.moleHole.overLose'), tone: 'cpu' as const };

    return { text: t('play.moleHole.overDraw'), tone: 'neutral' as const };
  })();

  return (
    <div className={layout.stack}>
      <ScoreBoard
        cpu={{ label: t('common.cpu'), score: score.cpu }}
        middle={t('play.moleHole.timeLeft', {
          seconds: phase === 'ready' ? DURATION_MS / 1000 : secondsLeft,
        })}
        you={{ label: t('common.you'), score: score.you }}
      />

      <StartGate
        className={styles.gate}
        isWaiting={phase === 'ready'}
        label={t('play.moleHole.start')}
        onStart={start}
      >
        <div aria-label={t('play.moleHole.lawnLabel')} className={styles.lawn} role="group">
          {Array.from({ length: HOLE_COUNT }, (_, hole) => {
            const spawn = visibleSpawn(hole);
            const claim = spawn ? claims[spawn.id] : undefined;

            const label =
              spawn && !claim
                ? t(`play.moleHole.hole.${spawn.kind}`, { number: hole + 1 })
                : t('play.moleHole.holeLabel', { number: hole + 1 });

            return (
              <button
                aria-label={label}
                className={styles.hole}
                disabled={phase !== 'playing'}
                key={hole}
                onClick={(event) => {
                  // Keyboard activation only; pointer taps were already handled on press.
                  if (event.detail === 0) tap(hole);
                }}
                onPointerDown={(event) => {
                  if (event.pointerType !== 'mouse' || event.button === 0) tap(hole);
                }}
                type="button"
              >
                <span className={styles.pit} />

                {spawn && (
                  // Keyed by spawn so each pop-up replays its rise animation.
                  <span
                    className={classNames(
                      styles.target,
                      claim && styles.claimed,
                      claim?.by === 'you' && styles.byYou,
                      claim?.by === 'cpu' && styles.byCpu
                    )}
                    key={spawn.id}
                  >
                    <Art kind={spawn.kind} />
                  </span>
                )}

                <span className={styles.mound} />

                {spawn && claim && (
                  <span
                    aria-hidden="true"
                    className={classNames(
                      styles.points,
                      spawn.kind === 'bomb' && styles.penalty,
                      claim.by === 'cpu' && styles.pointsCpu
                    )}
                  >
                    {POINTS[spawn.kind] > 0
                      ? t('play.moleHole.hitPlus', { points: POINTS[spawn.kind] })
                      : t('play.moleHole.hitMinus', { points: -POINTS[spawn.kind] })}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </StartGate>

      <StatusLine tone={status.tone}>{status.text}</StatusLine>

      <div className={layout.actionSlot}>
        {phase === 'over' && (
          <Button
            icon="next"
            iconAfter
            onClick={() =>
              onFinish({ outcome, summary: t('race.summary', { cpu: score.cpu, you: score.you }) })
            }
            ref={focusOnMount}
          >
            {t('race.seeResult')}
          </Button>
        )}
      </div>

      <p
        className={classNames(
          layout.hint,
          layout.keyboardHint,
          phase === 'over' && layout.hintHidden
        )}
      >
        {t('play.moleHole.keysHint')}
      </p>
    </div>
  );
}

const MOLE_LOOK = {
  golden: { body: '#f2b705', nose: '#ff8fb0' },
  mole: { body: '#8a5a3a', nose: '#f4a3b4' },
  sick: { body: '#8fa87c', nose: '#c9d6a8' },
} as const;

function Bomb() {
  return (
    <svg aria-hidden="true" className={styles.art} viewBox="0 0 80 70">
      <path
        d="M46 14 Q52 6 60 8"
        fill="none"
        stroke="#c9b89a"
        strokeLinecap="round"
        strokeWidth="4"
      />

      <circle cx="62" cy="8" fill="#ff7a1a" r="5" />

      <circle cx="40" cy="42" fill="#2a2a3d" r="26" />

      <ellipse cx="31" cy="32" fill="#fff" opacity="0.25" rx="7" ry="5" />
    </svg>
  );
}

function Mole({ kind }: { kind: Exclude<TargetKind, 'bomb'> }) {
  const { body, nose } = MOLE_LOOK[kind];

  return (
    <svg aria-hidden="true" className={styles.art} viewBox="0 0 80 70">
      <path d="M8 70 C8 28 22 8 40 8 C58 8 72 28 72 70 Z" fill={body} />

      {kind === 'golden' && (
        <>
          <path
            d="M22 18 C28 12 34 10 40 10"
            fill="none"
            opacity="0.8"
            stroke="#fff6c2"
            strokeLinecap="round"
            strokeWidth="4"
          />

          <path d="M60 6 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2z" fill="#fff" />
        </>
      )}

      {kind === 'sick' ? (
        <>
          <path
            d="M25 31 l9 7 m0 -7 l-9 7 M46 31 l9 7 m0 -7 l-9 7"
            stroke="#1d130c"
            strokeLinecap="round"
            strokeWidth="3"
          />

          <path
            d="M33 54 Q40 48 47 54"
            fill="none"
            stroke="#1d130c"
            strokeLinecap="round"
            strokeWidth="3"
          />

          <path d="M66 22 q4 6 0 9 q-4 -3 0 -9z" fill="#9fd6ff" />
        </>
      ) : (
        <>
          <ellipse cx="30" cy="34" fill="#fff" rx="4" ry="5" />

          <ellipse cx="50" cy="34" fill="#fff" rx="4" ry="5" />

          <circle cx="30" cy="35" fill="#1d130c" r="2" />

          <circle cx="50" cy="35" fill="#1d130c" r="2" />
        </>
      )}

      <ellipse cx="40" cy="46" fill={nose} opacity={kind === 'sick' ? 0.9 : 1} rx="9" ry="7" />
    </svg>
  );
}

MoleHole.displayName = 'MoleHole';

export default MoleHole;
