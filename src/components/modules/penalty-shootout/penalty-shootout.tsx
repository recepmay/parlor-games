'use client';

import classNames from 'classnames';
import { type CSSProperties, useEffect, useMemo, useRef, useState } from 'react';

import type { GameProps } from '@/types/game';

import StatusLine from '@/components/atoms/status-line/status-line';
import { useT } from '@/libraries/contexts/i18n-context';
import { useLater } from '@/libraries/hooks/browser/use-later';
import { chance } from '@/libraries/utilities/game/random';
import layout from '@/styles/layout.module.scss';

import {
  chooseDive,
  chooseShot,
  isSaved,
  nextKicker,
  REGULATION_KICKS,
  shootoutWinner,
  type Zone,
  ZONES,
} from './penalty-shootout.logic';
import styles from './penalty-shootout.module.scss';

interface Attempt {
  dive: Zone;
  goal: boolean;
  shot: Zone;
}

type Phase = 'choose' | 'done' | 'flight';

/** Target position of the ball and keeper for each corner, as % of the goal mouth. */
const POSITION: Record<Zone, { x: number; y: number }> = {
  bottomLeft: { x: 16, y: 74 },
  bottomRight: { x: 84, y: 74 },
  topLeft: { x: 16, y: 24 },
  topRight: { x: 84, y: 24 },
};

function PenaltyShootout({ difficulty, onFinish }: GameProps) {
  const { t } = useT();
  const later = useLater();
  const youFirst = useMemo(() => chance(0.5), []);
  const [phase, setPhase] = useState<Phase>('choose');
  const [youKicks, setYouKicks] = useState<boolean[]>([]);
  const [cpuKicks, setCpuKicks] = useState<boolean[]>([]);
  const [last, setLast] = useState<Attempt | null>(null);
  const yourShots = useRef<Zone[]>([]);
  const yourDives = useRef<Zone[]>([]);

  // A is whoever kicks first; map to you/CPU.
  const firstKicks = youFirst ? youKicks : cpuKicks;
  const secondKicks = youFirst ? cpuKicks : youKicks;

  const kicker: 'cpu' | 'you' =
    (nextKicker(firstKicks, secondKicks) === 'first') === youFirst ? 'you' : 'cpu';

  const winnerSide = shootoutWinner(firstKicks, secondKicks);
  const youWon = winnerSide ? (winnerSide === 'first') === youFirst : null;

  const resolve = (shot: Zone, dive: Zone, shooter: 'cpu' | 'you') => {
    const goal = !isSaved(shot, dive);
    setLast({ dive, goal, shot });
    setPhase('flight');
    later(() => {
      if (shooter === 'you') setYouKicks((previousYouKicks) => [...previousYouKicks, goal]);
      else setCpuKicks((previousCpuKicks) => [...previousCpuKicks, goal]);
      setPhase('done');
    }, 1300);
  };

  const choose = (zone: Zone) => {
    if (phase !== 'choose' || winnerSide) return;

    if (kicker === 'you') {
      yourShots.current.push(zone);
      resolve(zone, chooseDive(yourShots.current.slice(0, -1), difficulty), 'you');
    } else {
      yourDives.current.push(zone);
      resolve(chooseShot(yourDives.current.slice(0, -1), difficulty), zone, 'cpu');
    }
  };

  // After a kick has been shown, either finish or move on to the next one.
  useEffect(() => {
    if (phase !== 'done') return;

    if (winnerSide) {
      return later(
        () =>
          onFinish({
            outcome: youWon ? 'win' : 'lose',
            summary: t('race.summary', {
              cpu: cpuKicks.filter(Boolean).length,
              you: youKicks.filter(Boolean).length,
            }),
          }),
        1400
      );
    }

    return later(() => setPhase('choose'), 900);
  }, [phase, winnerSide, youWon, youKicks, cpuKicks, later, onFinish, t]);

  const status = (() => {
    if (phase === 'choose') {
      return kicker === 'you'
        ? { text: t('play.penaltyShootout.pickShot'), tone: 'you' as const }
        : { text: t('play.penaltyShootout.pickDive'), tone: 'cpu' as const };
    }

    if (!last) return { text: '', tone: 'neutral' as const };
    if (phase === 'flight')
      return { text: t('play.penaltyShootout.kick'), tone: 'neutral' as const };
    if (winnerSide)
      return {
        text: youWon ? t('play.penaltyShootout.youWin') : t('play.penaltyShootout.cpuWins'),
        tone: youWon ? ('you' as const) : ('cpu' as const),
      };

    return last.goal
      ? { text: t('play.penaltyShootout.goal'), tone: 'success' as const }
      : { text: t('play.penaltyShootout.saved'), tone: 'danger' as const };
  })();

  const showFlight = last !== null && phase !== 'choose';
  const ball = showFlight ? POSITION[last.goal ? last.shot : last.shot] : { x: 50, y: 118 };
  const keeper = showFlight ? POSITION[last.dive] : { x: 50, y: 62 };

  return (
    <div className={layout.stack}>
      <div className={styles.tracker}>
        <Tracker kicks={youKicks} label={t('common.you')} tone="you" />

        <Tracker kicks={cpuKicks} label={t('common.cpu')} tone="cpu" />
      </div>

      <div className={styles.pitch}>
        <div aria-label={t('play.penaltyShootout.goalLabel')} className={styles.goal} role="group">
          <div aria-hidden="true" className={styles.net} />

          <div
            className={styles.keeper}
            style={
              {
                '--kx': `${keeper.x}%`,
                '--ky': `${keeper.y}%`,
                '--tilt': showFlight ? (keeper.x < 50 ? '-55deg' : '55deg') : '0deg',
              } as CSSProperties
            }
          >
            <span className={styles.head} />

            <span className={styles.body} />
          </div>

          <div
            aria-hidden="true"
            className={classNames(styles.ball, showFlight && styles.flying)}
            style={{ '--bx': `${ball.x}%`, '--by': `${ball.y}%` } as CSSProperties}
          />

          {ZONES.map((zone) => (
            <button
              aria-label={t(`play.penaltyShootout.zone.${zone}`)}
              className={classNames(styles.zone, styles[zone])}
              disabled={phase !== 'choose' || Boolean(winnerSide)}
              key={zone}
              onClick={() => choose(zone)}
              type="button"
            >
              <span aria-hidden="true" className={styles.target} />
            </button>
          ))}
        </div>

        <div aria-hidden="true" className={styles.spot} />
      </div>

      <StatusLine tone={status.tone}>{status.text}</StatusLine>
    </div>
  );
}

function Tracker({
  kicks,
  label,
  tone,
}: {
  kicks: readonly boolean[];
  label: string;
  tone: 'cpu' | 'you';
}) {
  const { t } = useT();

  const slots = Math.max(
    REGULATION_KICKS,
    kicks.length + (kicks.length >= REGULATION_KICKS ? 1 : 0)
  );

  return (
    <div className={classNames(styles.row, styles[tone])}>
      <span className={styles.rowLabel}>{label}</span>

      <ol className={styles.pips}>
        {Array.from({ length: slots }, (_, index) => {
          const result = kicks[index];

          const text =
            result === undefined
              ? t('play.penaltyShootout.pending')
              : result
                ? t('play.penaltyShootout.pipGoal')
                : t('play.penaltyShootout.pipMiss');

          return (
            <li
              aria-label={text}
              className={classNames(
                styles.pip,
                result === true && styles.pipGoal,
                result === false && styles.pipMiss
              )}
              key={index}
            />
          );
        })}
      </ol>

      <span className={styles.rowScore}>{kicks.filter(Boolean).length}</span>
    </div>
  );
}

PenaltyShootout.displayName = 'PenaltyShootout';

export default PenaltyShootout;
