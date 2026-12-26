'use client';

import classNames from 'classnames';
import { type CSSProperties, useEffect, useMemo, useRef, useState } from 'react';

import type { GameProps } from '@/types/game';

import ScoreBoard from '@/components/atoms/score-board/score-board';
import StatusLine from '@/components/atoms/status-line/status-line';
import Button from '@/components/molecules/button/button';
import { useT } from '@/libraries/contexts/i18n-context';
import { useWindowKey } from '@/libraries/hooks/browser/use-window-key';
import { useGameLoop } from '@/libraries/hooks/game/use-game-loop';
import { compareScores } from '@/libraries/utilities/game/outcome';
import layout from '@/styles/layout.module.scss';

import {
  buildRounds,
  cpuCutPosition,
  cpuFillLeft,
  cutScore,
  fillScore,
  ROUND_COUNT,
} from './dead-stop.logic';
import styles from './dead-stop.module.scss';

interface Outcome {
  cpu: number;
  cpuAt: number;
  you: number;
  /** Where the player stopped, as % of the track (blade position, or block left edge). */
  youAt: number;
}

function DeadStop({ difficulty, onFinish }: GameProps) {
  const { t } = useT();
  const rounds = useMemo(() => buildRounds(), []);
  const [index, setIndex] = useState(0);
  const [position, setPos] = useState(0);
  const [outcome, setOutcome] = useState<null | Outcome>(null);
  const [totals, setTotals] = useState({ cpu: 0, you: 0 });
  const direction = useRef(1);
  const nextRef = useRef<HTMLButtonElement>(null);

  const round = rounds[index] as (typeof rounds)[number];
  const blockWidth = round.kind === 'fill' ? round.gapWidth : 0;
  const maxPos = round.kind === 'fill' ? 100 - blockWidth : 100;
  const moving = outcome === null;

  useGameLoop((deltaTime) => {
    setPos((previousPos) => {
      let next = previousPos + direction.current * round.speed * (deltaTime / 1000);

      if (next >= maxPos) {
        next = maxPos;
        direction.current = -1;
      } else if (next <= 0) {
        next = 0;
        direction.current = 1;
      }

      return next;
    });
  }, moving);

  const stop = () => {
    if (!moving) return;

    if (round.kind === 'cut') {
      const cpuAt = cpuCutPosition(round.target, difficulty);

      const result = {
        cpu: cutScore(cpuAt, round.target),
        cpuAt,
        you: cutScore(position, round.target),
        youAt: position,
      };

      setOutcome(result);
      setTotals((previousTotals) => ({
        cpu: previousTotals.cpu + result.cpu,
        you: previousTotals.you + result.you,
      }));
    } else {
      const cpuAt = Math.min(maxPos, Math.max(0, cpuFillLeft(round.gapLeft, difficulty)));

      const result = {
        cpu: fillScore(cpuAt, round.gapLeft, round.gapWidth),
        cpuAt,
        you: fillScore(position, round.gapLeft, round.gapWidth),
        youAt: position,
      };

      setOutcome(result);
      setTotals((previousTotals) => ({
        cpu: previousTotals.cpu + result.cpu,
        you: previousTotals.you + result.you,
      }));
    }
  };

  useWindowKey(
    'keydown',
    (event) => {
      if (event.code !== 'Space') return;
      event.preventDefault();
      stop();
    },
    { enabled: moving }
  );

  useEffect(() => {
    if (outcome) nextRef.current?.focus();
  }, [outcome]);

  const next = () => {
    if (index + 1 >= ROUND_COUNT) {
      const result = compareScores(totals.you, totals.cpu);
      onFinish({
        outcome: result,
        summary: t('race.summary', { cpu: totals.cpu, you: totals.you }),
      });

      return;
    }

    direction.current = 1;
    setPos(0);
    setOutcome(null);
    setIndex(index + 1);
  };

  const status = outcome
    ? outcome.you > outcome.cpu
      ? {
          text: t('play.deadStop.youBetter', { cpu: outcome.cpu, you: outcome.you }),
          tone: 'you' as const,
        }
      : outcome.you < outcome.cpu
        ? {
            text: t('play.deadStop.cpuBetter', { cpu: outcome.cpu, you: outcome.you }),
            tone: 'cpu' as const,
          }
        : { text: t('play.deadStop.level', { score: outcome.you }), tone: 'neutral' as const }
    : { text: t('play.deadStop.prompt'), tone: 'neutral' as const };

  return (
    <div className={layout.stack}>
      <ScoreBoard
        cpu={{ label: t('common.cpu'), score: totals.cpu }}
        middle={t('race.round', { current: index + 1, total: ROUND_COUNT })}
        you={{ label: t('common.you'), score: totals.you }}
      />

      <div className={layout.prompt}>
        <h3 className={layout.promptTitle}>
          {round.kind === 'cut'
            ? t('play.deadStop.cutAt', { percent: round.target })
            : t('play.deadStop.fillGap')}
        </h3>

        <p className={classNames(layout.hint, styles.help)}>
          {round.kind === 'cut' ? t('play.deadStop.cutHelp') : t('play.deadStop.fillHelp')}
        </p>
      </div>

      {round.kind === 'cut' ? (
        <div
          aria-label={t('play.deadStop.cutLabel', { percent: round.target })}
          className={styles.bar}
          role="img"
        >
          <div className={styles.rope} />

          {[0, 25, 50, 75, 100].map((tick) => (
            <span className={styles.tick} key={tick} style={{ left: `${tick}%` }}>
              <span>{tick}</span>
            </span>
          ))}

          {outcome && (
            <span
              className={classNames(styles.mark, styles.targetMark)}
              style={{ left: `${round.target}%` }}
            />
          )}

          <span
            className={classNames(styles.blade, !moving && styles.cutDone)}
            style={{ left: `${outcome ? outcome.youAt : position}%` }}
          />

          {outcome && (
            <span
              className={classNames(styles.mark, styles.cpuMark)}
              style={{ left: `${outcome.cpuAt}%` }}
            />
          )}
        </div>
      ) : (
        <div
          aria-label={t('play.deadStop.fillLabel')}
          className={classNames(styles.bar, styles.fillBar)}
          role="img"
        >
          <div className={styles.rail} />

          <span
            className={styles.gap}
            style={{ left: `${round.gapLeft}%`, width: `${round.gapWidth}%` }}
          />

          <span
            className={classNames(styles.block, !moving && styles.dropped)}
            style={
              {
                left: `${outcome ? outcome.youAt : position}%`,
                width: `${round.gapWidth}%`,
              } as CSSProperties
            }
          />

          {outcome && (
            <span
              className={styles.ghostBlock}
              style={{ left: `${outcome.cpuAt}%`, width: `${round.gapWidth}%` }}
            >
              <span className={styles.ghostLabel}>{t('common.cpu')}</span>
            </span>
          )}
        </div>
      )}

      <StatusLine tone={status.tone}>{status.text}</StatusLine>

      <div className={layout.actionSlot}>
        {moving ? (
          <Button onClick={stop} size="lg" variant="accent">
            {round.kind === 'cut' ? t('play.deadStop.cutButton') : t('play.deadStop.dropButton')}
          </Button>
        ) : (
          <Button icon="next" iconAfter onClick={next} ref={nextRef} size="lg" variant="accent">
            {index + 1 >= ROUND_COUNT ? t('race.seeResult') : t('race.next')}
          </Button>
        )}
      </div>
    </div>
  );
}

DeadStop.displayName = 'DeadStop';

export default DeadStop;
