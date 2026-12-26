'use client';

import classNames from 'classnames';
import { useEffect, useMemo, useRef, useState } from 'react';

import type { GameProps } from '@/types/game';

import ScoreBoard from '@/components/atoms/score-board/score-board';
import StatusLine from '@/components/atoms/status-line/status-line';
import Button from '@/components/molecules/button/button';
import StartGate from '@/components/molecules/start-gate/start-gate';
import { useT } from '@/libraries/contexts/i18n-context';
import { useWindowKey } from '@/libraries/hooks/browser/use-window-key';
import { useGameLoop } from '@/libraries/hooks/game/use-game-loop';
import layout from '@/styles/layout.module.scss';

import {
  cpuStopTime,
  judge,
  pickTarget,
  ROUND_COUNT,
  timingError,
  VISIBLE_MS,
} from './inner-clock.logic';
import styles from './inner-clock.module.scss';

type Stage = 'ready' | 'running' | 'stopped';

interface Stop {
  cpuMs: number;
  youMs: number;
}

const formatSeconds = (milliseconds: number): string => (milliseconds / 1000).toFixed(2);

function InnerClock({ difficulty, onFinish }: GameProps) {
  const { t } = useT();
  const targets = useMemo(() => Array.from({ length: ROUND_COUNT }, pickTarget), []);
  const [index, setIndex] = useState(0);
  const [stage, setStage] = useState<Stage>('ready');
  const [elapsed, setElapsed] = useState(0);
  const [stops, setStops] = useState<Stop[]>([]);
  const startedAt = useRef(0);
  const nextRef = useRef<HTMLButtonElement>(null);

  const target = targets[index] as number;
  const hidden = stage === 'running' && elapsed > VISIBLE_MS;

  useGameLoop(() => setElapsed(performance.now() - startedAt.current), stage === 'running');

  const start = () => {
    startedAt.current = performance.now();
    setElapsed(0);
    setStage('running');
  };

  const stop = () => {
    if (stage !== 'running') return;
    const youMs = performance.now() - startedAt.current;
    setElapsed(youMs);
    setStops((previousStops) => [
      ...previousStops,
      { cpuMs: cpuStopTime(target, difficulty), youMs },
    ]);
    setStage('stopped');
  };

  useWindowKey(
    'keydown',
    (event) => {
      if (event.code !== 'Space' || event.repeat) return;
      event.preventDefault();
      if (stage === 'running') stop();
    },
    { enabled: stage === 'running' }
  );

  useEffect(() => {
    if (stage === 'stopped') nextRef.current?.focus();
  }, [stage]);

  const youErrors = stops.map((otherStop, innerIndex) =>
    timingError(otherStop.youMs, targets[innerIndex] as number)
  );

  const cpuErrors = stops.map((otherStop, innerIndex) =>
    timingError(otherStop.cpuMs, targets[innerIndex] as number)
  );

  const wins = (firstErrors: number[], secondErrors: number[]) =>
    firstErrors.filter(
      (otherTimingError, innerIndex) => otherTimingError < (secondErrors[innerIndex] as number)
    ).length;

  const last = stops[stops.length - 1];

  const next = () => {
    if (index + 1 >= ROUND_COUNT) {
      onFinish({
        outcome: judge(youErrors, cpuErrors),
        summary: t('play.innerClock.summary', {
          cpu: cpuErrors.reduce((sum, value) => sum + value, 0).toFixed(2),
          you: youErrors.reduce((sum, value) => sum + value, 0).toFixed(2),
        }),
      });

      return;
    }

    setIndex(index + 1);
    setStage('ready');
    setElapsed(0);
  };

  const status = (() => {
    if (stage === 'ready')
      return { text: t('play.innerClock.ready', { seconds: target }), tone: 'neutral' as const };
    if (stage === 'running')
      return {
        text: hidden ? t('play.innerClock.hidden') : t('play.innerClock.watch'),
        tone: 'neutral' as const,
      };
    const youError = youErrors[index] as number;
    const cell = cpuErrors[index] as number;
    if (youError < cell)
      return {
        text: t('play.innerClock.youCloser', { cpu: cell.toFixed(2), you: youError.toFixed(2) }),
        tone: 'you' as const,
      };
    if (youError > cell)
      return {
        text: t('play.innerClock.cpuCloser', { cpu: cell.toFixed(2), you: youError.toFixed(2) }),
        tone: 'cpu' as const,
      };

    return { text: t('play.innerClock.tied'), tone: 'neutral' as const };
  })();

  const times = stage === 'stopped' ? last : undefined;

  return (
    <div className={layout.stack}>
      <ScoreBoard
        cpu={{ label: t('common.cpu'), score: wins(cpuErrors, youErrors) }}
        middle={t('race.round', { current: index + 1, total: ROUND_COUNT })}
        you={{ label: t('common.you'), score: wins(youErrors, cpuErrors) }}
      />

      <div className={layout.prompt}>
        <h3 className={layout.promptTitle}>{t('play.innerClock.target', { seconds: target })}</h3>

        <p className={layout.hint}>{t('play.innerClock.help')}</p>
      </div>

      <StartGate
        className={styles.gate}
        isWaiting={stage === 'ready'}
        label={t('play.innerClock.start')}
        onStart={start}
      >
        <div
          aria-label={t('play.innerClock.clockLabel')}
          className={classNames(styles.face, hidden && styles.faceHidden)}
          role="timer"
        >
          <span aria-hidden={hidden} className={styles.digits}>
            {stage === 'ready' ? '0.00' : hidden ? '?.??' : formatSeconds(elapsed)}
          </span>

          {/* Always takes its place, so the clock does not grow when the times appear. */}
          <dl className={classNames(styles.readout, !times && styles.readoutHidden)}>
            <div>
              <dt>{t('common.you')}</dt>

              <dd>{formatSeconds(times?.youMs ?? 0)}</dd>
            </div>

            <div>
              <dt>{t('common.cpu')}</dt>

              <dd>{formatSeconds(times?.cpuMs ?? 0)}</dd>
            </div>

            <div>
              <dt>{t('play.innerClock.targetLabel')}</dt>

              <dd>{target.toFixed(2)}</dd>
            </div>
          </dl>
        </div>
      </StartGate>

      <StatusLine tone={status.tone}>{status.text}</StatusLine>

      <div className={layout.actionSlot}>
        {stage === 'running' && (
          <Button onClick={stop} size="lg" variant="accent">
            {t('play.innerClock.stop')}
          </Button>
        )}

        {stage === 'stopped' && (
          <Button icon="next" iconAfter onClick={next} ref={nextRef} variant="accent">
            {index + 1 >= ROUND_COUNT ? t('race.seeResult') : t('race.next')}
          </Button>
        )}
      </div>
    </div>
  );
}

InnerClock.displayName = 'InnerClock';

export default InnerClock;
