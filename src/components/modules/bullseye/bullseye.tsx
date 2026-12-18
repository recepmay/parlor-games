'use client';

import classNames from 'classnames';
import { useRef, useState } from 'react';

import type { GameProps } from '@/types/game';

import ScoreBoard from '@/components/atoms/score-board/score-board';
import StatusLine from '@/components/atoms/status-line/status-line';
import Button from '@/components/molecules/button/button';
import StartGate from '@/components/molecules/start-gate/start-gate';
import { useT } from '@/libraries/contexts/i18n-context';
import { useGameLoop } from '@/libraries/hooks/use-game-loop';
import { useWindowKey } from '@/libraries/hooks/use-window-key';
import layout from '@/styles/layout.module.scss';

import {
  BOARD_CENTRE,
  BOARD_RADIUS,
  BOARD_SIZE,
  cpuThrow,
  distanceFromCentre,
  type Point,
  RING_COUNT,
  RING_WIDTH,
  ringPoints,
  ROUND_COUNT,
  roundWinner,
  type RoundWinner,
  SWEEP_PERIOD_MS,
  sweepPosition,
} from './bullseye.logic';
import styles from './bullseye.module.scss';

type Stage = 'aim-horizontal' | 'aim-vertical' | 'ready' | 'thrown';

interface Throw {
  cpu: Point;
  cpuDistance: number;
  winner: RoundWinner;
  you: Point;
  youDistance: number;
}

/** Each round the aim line gets a little faster. */
const SPEED_UP_PER_ROUND = 0.88;

function Bullseye({ difficulty, onFinish }: GameProps) {
  const { t } = useT();
  const [round, setRound] = useState(0);
  const [stage, setStage] = useState<Stage>('ready');
  const [elapsed, setElapsed] = useState(0);
  const [lockedX, setLockedX] = useState(BOARD_CENTRE);
  const [lastThrow, setLastThrow] = useState<null | Throw>(null);
  const [wins, setWins] = useState({ cpu: 0, you: 0 });
  const nextRef = useRef<HTMLButtonElement>(null);

  const period = SWEEP_PERIOD_MS[difficulty] * SPEED_UP_PER_ROUND ** round;
  const aiming = stage === 'aim-horizontal' || stage === 'aim-vertical';
  const sweep = sweepPosition(elapsed, period);

  useGameLoop((deltaTime) => setElapsed((previousElapsed) => previousElapsed + deltaTime), aiming);

  const lock = () => {
    if (stage === 'aim-horizontal') {
      setLockedX(sweep);
      setElapsed(0);
      setStage('aim-vertical');
      return;
    }
    if (stage !== 'aim-vertical') return;
    const you = { x: lockedX, y: sweep };
    const cpu = cpuThrow(difficulty);
    const youDistance = distanceFromCentre(you);
    const cpuDistance = distanceFromCentre(cpu);
    const winner = roundWinner(youDistance, cpuDistance);
    setLastThrow({ cpu, cpuDistance, winner, you, youDistance });
    setWins((previousWins) => ({
      cpu: previousWins.cpu + (winner === 'cpu' ? 1 : 0),
      you: previousWins.you + (winner === 'you' ? 1 : 0),
    }));
    setStage('thrown');
    requestAnimationFrame(() => nextRef.current?.focus());
  };

  useWindowKey(
    'keydown',
    (event) => {
      if (event.code !== 'Space') return;
      event.preventDefault();
      lock();
    },
    { enabled: aiming }
  );

  const begin = () => {
    setElapsed(0);
    setStage('aim-horizontal');
  };

  const next = () => {
    if (round + 1 >= ROUND_COUNT) {
      const outcome = wins.you > wins.cpu ? 'win' : wins.you < wins.cpu ? 'lose' : 'draw';
      onFinish({ outcome, summary: t('race.summary', { cpu: wins.cpu, you: wins.you }) });
      return;
    }
    setRound(round + 1);
    setLastThrow(null);
    setElapsed(0);
    setStage('ready');
  };

  const status = (() => {
    if (stage === 'ready') return { text: t('play.bullseye.ready'), tone: 'neutral' as const };
    if (stage === 'aim-horizontal') {
      return { text: t('play.bullseye.lockHorizontal'), tone: 'neutral' as const };
    }
    if (stage === 'aim-vertical') {
      return { text: t('play.bullseye.lockVertical'), tone: 'neutral' as const };
    }
    if (!lastThrow) return { text: '', tone: 'neutral' as const };
    const detail = t('play.bullseye.points', {
      cpu: ringPoints(lastThrow.cpuDistance),
      you: ringPoints(lastThrow.youDistance),
    });
    if (lastThrow.winner === 'you') {
      return { text: `${t('play.bullseye.youCloser')} ${detail}`, tone: 'you' as const };
    }
    if (lastThrow.winner === 'cpu') {
      return { text: `${t('play.bullseye.cpuCloser')} ${detail}`, tone: 'cpu' as const };
    }
    return { text: `${t('play.bullseye.tied')} ${detail}`, tone: 'neutral' as const };
  })();

  return (
    <div className={layout.stack}>
      <ScoreBoard
        cpu={{ label: t('common.cpu'), score: wins.cpu }}
        middle={t('race.round', { current: round + 1, total: ROUND_COUNT })}
        you={{ label: t('common.you'), score: wins.you }}
      />

      <StartGate isWaiting={stage === 'ready'} label={t('play.bullseye.start')} onStart={begin}>
        <svg
          aria-label={t('play.bullseye.boardLabel')}
          className={styles.board}
          role="img"
          viewBox={`0 0 ${BOARD_SIZE} ${BOARD_SIZE}`}
        >
          {Array.from({ length: RING_COUNT }, (_, ringIndex) => {
            const ring = RING_COUNT - ringIndex;
            return (
              <circle
                className={ring % 2 === 0 ? styles.ringDark : styles.ringLight}
                cx={BOARD_CENTRE}
                cy={BOARD_CENTRE}
                key={ring}
                r={ring * RING_WIDTH}
              />
            );
          })}
          <circle
            className={styles.bull}
            cx={BOARD_CENTRE}
            cy={BOARD_CENTRE}
            r={RING_WIDTH * 0.6}
          />
          {stage === 'aim-horizontal' && (
            <line className={styles.aim} x1={sweep} x2={sweep} y1={0} y2={BOARD_SIZE} />
          )}
          {stage === 'aim-vertical' && (
            <>
              <line className={styles.aimLocked} x1={lockedX} x2={lockedX} y1={0} y2={BOARD_SIZE} />
              <line className={styles.aim} x1={0} x2={BOARD_SIZE} y1={sweep} y2={sweep} />
            </>
          )}
          {lastThrow && (
            <>
              <circle
                className={styles.dartCpu}
                cx={lastThrow.cpu.x}
                cy={lastThrow.cpu.y}
                r={2.2}
              />
              <circle
                className={styles.dartYou}
                cx={lastThrow.you.x}
                cy={lastThrow.you.y}
                r={2.2}
              />
            </>
          )}
          <circle
            className={styles.frame}
            cx={BOARD_CENTRE}
            cy={BOARD_CENTRE}
            r={BOARD_RADIUS + 3}
          />
        </svg>
      </StartGate>

      <StatusLine tone={status.tone}>{status.text}</StatusLine>

      <div className={layout.actionSlot}>
        {aiming && (
          <Button icon="check" onClick={lock} size="lg" variant="accent">
            {stage === 'aim-horizontal'
              ? t('play.bullseye.lockHorizontalButton')
              : t('play.bullseye.lockVerticalButton')}
          </Button>
        )}
        {stage === 'thrown' && (
          <Button icon="next" iconAfter onClick={next} ref={nextRef} variant="accent">
            {round + 1 >= ROUND_COUNT ? t('race.seeResult') : t('race.next')}
          </Button>
        )}
      </div>
      <p className={classNames(layout.hint, !aiming && layout.hintHidden)}>
        {t('play.bullseye.keyHint')}
      </p>
    </div>
  );
}

Bullseye.displayName = 'Bullseye';

export default Bullseye;
