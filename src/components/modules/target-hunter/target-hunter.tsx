'use client';

import classNames from 'classnames';
import { type CSSProperties, useRef, useState } from 'react';

import type { LevelGameProps } from '@/types/game';

import ScoreBoard from '@/components/atoms/score-board/score-board';
import StatusLine from '@/components/atoms/status-line/status-line';
import ArcadeCanvas from '@/components/molecules/arcade-canvas/arcade-canvas';
import { useT } from '@/libraries/contexts/i18n-context';
import { useArcadeRun } from '@/libraries/hooks/game/use-arcade-run';
import { useGameLoop } from '@/libraries/hooks/game/use-game-loop';
import { useRunRandom } from '@/libraries/hooks/game/use-run-random';
import layout from '@/styles/layout.module.scss';

import {
  accuracyOf,
  advance,
  FIELD_HEIGHT,
  FIELD_WIDTH,
  hitTarget,
  missClick,
  newPlay,
  type Play,
  RULES,
  secondsLeft,
  TARGET_SIZES,
} from './target-hunter.logic';
import styles from './target-hunter.module.scss';

const PERCENT = 100;

function TargetHunter({ difficulty, onFinish, seed }: LevelGameProps) {
  const { t } = useT();
  const random = useRunRandom(seed);
  const rules = RULES[difficulty];
  // The game lives in the ref, so frames do not wait for React. What is shown is a copy that is only replaced when it would look different.
  const play = useRef<Play>(newPlay());
  const [shown, setShown] = useState<Play>(() => newPlay());

  const run = useArcadeRun({
    goal: rules.goal,
    onFinish,
    storageKey: `target-hunter:${difficulty}`,
  });

  const { phase } = run;

  const endIfOver = (current: Play) => {
    if (current.status !== 'over') return;
    run.finish(current.score, (best) =>
      t('play.targetHunter.summary', { accuracy: accuracyOf(current), best, score: current.score })
    );
  };

  const update = (next: Play) => {
    play.current = next;
    setShown(next);
    endIfOver(next);
  };

  useGameLoop((deltaMs) => {
    const before = play.current;
    const { play: after } = advance(before, deltaMs / 1000, rules, random);
    play.current = after;

    const looksDifferent =
      after.targets !== before.targets ||
      after.status !== before.status ||
      secondsLeft(after, rules) !== secondsLeft(before, rules);

    if (looksDifferent) setShown(after);
    endIfOver(after);
  }, phase === 'running');

  const accuracy = accuracyOf(shown);

  const status =
    phase === 'over'
      ? {
          text: t('play.targetHunter.over', { accuracy, score: shown.score }),
          tone: shown.score >= rules.goal ? ('you' as const) : ('cpu' as const),
        }
      : {
          text:
            phase === 'ready'
              ? t('play.targetHunter.ready', { goal: rules.goal, seconds: rules.duration })
              : t('play.targetHunter.running', { accuracy }),
          tone: 'neutral' as const,
        };

  return (
    <div className={layout.stack}>
      <ScoreBoard
        cpu={{ label: t('play.targetHunter.best'), neutral: true, score: run.best }}
        middle={t('play.targetHunter.time', { seconds: secondsLeft(shown, rules) })}
        you={{ label: t('play.targetHunter.score'), score: shown.score }}
      />

      <ArcadeCanvas
        fieldHeight={FIELD_HEIGHT}
        fieldWidth={FIELD_WIDTH}
        label={t('play.targetHunter.fieldLabel')}
        onPause={run.pause}
        onResume={run.resume}
        onStart={run.start}
        phase={phase}
      >
        <div
          className={classNames(styles.field, phase !== 'running' && styles.frozen)}
          onPointerDown={(event) => {
            if (phase === 'running' && event.target === event.currentTarget)
              update(missClick(play.current).play);
          }}
        >
          {shown.targets.map((target) => (
            <button
              aria-label={t('play.targetHunter.targetLabel', {
                points: TARGET_SIZES[target.size].points,
              })}
              className={classNames(styles.target, styles[target.size])}
              key={target.id}
              onClick={() => {
                if (phase === 'running') update(hitTarget(play.current, target.id).play);
              }}
              style={
                {
                  '--left': (target.x / FIELD_WIDTH) * PERCENT,
                  '--lifetime': `${rules.lifetime}s`,
                  '--size': (TARGET_SIZES[target.size].diameter / FIELD_WIDTH) * PERCENT,
                  '--top': (target.y / FIELD_HEIGHT) * PERCENT,
                } as CSSProperties
              }
              type="button"
            />
          ))}
        </div>
      </ArcadeCanvas>

      <StatusLine tone={status.tone}>{status.text}</StatusLine>
    </div>
  );
}

TargetHunter.displayName = 'TargetHunter';

export default TargetHunter;
