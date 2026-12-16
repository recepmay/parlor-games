'use client';

import classNames from 'classnames';
import { type PointerEvent, useCallback, useEffect, useRef, useState } from 'react';

import type { GameProps } from '@/types/game';

import StatusLine from '@/components/atoms/status-line/status-line';
import StartGate from '@/components/molecules/start-gate/start-gate';
import { useT } from '@/libraries/contexts/i18n-context';
import { useGameLoop } from '@/libraries/hooks/use-game-loop';
import { useLater } from '@/libraries/hooks/use-later';
import { useWindowKey } from '@/libraries/hooks/use-window-key';
import { chance, gaussian, randomBetween } from '@/libraries/utilities/random';
import layout from '@/styles/layout.module.scss';

import {
  CAUGHT_FREEZE_MS,
  CPU_REACTION,
  initialOwl,
  isCaught,
  type OwlPhase,
  type OwlState,
  RUN_SECONDS,
  stepOwl,
} from './owl-run.logic';
import styles from './owl-run.module.scss';

type Stage = 'over' | 'ready' | 'running';

interface View {
  cpu: number;
  cpuFrozen: boolean;
  owl: OwlPhase;
  you: number;
  youFrozen: boolean;
  youRunning: boolean;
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

function OwlRun({ difficulty, onFinish }: GameProps) {
  const { t } = useT();
  const later = useLater();
  const [stage, setStage] = useState<Stage>('ready');
  const [view, setView] = useState<View>({
    cpu: 0,
    cpuFrozen: false,
    owl: 'sleeping',
    you: 0,
    youFrozen: false,
    youRunning: false,
  });
  const [message, setMessage] = useState<null | {
    key: 'caught' | 'cpuCaught' | 'go' | 'lost' | 'won';
    tone: 'cpu' | 'danger' | 'neutral' | 'success';
  }>(null);

  // Mutable simulation state: updated every frame without re-rendering.
  const sim = useRef({
    cpu: 0,
    cpuFrozenMs: 0,
    cpuReactIn: null as null | number, // ms until the CPU reacts to the warning
    cpuResumeIn: 0,
    cpuSees: true,
    holding: false,
    owl: initialOwl(difficulty) as OwlState,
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
      setMessage({ key: won ? 'won' : 'lost', tone: won ? 'success' : 'danger' });
      later(() => onFinish({ outcome: won ? 'win' : 'lose' }), 1300);
    },
    [later, onFinish]
  );

  useGameLoop((deltaTime) => {
    const simulation = sim.current;
    const previousPhase = simulation.owl.phase;
    simulation.owl = stepOwl(simulation.owl, deltaTime, difficulty);

    // --- the CPU notices the warning (or fails to) ---
    if (simulation.owl.phase === 'warning' && previousPhase !== 'warning') {
      const profile = CPU_REACTION[difficulty];
      simulation.cpuSees = !chance(profile.missChance);
      simulation.cpuReactIn = Math.max(60, gaussian(profile.meanMs, profile.spreadMs));
    }
    if (simulation.owl.phase === 'sleeping' && previousPhase === 'watching') {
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
      if (isCaught(simulation.owl, true)) {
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
      if (isCaught(simulation.owl, true)) {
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
      owl: simulation.owl.phase,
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
      holding: false,
      owl: initialOwl(difficulty),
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

  const phaseText = t(`play.owlRun.phase.${view.owl}`);
  const status = message
    ? { text: t(`play.owlRun.message.${message.key}`), tone: message.tone }
    : { text: t('play.owlRun.intro'), tone: 'neutral' as const };

  return (
    <div className={layout.stack}>
      <StartGate isWaiting={stage === 'ready'} label={t('play.owlRun.start')} onStart={start}>
        <div className={layout.stack}>
          <div
            aria-label={t('play.owlRun.fieldLabel', { phase: phaseText })}
            className={classNames(styles.field, styles[view.owl])}
            role="img"
          >
            <Lane frozen={view.youFrozen} label={t('common.you')} progress={view.you} tone="you" />
            <Lane frozen={view.cpuFrozen} label={t('common.cpu')} progress={view.cpu} tone="cpu" />
            <div aria-hidden="true" className={styles.finish} />
            <Owl phase={view.owl} />
          </div>

          <p
            aria-live="assertive"
            className={classNames(styles.phase, PHASE_CLASS_NAMES[view.owl])}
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
            {t('play.owlRun.hold')}
          </button>
        </div>
      </StartGate>
    </div>
  );
}

const PHASE_CLASS_NAMES: Record<OwlPhase, string | undefined> = {
  sleeping: styles.phaseSleeping,
  warning: styles.phaseWarning,
  watching: styles.phaseWatching,
};

const OWL_CLASS_NAMES: Record<OwlPhase, string | undefined> = {
  sleeping: undefined,
  warning: undefined,
  watching: styles.owlWatching,
};

function Owl({ phase }: { phase: OwlPhase }) {
  const eye = phase === 'watching' ? 9 : phase === 'warning' ? 4 : 0.8;
  return (
    <svg
      aria-hidden="true"
      className={classNames(styles.owl, OWL_CLASS_NAMES[phase])}
      viewBox="0 0 120 130"
    >
      <path
        d="M60 10 C28 10 14 40 16 72 C18 104 36 122 60 122 C84 122 102 104 104 72 C106 40 92 10 60 10 Z"
        fill="var(--grape-600)"
      />
      <path d="M24 28 L38 14 L46 30 Z M96 28 L82 14 L74 30 Z" fill="var(--grape-600)" />
      <path d="M40 92 C48 108 72 108 80 92 C72 100 48 100 40 92 Z" fill="var(--grape-300)" />
      <circle cx="40" cy="52" fill="var(--mist-0)" r="20" />
      <circle cx="80" cy="52" fill="var(--mist-0)" r="20" />
      <ellipse className={styles.pupil} cx="40" cy="52" fill="var(--ink-950)" rx="8" ry={eye} />
      <ellipse className={styles.pupil} cx="80" cy="52" fill="var(--ink-950)" rx="8" ry={eye} />
      {phase === 'sleeping' && (
        <path
          d="M22 52 H58 M62 52 H98"
          stroke="var(--grape-600)"
          strokeLinecap="round"
          strokeWidth="6"
        />
      )}
      <path d="M54 66 L60 78 L66 66 Z" fill="var(--sun-500)" />
    </svg>
  );
}

OwlRun.displayName = 'OwlRun';

export default OwlRun;
