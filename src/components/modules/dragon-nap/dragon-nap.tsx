'use client';

import classNames from 'classnames';
import { type PointerEvent, useCallback, useEffect, useRef, useState } from 'react';

import type { GameProps } from '@/types/game';

import StatusLine from '@/components/atoms/status-line/status-line';
import StartGate from '@/components/molecules/start-gate/start-gate';
import { useT } from '@/libraries/contexts/i18n-context';
import { useLater } from '@/libraries/hooks/browser/use-later';
import { useWindowKey } from '@/libraries/hooks/browser/use-window-key';
import { useGameLoop } from '@/libraries/hooks/game/use-game-loop';
import { chance, gaussian, randomBetween } from '@/libraries/utilities/game/random';
import layout from '@/styles/layout.module.scss';

import {
  CAUGHT_FREEZE_MS,
  CPU_REACTION,
  type DragonPhase,
  type DragonState,
  initialDragon,
  isCaught,
  RUN_SECONDS,
  stepDragon,
} from './dragon-nap.logic';
import styles from './dragon-nap.module.scss';

type Stage = 'over' | 'ready' | 'running';

interface View {
  cpu: number;
  cpuFrozen: boolean;
  dragon: DragonPhase;
  you: number;
  youFrozen: boolean;
  youRunning: boolean;
}

function DragonNap({ difficulty, onFinish }: GameProps) {
  const { t } = useT();
  const later = useLater();
  const [stage, setStage] = useState<Stage>('ready');

  const [view, setView] = useState<View>({
    cpu: 0,
    cpuFrozen: false,
    dragon: 'sleeping',
    you: 0,
    youFrozen: false,
    youRunning: false,
  });

  const [message, setMessage] = useState<null | {
    key: 'caught' | 'cpuCaught' | 'go' | 'lost' | 'won';
    tone: 'cpu' | 'danger' | 'neutral' | 'you';
  }>(null);

  // Mutable simulation state: updated every frame without re-rendering.
  const sim = useRef({
    cpu: 0,
    cpuFrozenMs: 0,
    cpuReactIn: null as null | number, // ms until the CPU reacts to the warning
    cpuResumeIn: 0,
    cpuSees: true,
    dragon: initialDragon(difficulty) as DragonState,
    holding: false,
    you: 0,
    youFrozenMs: 0,
  });

  const setHolding = useCallback((value: boolean) => {
    sim.current.holding = value;
  }, []);

  useWindowKey(
    'keydown',
    (event) => {
      if (event.code !== 'Space') return;
      event.preventDefault();
      setHolding(true);
    },
    { enabled: stage === 'running' }
  );
  useWindowKey(
    'keyup',
    (event) => {
      if (event.code === 'Space') setHolding(false);
    },
    { enabled: stage === 'running' }
  );

  useEffect(() => {
    const release = () => setHolding(false);
    window.addEventListener('blur', release);

    return () => window.removeEventListener('blur', release);
  }, [setHolding]);

  const finish = useCallback(
    (won: boolean) => {
      setStage('over');
      setMessage({ key: won ? 'won' : 'lost', tone: won ? 'you' : 'cpu' });
      later(() => onFinish({ outcome: won ? 'win' : 'lose' }), 1300);
    },
    [later, onFinish]
  );

  useGameLoop((deltaTime) => {
    const simulation = sim.current;
    const previousPhase = simulation.dragon.phase;
    simulation.dragon = stepDragon(simulation.dragon, deltaTime, difficulty);

    // --- the CPU notices the warning (or fails to) ---
    if (simulation.dragon.phase === 'warning' && previousPhase !== 'warning') {
      const profile = CPU_REACTION[difficulty];
      simulation.cpuSees = !chance(profile.missChance);
      simulation.cpuReactIn = Math.max(60, gaussian(profile.meanMs, profile.spreadMs));
    }

    if (simulation.dragon.phase === 'sleeping' && previousPhase === 'watching') {
      simulation.cpuReactIn = null;
      simulation.cpuSees = true;
      simulation.cpuResumeIn = randomBetween(150, 450);
    }

    if (simulation.cpuReactIn !== null) simulation.cpuReactIn -= deltaTime;
    if (simulation.cpuResumeIn > 0) simulation.cpuResumeIn -= deltaTime;

    const cpuStops = simulation.cpuSees
      ? simulation.cpuReactIn !== null && simulation.cpuReactIn <= 0
      : false;

    const cpuWants = !cpuStops && simulation.cpuResumeIn <= 0;

    // --- movement ---
    const step = deltaTime / (RUN_SECONDS * 1000);
    let youMoving = false;

    if (simulation.youFrozenMs > 0) simulation.youFrozenMs -= deltaTime;
    else if (simulation.holding) {
      youMoving = true;

      if (isCaught(simulation.dragon, true)) {
        simulation.you = 0;
        simulation.youFrozenMs = CAUGHT_FREEZE_MS;
        youMoving = false;
        setMessage({ key: 'caught', tone: 'danger' });
      } else {
        simulation.you = Math.min(1, simulation.you + step);
      }
    }

    if (simulation.cpuFrozenMs > 0) simulation.cpuFrozenMs -= deltaTime;
    else if (cpuWants) {
      if (isCaught(simulation.dragon, true)) {
        simulation.cpu = 0;
        simulation.cpuFrozenMs = CAUGHT_FREEZE_MS;
        setMessage({ key: 'cpuCaught', tone: 'cpu' });
      } else {
        simulation.cpu = Math.min(1, simulation.cpu + step * 0.96);
      }
    }

    setView({
      cpu: simulation.cpu,
      cpuFrozen: simulation.cpuFrozenMs > 0,
      dragon: simulation.dragon.phase,
      you: simulation.you,
      youFrozen: simulation.youFrozenMs > 0,
      youRunning: youMoving,
    });

    if (simulation.you >= 1) finish(true);
    else if (simulation.cpu >= 1) finish(false);
  }, stage === 'running');

  const start = () => {
    sim.current = {
      ...sim.current,
      cpu: 0,
      cpuFrozenMs: 0,
      cpuReactIn: null,
      cpuResumeIn: 600,
      cpuSees: true,
      dragon: initialDragon(difficulty),
      holding: false,
      you: 0,
      youFrozenMs: 0,
    };
    setMessage({ key: 'go', tone: 'neutral' });
    setStage('running');
  };

  const down = (event: PointerEvent<HTMLButtonElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    setHolding(true);
  };

  const phaseText = t(`play.dragonNap.phase.${view.dragon}`);

  const status = message
    ? { text: t(`play.dragonNap.message.${message.key}`), tone: message.tone }
    : { text: t('play.dragonNap.intro'), tone: 'neutral' as const };

  return (
    <div className={layout.stack}>
      <StartGate isWaiting={stage === 'ready'} label={t('play.dragonNap.start')} onStart={start}>
        <div className={layout.stack}>
          <div
            aria-label={t('play.dragonNap.fieldLabel', { phase: phaseText })}
            className={classNames(styles.field, styles[view.dragon])}
            role="img"
          >
            <Lane frozen={view.youFrozen} label={t('common.you')} progress={view.you} tone="you" />

            <Lane frozen={view.cpuFrozen} label={t('common.cpu')} progress={view.cpu} tone="cpu" />

            <div aria-hidden="true" className={styles.finish} />

            <Dragon phase={view.dragon} />
          </div>

          <p
            aria-live="assertive"
            className={classNames(styles.phase, PHASE_CLASS_NAMES[view.dragon])}
          >
            {stage === 'running' ? phaseText : ''}
          </p>

          <StatusLine tone={status.tone}>{status.text}</StatusLine>

          {/* The hold button is always in the layout, so the start button covers the whole play area. */}
          <button
            className={classNames(styles.run, view.youRunning && styles.running)}
            disabled={stage === 'over'}
            onContextMenu={(event) => event.preventDefault()}
            onPointerCancel={() => setHolding(false)}
            onPointerDown={down}
            onPointerUp={() => setHolding(false)}
            type="button"
          >
            {t('play.dragonNap.hold')}
          </button>
        </div>
      </StartGate>
    </div>
  );
}

function Lane({
  frozen,
  label,
  progress,
  tone,
}: {
  frozen: boolean;
  label: string;
  progress: number;
  tone: 'cpu' | 'you';
}) {
  return (
    <div className={styles.lane}>
      <span className={styles.laneLabel}>{label}</span>

      <div className={styles.track}>
        <span
          className={classNames(styles.runner, styles[tone], frozen && styles.frozen)}
          style={{ left: `${progress * 100}%`, translate: `-${progress * 100}% -50%` }}
        />
      </div>
    </div>
  );
}

const PHASE_CLASS_NAMES: Record<DragonPhase, string | undefined> = {
  sleeping: styles.phaseSleeping,
  warning: styles.phaseWarning,
  watching: styles.phaseWatching,
};

const SMOKE_LINE = {
  fill: 'none',
  stroke: 'var(--ink-500)',
  strokeLinecap: 'round',
  strokeWidth: 3,
} as const;

const DRAGON_CLASS_NAMES: Record<DragonPhase, string | undefined> = {
  sleeping: undefined,
  warning: undefined,
  watching: styles.dragonWatching,
};

function Dragon({ phase }: { phase: DragonPhase }) {
  const eye = phase === 'watching' ? 9 : phase === 'warning' ? 4 : 0.8;

  return (
    <svg
      aria-hidden="true"
      className={classNames(styles.dragon, DRAGON_CLASS_NAMES[phase])}
      viewBox="0 0 120 130"
    >
      <path d="M30 40 L16 6 L48 26 Z M90 40 L104 6 L72 26 Z" fill="var(--sand-200)" />

      <path d="M18 58 L2 44 L6 74 Z M102 58 L118 44 L114 74 Z" fill="var(--mint-600)" />

      <path
        d="M60 20 C34 20 18 38 20 62 C21 76 28 80 30 92 C32 110 44 122 60 122 C76 122 88 110 90 92 C92 80 99 76 100 62 C102 38 86 20 60 20 Z"
        fill="var(--mint-500)"
      />

      <path d="M60 18 L52 34 L60 46 L68 34 Z" fill="var(--mint-600)" />

      <ellipse cx="60" cy="98" fill="var(--mint-600)" rx="26" ry="18" />

      <ellipse cx="51" cy="95" fill="var(--on-bright)" rx="3" ry="4.5" />

      <ellipse cx="69" cy="95" fill="var(--on-bright)" rx="3" ry="4.5" />

      <ellipse className={styles.pupil} cx="42" cy="62" fill="var(--sun-500)" rx="12" ry={eye} />

      <ellipse className={styles.pupil} cx="78" cy="62" fill="var(--sun-500)" rx="12" ry={eye} />

      <ellipse
        className={styles.pupil}
        cx="42"
        cy="62"
        fill="var(--on-bright)"
        rx="2.6"
        ry={eye * 0.9}
      />

      <ellipse
        className={styles.pupil}
        cx="78"
        cy="62"
        fill="var(--on-bright)"
        rx="2.6"
        ry={eye * 0.9}
      />

      {phase === 'watching' && (
        <path d="M51 88 q-6 -10 0 -16 M69 88 q6 -10 0 -16" {...SMOKE_LINE} />
      )}
    </svg>
  );
}

DragonNap.displayName = 'DragonNap';

export default DragonNap;
