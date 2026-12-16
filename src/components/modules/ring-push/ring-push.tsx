'use client';

import { type PointerEvent, useEffect, useRef, useState } from 'react';

import type { GameProps } from '@/types/game';

import ScoreBoard from '@/components/atoms/score-board/score-board';
import StatusLine from '@/components/atoms/status-line/status-line';
import Button from '@/components/molecules/button/button';
import { useT } from '@/libraries/contexts/i18n-context';
import { useGameLoop } from '@/libraries/hooks/use-game-loop';
import { useLater } from '@/libraries/hooks/use-later';
import layout from '@/styles/layout.module.scss';

import {
  ARENA_CENTRE,
  ARENA_RADIUS,
  cpuPull,
  DISC_RADIUS,
  type Discs,
  isOffRing,
  isSettled,
  launch,
  MAX_PULL,
  ROUNDS_TO_WIN,
  Side,
  startingDiscs,
  stepDiscs,
} from './ring-push.logic';
import styles from './ring-push.module.scss';

type Stage = 'aiming' | 'over' | 'round-over' | 'sliding';

const NEXT_ROUND_MS = 1500;
const FINISH_DELAY_MS = 1000;

interface Pull {
  x: number;
  y: number;
}

function RingPush({ difficulty, onFinish }: GameProps) {
  const { t } = useT();
  const later = useLater();
  const [discs, setDiscs] = useState<Discs>(startingDiscs);
  const [stage, setStage] = useState<Stage>('aiming');
  const [pull, setPull] = useState<null | Pull>(null);
  const [wins, setWins] = useState({ cpu: 0, you: 0 });
  const [lastFall, setLastFall] = useState<'both' | null | Side>(null);
  const [angle, setAngle] = useState(0);
  const [power, setPower] = useState(60);
  const svgRef = useRef<SVGSVGElement>(null);
  const winsRef = useRef(wins);
  useEffect(() => {
    winsRef.current = wins;
  });

  // Both discs are flicked at the same moment. The CPU picks its shot without seeing yours, so you cannot just aim at where it will be.
  const fire = (pullVector: Pull) => {
    setDiscs((current) => {
      const cpuVector = cpuPull(current, difficulty);
      return {
        cpu: launch(current.cpu, cpuVector.x, cpuVector.y),
        you: launch(current.you, pullVector.x, pullVector.y),
      };
    });
    setPull(null);
    setStage('sliding');
  };

  const endRound = (fell: 'both' | Side) => {
    setLastFall(fell);
    const nextWins = {
      cpu: winsRef.current.cpu + (fell === 'you' ? 1 : 0),
      you: winsRef.current.you + (fell === 'cpu' ? 1 : 0),
    };
    setWins(nextWins);
    winsRef.current = nextWins;
    if (nextWins.you >= ROUNDS_TO_WIN || nextWins.cpu >= ROUNDS_TO_WIN) {
      setStage('over');
      later(() => {
        onFinish({
          outcome: nextWins.you > nextWins.cpu ? 'win' : 'lose',
          summary: t('race.summary', { cpu: nextWins.cpu, you: nextWins.you }),
        });
      }, FINISH_DELAY_MS);
      return;
    }
    setStage('round-over');
    later(() => {
      setDiscs(startingDiscs());
      setLastFall(null);
      setStage('aiming');
    }, NEXT_ROUND_MS);
  };

  useGameLoop((deltaTime) => {
    const next = stepDiscs(discs, deltaTime);
    setDiscs(next);
    const youOff = isOffRing(next.you);
    const cpuOff = isOffRing(next.cpu);
    if (youOff || cpuOff) {
      endRound(youOff && cpuOff ? 'both' : youOff ? 'you' : 'cpu');
    } else if (isSettled(next)) {
      setStage('aiming');
    }
  }, stage === 'sliding');

  const toField = (event: PointerEvent<SVGElement>): Pull => {
    const svg = svgRef.current as SVGSVGElement;
    const point = svg.createSVGPoint();
    point.x = event.clientX;
    point.y = event.clientY;
    const local = point.matrixTransform((svg.getScreenCTM() as DOMMatrix).inverse());
    return { x: local.x, y: local.y };
  };

  const clampPull = (vector: Pull): Pull => {
    const length = Math.hypot(vector.x, vector.y);
    return length > MAX_PULL
      ? { x: (vector.x / length) * MAX_PULL, y: (vector.y / length) * MAX_PULL }
      : vector;
  };

  const startDrag = (event: PointerEvent<SVGCircleElement>) => {
    if (stage !== 'aiming') return;
    event.currentTarget.setPointerCapture(event.pointerId);
    setPull({ x: 0, y: 0 });
  };

  const moveDrag = (event: PointerEvent<SVGCircleElement>) => {
    if (!pull) return;
    const point = toField(event);
    setPull(clampPull({ x: point.x - discs.you.x, y: point.y - discs.you.y }));
  };

  const endDrag = () => {
    if (!pull) return;
    if (Math.hypot(pull.x, pull.y) < 2) setPull(null);
    else fire(pull);
  };

  const keyboardPull = (): Pull => {
    const radians = (angle * Math.PI) / 180;
    const length = (power / 100) * MAX_PULL;
    return { x: -Math.cos(radians) * length, y: -Math.sin(radians) * length };
  };

  const status = (() => {
    if (stage === 'aiming') return { text: t('play.ringPush.yourShot'), tone: 'you' as const };
    if (lastFall === 'cpu') return { text: t('play.ringPush.cpuFell'), tone: 'success' as const };
    if (lastFall === 'you') return { text: t('play.ringPush.youFell'), tone: 'danger' as const };
    if (lastFall === 'both') return { text: t('play.ringPush.bothFell'), tone: 'neutral' as const };
    return { text: t('play.ringPush.sliding'), tone: 'neutral' as const };
  })();

  const pullEnd = pull ? { x: discs.you.x + pull.x, y: discs.you.y + pull.y } : null;
  const aimEnd = pull ? { x: discs.you.x - pull.x * 2.2, y: discs.you.y - pull.y * 2.2 } : null;

  return (
    <div className={layout.stack}>
      <ScoreBoard
        cpu={{ label: t('common.cpu'), score: wins.cpu }}
        middle={t('play.ringPush.firstTo', { count: ROUNDS_TO_WIN })}
        you={{ label: t('common.you'), score: wins.you }}
      />

      <svg
        aria-label={t('play.ringPush.ringLabel')}
        className={styles.arena}
        ref={svgRef}
        role="group"
        viewBox="0 0 100 100"
      >
        <circle
          className={styles.ring}
          cx={ARENA_CENTRE}
          cy={ARENA_CENTRE}
          r={ARENA_RADIUS + DISC_RADIUS}
        />
        <circle className={styles.floor} cx={ARENA_CENTRE} cy={ARENA_CENTRE} r={ARENA_RADIUS} />
        <circle className={styles.mark} cx={ARENA_CENTRE} cy={ARENA_CENTRE} r={ARENA_RADIUS / 2} />
        {pull && aimEnd && pullEnd && (
          <>
            <line
              className={styles.aimLine}
              x1={discs.you.x}
              x2={aimEnd.x}
              y1={discs.you.y}
              y2={aimEnd.y}
            />
            <line
              className={styles.pullLine}
              x1={discs.you.x}
              x2={pullEnd.x}
              y1={discs.you.y}
              y2={pullEnd.y}
            />
          </>
        )}
        <circle className={styles.discCpu} cx={discs.cpu.x} cy={discs.cpu.y} r={DISC_RADIUS} />
        <circle
          className={styles.discYou}
          cx={pullEnd ? pullEnd.x : discs.you.x}
          cy={pullEnd ? pullEnd.y : discs.you.y}
          onPointerCancel={endDrag}
          onPointerDown={startDrag}
          onPointerMove={moveDrag}
          onPointerUp={endDrag}
          r={DISC_RADIUS}
          style={{ cursor: stage === 'aiming' ? 'grab' : 'default', touchAction: 'none' }}
        />
      </svg>

      <StatusLine tone={status.tone}>{status.text}</StatusLine>

      <div className={styles.controls}>
        <label className={styles.slider}>
          <span>{t('play.ringPush.direction')}</span>
          <input
            disabled={stage !== 'aiming'}
            max={180}
            min={-180}
            onChange={(event) => setAngle(Number(event.target.value))}
            step={5}
            type="range"
            value={angle}
          />
        </label>
        <label className={styles.slider}>
          <span>{t('play.ringPush.power')}</span>
          <input
            disabled={stage !== 'aiming'}
            max={100}
            min={10}
            onChange={(event) => setPower(Number(event.target.value))}
            step={5}
            type="range"
            value={power}
          />
        </label>
        <Button
          disabled={stage !== 'aiming'}
          icon="next"
          iconAfter
          onClick={() => fire(keyboardPull())}
          variant="secondary"
        >
          {t('play.ringPush.push')}
        </Button>
      </div>
      <p className={layout.hint}>{t('play.ringPush.hint')}</p>
    </div>
  );
}

RingPush.displayName = 'RingPush';

export default RingPush;
