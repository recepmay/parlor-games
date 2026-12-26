'use client';

import classNames from 'classnames';
import { type CSSProperties, useState } from 'react';

import type { GameProps } from '@/types/game';

import Icon from '@/components/atoms/icon/icon';
import SegmentedControl from '@/components/atoms/segmented-control/segmented-control';
import SettingsSlot from '@/components/atoms/settings-slot/settings-slot';
import StatusLine from '@/components/atoms/status-line/status-line';
import Button from '@/components/molecules/button/button';
import { useT } from '@/libraries/contexts/i18n-context';
import { useLater } from '@/libraries/hooks/browser/use-later';
import { useGameLoop } from '@/libraries/hooks/game/use-game-loop';
import { focusOnMount } from '@/libraries/utilities/browser/focus';
import layout from '@/styles/layout.module.scss';

import {
  buildLevel,
  cellCount,
  DEFAULT_SETUP,
  DENSITIES,
  type Density,
  GRID_SIZES,
  type GridSize,
  iconAt,
  isRecallCorrect,
  type Level,
  levelSizes,
  MEMORISE_SECONDS,
  type Setup,
} from './grid-recall.logic';
import styles from './grid-recall.module.scss';

type Phase = 'between' | 'failed' | 'memorise' | 'recall' | 'setup';

function GridRecall({ onFinish }: GameProps) {
  const { t } = useT();
  const later = useLater();
  const [levelIndex, setLevelIndex] = useState(0);
  const [setup, setSetup] = useState<Setup>(DEFAULT_SETUP);
  const [level, setLevel] = useState<Level>(() => buildLevel(DEFAULT_SETUP, 0));
  const [phase, setPhase] = useState<Phase>('setup');
  const [timeLeft, setTimeLeft] = useState(MEMORISE_SECONDS * 1000);
  const [asked, setAsked] = useState(0);
  const [found, setFound] = useState<number[]>([]);
  const [wrongCell, setWrongCell] = useState<null | number>(null);

  useGameLoop((deltaTime) => {
    setTimeLeft((previousTimeLeft) => {
      const next = previousTimeLeft - deltaTime;

      if (next <= 0) {
        setPhase('recall');

        return 0;
      }

      return next;
    });
  }, phase === 'memorise');

  const target = level.askOrder[asked];
  const sizes = levelSizes(setup);
  const total = sizes[levelIndex] as number;
  const lastLevel = levelIndex + 1 >= sizes.length;
  const showAll = phase === 'memorise' || phase === 'failed';

  const choose = (cell: number) => {
    if (phase !== 'recall' || target === undefined || found.includes(cell)) return;

    if (!isRecallCorrect(level, target, cell)) {
      setWrongCell(cell);
      setPhase('failed');
      later(
        () =>
          onFinish({
            headline: t('result.solo.lose'),
            outcome: 'lose',
            summary: t('play.gridRecall.summaryLost', {
              level: levelIndex + 1,
              total: sizes.length,
            }),
          }),
        1600
      );

      return;
    }

    const nextFound = [...found, cell];
    setFound(nextFound);
    if (asked + 1 >= total) {
      if (lastLevel) {
        setPhase('between');
        later(
          () =>
            onFinish({
              headline: t('result.solo.win'),
              outcome: 'win',
              sizeStep: GRID_SIZES.indexOf(setup.gridSize),
              summary: t('play.gridRecall.summaryWon', { total: sizes.length }),
            }),
          900
        );
      } else setPhase('between');
    } else setAsked(asked + 1);
  };

  const begin = () => {
    setLevel(buildLevel(setup, 0));
    setTimeLeft(MEMORISE_SECONDS * 1000);
    setPhase('memorise');
  };

  const nextLevel = () => {
    const next = levelIndex + 1;
    setLevelIndex(next);
    setLevel(buildLevel(setup, next));
    setAsked(0);
    setFound([]);
    setWrongCell(null);
    setTimeLeft(MEMORISE_SECONDS * 1000);
    setPhase('memorise');
  };

  const status = (() => {
    if (phase === 'memorise')
      return {
        text: t('play.gridRecall.memorise', { seconds: Math.ceil(timeLeft / 1000) }),
        tone: 'neutral' as const,
      };
    if (phase === 'recall')
      return {
        text: t('play.gridRecall.recall', { current: asked + 1, total }),
        tone: 'neutral' as const,
      };
    if (phase === 'failed') return { text: t('play.gridRecall.wrong'), tone: 'cpu' as const };

    return {
      text: lastLevel
        ? t('play.gridRecall.allClear')
        : t('play.gridRecall.levelClear', { level: levelIndex + 1 }),
      tone: 'you' as const,
    };
  })();

  if (phase === 'setup') {
    return (
      <div className={layout.stack}>
        <div className={layout.prompt}>
          <h3 className={layout.promptTitle}>{t('play.gridRecall.setupTitle')}</h3>

          <p className={layout.hint}>{t('play.gridRecall.setupHint')}</p>
        </div>

        <SettingsSlot>
          <SegmentedControl
            label={t('play.gridRecall.gridSize')}
            onChange={(gridSize) => setSetup({ ...setup, gridSize: Number(gridSize) as GridSize })}
            options={GRID_SIZES.map((gridSize) => ({
              label: `${gridSize}×${gridSize}`,
              value: String(gridSize),
            }))}
            value={String(setup.gridSize)}
          />

          <SegmentedControl
            label={t('play.gridRecall.density')}
            onChange={(density: Density) => setSetup({ ...setup, density })}
            options={DENSITIES.map((density) => ({
              label: t(`play.gridRecall.densities.${density}`),
              value: density,
            }))}
            value={setup.density}
          />
        </SettingsSlot>

        <p className={layout.hint}>
          {t('play.gridRecall.setupSummary', {
            first: sizes[0] as number,
            last: sizes[sizes.length - 1] as number,
            levels: sizes.length,
          })}
        </p>

        <div className={layout.actionSlot}>
          <Button icon="play" onClick={begin} size="lg" variant="start">
            {t('play.gridRecall.begin')}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className={layout.stack}>
      <p className={styles.level}>
        {t('play.gridRecall.level', { current: levelIndex + 1, total: sizes.length })}
      </p>

      {/* The timer and the question take turns in one place. */}
      <div className={styles.lead}>
        {phase === 'recall' && target && (
          <div aria-live="polite" className={styles.ask}>
            <span className={styles.askIcon}>
              <Icon name={target} size={setup.gridSize > 4 ? 26 : 34} />
            </span>

            <span>
              {t('play.gridRecall.whereWas', { icon: t(`play.gridRecall.icons.${target}`) })}
            </span>
          </div>
        )}

        {phase === 'memorise' && (
          <div
            aria-label={t('play.gridRecall.timerLabel')}
            aria-valuemax={MEMORISE_SECONDS}
            aria-valuemin={0}
            aria-valuenow={Math.ceil(timeLeft / 1000)}
            className={styles.timer}
            role="progressbar"
          >
            <span style={{ width: `${(timeLeft / (MEMORISE_SECONDS * 1000)) * 100}%` }} />
          </div>
        )}
      </div>

      <div
        aria-label={t('play.gridRecall.gridLabel')}
        className={styles.grid}
        role="group"
        style={{ '--grid-columns': setup.gridSize } as CSSProperties}
      >
        {Array.from({ length: cellCount(setup.gridSize) }, (_, cell) => {
          const icon = iconAt(level, cell);
          const isFound = found.includes(cell);
          const visible = icon !== undefined && (showAll || isFound);

          return (
            <button
              aria-label={t('play.gridRecall.cellLabel', { number: cell + 1 })}
              className={classNames(
                styles.cell,
                visible && styles.shown,
                isFound && styles.found,
                wrongCell === cell && styles.wrong
              )}
              disabled={phase !== 'recall' || isFound}
              key={cell}
              onClick={() => choose(cell)}
              type="button"
            >
              {visible && icon && <Icon name={icon} size={setup.gridSize > 4 ? 26 : 34} />}
            </button>
          );
        })}
      </div>

      <StatusLine tone={status.tone}>{status.text}</StatusLine>

      <div className={layout.actionSlot}>
        {phase === 'memorise' && (
          <Button onClick={() => setPhase('recall')} variant="accent">
            {t('play.gridRecall.ready')}
          </Button>
        )}

        {phase === 'between' && !lastLevel && (
          <Button icon="next" iconAfter onClick={nextLevel} ref={focusOnMount} variant="accent">
            {t('play.gridRecall.nextLevel')}
          </Button>
        )}
      </div>
    </div>
  );
}

GridRecall.displayName = 'GridRecall';

export default GridRecall;
