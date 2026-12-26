'use client';

import classNames from 'classnames';
import { useEffect, useRef, useState } from 'react';

import type { GameProps } from '@/types/game';

import ScoreBoard from '@/components/atoms/score-board/score-board';
import StatusLine from '@/components/atoms/status-line/status-line';
import Button from '@/components/molecules/button/button';
import StartGate from '@/components/molecules/start-gate/start-gate';
import { useT } from '@/libraries/contexts/i18n-context';
import { useLater } from '@/libraries/hooks/browser/use-later';
import { useWindowKey } from '@/libraries/hooks/browser/use-window-key';
import { useGameLoop } from '@/libraries/hooks/game/use-game-loop';
import { startVisibleInterval } from '@/libraries/utilities/browser/visible-interval';
import layout from '@/styles/layout.module.scss';

import {
  CPU_DROP_INTERVAL_MS,
  cpuDropLeft,
  FIELD_WIDTH,
  type Floor,
  FLOORS_TO_WIN,
  initialFloor,
  landFloor,
  SPEED_UP_PER_FLOOR,
  SWEEP_PERIOD_MS,
  sweepLeft,
} from './tower-stack.logic';
import styles from './tower-stack.module.scss';

type Side = 'cpu' | 'you';
type Stage = 'over' | 'playing' | 'ready';

const FLOOR_HEIGHT = 7;
const FIELD_HEIGHT = FLOORS_TO_WIN * FLOOR_HEIGHT + 14;
const FINISH_DELAY_MS = 1200;

interface Tower {
  collapsed: boolean;
  floors: Floor[];
}

const freshTower = (): Tower => ({ collapsed: false, floors: [initialFloor()] });

function TowerStack({ difficulty, onFinish }: GameProps) {
  const { t } = useT();
  const later = useLater();
  const [stage, setStage] = useState<Stage>('ready');

  const [towers, setTowers] = useState<Record<Side, Tower>>({
    cpu: freshTower(),
    you: freshTower(),
  });

  const [elapsed, setElapsed] = useState(0);
  const towersRef = useRef(towers);
  useEffect(() => {
    towersRef.current = towers;
  });

  const youFloors = towers.you.floors.length - 1;
  const cpuFloors = towers.cpu.floors.length - 1;
  const youTop = towers.you.floors.at(-1) as Floor;
  const period = SWEEP_PERIOD_MS[difficulty] * SPEED_UP_PER_FLOOR ** youFloors;
  const movingLeft = sweepLeft(elapsed, period, youTop.width);

  const drop = (side: Side, left: number) => {
    const current = towersRef.current[side];
    const top = current.floors.at(-1) as Floor;
    const landed = landFloor(top, { left, width: top.width });

    const nextTower: Tower = landed
      ? { collapsed: false, floors: [...current.floors, landed] }
      : { ...current, collapsed: true };

    setTowers((previousTowers) => ({ ...previousTowers, [side]: nextTower }));
    towersRef.current = { ...towersRef.current, [side]: nextTower };
    const reachedTop = nextTower.floors.length - 1 >= FLOORS_TO_WIN;

    if (nextTower.collapsed || reachedTop) {
      setStage('over');
      const youWon = (side === 'you') === reachedTop;
      later(() => {
        onFinish({
          outcome: youWon ? 'win' : 'lose',
          summary: t('play.towerStack.summary', {
            cpu: towersRef.current.cpu.floors.length - 1,
            you: towersRef.current.you.floors.length - 1,
          }),
        });
      }, FINISH_DELAY_MS);
    }
  };

  useGameLoop(
    (deltaTime) => setElapsed((previousElapsed) => previousElapsed + deltaTime),
    stage === 'playing'
  );

  useEffect(() => {
    if (stage !== 'playing') return;

    return startVisibleInterval(() => {
      const top = towersRef.current.cpu.floors.at(-1) as Floor;
      drop('cpu', cpuDropLeft(top, difficulty));
    }, CPU_DROP_INTERVAL_MS[difficulty]);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- one timer per running match
  }, [stage]);

  const dropYours = () => {
    if (stage !== 'playing') return;
    drop('you', movingLeft);
    setElapsed(0);
  };

  useWindowKey(
    'keydown',
    (event) => {
      if (event.code !== 'Space') return;
      event.preventDefault();
      dropYours();
    },
    { enabled: stage === 'playing' }
  );

  const status = (() => {
    if (stage === 'ready') return { text: t('play.towerStack.ready'), tone: 'neutral' as const };
    if (towers.you.collapsed) return { text: t('play.towerStack.youFell'), tone: 'cpu' as const };
    if (towers.cpu.collapsed) return { text: t('play.towerStack.cpuFell'), tone: 'you' as const };
    if (youFloors >= FLOORS_TO_WIN)
      return { text: t('play.towerStack.youTop'), tone: 'you' as const };
    if (cpuFloors >= FLOORS_TO_WIN)
      return { text: t('play.towerStack.cpuTop'), tone: 'cpu' as const };

    return { text: t('play.towerStack.playing'), tone: 'neutral' as const };
  })();

  const renderTower = (side: Side) => {
    const { floors } = towers[side];

    return floors.map((floor, index) => (
      <rect
        className={side === 'you' ? styles.floorYou : styles.floorCpu}
        height={FLOOR_HEIGHT - 0.8}
        key={index}
        rx={1}
        width={floor.width}
        x={floor.left}
        y={FIELD_HEIGHT - (index + 1) * FLOOR_HEIGHT}
      />
    ));
  };

  const goalY = FIELD_HEIGHT - (FLOORS_TO_WIN + 1) * FLOOR_HEIGHT;

  return (
    <div className={layout.stack}>
      <ScoreBoard
        cpu={{ label: t('common.cpu'), score: `${cpuFloors}/${FLOORS_TO_WIN}` }}
        middle={t('play.towerStack.floors')}
        you={{ label: t('common.you'), score: `${youFloors}/${FLOORS_TO_WIN}` }}
      />

      <StartGate
        className={styles.gate}
        isWaiting={stage === 'ready'}
        label={t('play.towerStack.start')}
        onStart={() => setStage('playing')}
      >
        <div className={styles.fields}>
          {(['you', 'cpu'] as const).map((side) => (
            <svg
              aria-label={t(
                side === 'you' ? 'play.towerStack.yourTower' : 'play.towerStack.cpuTower',
                {
                  floors: towers[side].floors.length - 1,
                }
              )}
              className={styles.field}
              key={side}
              role="img"
              viewBox={`0 0 ${FIELD_WIDTH} ${FIELD_HEIGHT}`}
            >
              <line className={styles.goal} x1={0} x2={FIELD_WIDTH} y1={goalY} y2={goalY} />

              {renderTower(side)}

              {side === 'you' && stage === 'playing' && (
                <rect
                  className={styles.moving}
                  height={FLOOR_HEIGHT - 0.8}
                  rx={1}
                  width={youTop.width}
                  x={movingLeft}
                  y={FIELD_HEIGHT - (towers.you.floors.length + 1) * FLOOR_HEIGHT}
                />
              )}
            </svg>
          ))}
        </div>
      </StartGate>

      <StatusLine tone={status.tone}>{status.text}</StatusLine>

      <div className={layout.actionSlot}>
        {stage === 'playing' && (
          <Button icon="down" onClick={dropYours} size="lg" variant="accent">
            {t('play.towerStack.drop')}
          </Button>
        )}
      </div>

      <p
        className={classNames(
          layout.hint,
          layout.keyboardHint,
          stage !== 'playing' && layout.hintHidden
        )}
      >
        {t('play.towerStack.keyHint')}
      </p>
    </div>
  );
}

TowerStack.displayName = 'TowerStack';

export default TowerStack;
