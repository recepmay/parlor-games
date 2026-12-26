'use client';

import classNames from 'classnames';
import { useEffect, useState } from 'react';

import type { GameProps } from '@/types/game';
import type { TranslationKey } from '@/types/i18n';

import Icon from '@/components/atoms/icon/icon';
import ScoreBoard from '@/components/atoms/score-board/score-board';
import StatusLine from '@/components/atoms/status-line/status-line';
import Button from '@/components/molecules/button/button';
import { type IconName } from '@/libraries/constants/icons';
import { useT } from '@/libraries/contexts/i18n-context';
import { useLater } from '@/libraries/hooks/browser/use-later';
import { useKeepRun, useRunStart } from '@/libraries/hooks/game/use-kept-run';
import layout from '@/styles/layout.module.scss';

import {
  type Boat,
  createLevel,
  freeCells,
  isSolved,
  isTarget,
  type Orientation,
  SIZE,
  type Slide,
  slideBoat,
  solve,
} from './tight-harbour.logic';
import styles from './tight-harbour.module.scss';

type Direction = -1 | 1;

interface DirectionControl {
  direction: Direction;
  icon: IconName;
  labelKey: TranslationKey;
}

const FINISH_DELAY_MS = 700;
const COLOR_CLASS_COUNT = 6;

const CONTROLS_BY_ORIENTATION: Record<Orientation, [DirectionControl, DirectionControl]> = {
  horizontal: [
    { direction: -1, icon: 'back', labelKey: 'play.tightHarbour.left' },
    { direction: 1, icon: 'next', labelKey: 'play.tightHarbour.right' },
  ],
  vertical: [
    { direction: -1, icon: 'up', labelKey: 'play.tightHarbour.up' },
    { direction: 1, icon: 'down', labelKey: 'play.tightHarbour.down' },
  ],
};

const DIRECTION_BY_KEY: Record<Orientation, Partial<Record<string, Direction>>> = {
  horizontal: { ArrowLeft: -1, ArrowRight: 1 },
  vertical: { ArrowDown: 1, ArrowUp: -1 },
};

function TightHarbour({ difficulty, onFinish, progress }: GameProps) {
  const { t } = useT();
  const later = useLater();

  const start = useRunStart(progress, () => ({
    boats: createLevel(difficulty).boats,
    hints: 0,
    moves: 0,
  }));

  const [boats, setBoats] = useState<Boat[]>(start.boats);
  const [selectedId, setSelectedId] = useState<null | string>(null);
  const [moves, setMoves] = useState(start.moves);
  const [hints, setHints] = useState(start.hints);
  const [hint, setHint] = useState<null | Slide>(null);
  const solved = isSolved(boats);
  const isUnderWay = !solved && (moves > start.moves || hints > start.hints);
  useKeepRun(progress, isUnderWay ? { boats, hints, moves } : null);
  const selected = boats.find((boat) => boat.id === selectedId) ?? null;

  useEffect(() => {
    if (!solved) return;

    return later(
      () =>
        onFinish({
          isAssisted: hints > 0,
          outcome: 'win',
          summary: t('play.tightHarbour.summary', { hints, moves }),
        }),
      FINISH_DELAY_MS
    );
  }, [solved, moves, hints, onFinish, later, t]);

  const nameOf = (boat: Boat) =>
    isTarget(boat)
      ? t('play.tightHarbour.targetName')
      : t('play.tightHarbour.boatName', { id: boat.id });

  const slideOneCell = (id: string, direction: Direction) => {
    if (solved) return;
    const next = slideBoat(boats, id, direction);
    if (!next) return;
    setBoats(next);
    setMoves((current) => current + 1);
    setHint(null);
  };

  const showHint = () => {
    if (solved) return;
    const [firstSlide] = solve(boats) ?? [];
    if (!firstSlide) return;
    setHints((current) => current + 1);
    setSelectedId(firstSlide.id);
    setHint(firstSlide);
  };

  const hintedDirection = hint && hint.id === selectedId ? Math.sign(hint.steps) : 0;
  const hintedBoat = hint ? boats.find((boat) => boat.id === hint.id) : undefined;

  const status = solved
    ? { text: t('play.tightHarbour.solved', { moves }), tone: 'you' as const }
    : hint && hintedBoat
      ? {
          text: t('play.tightHarbour.hintText', {
            boat: nameOf(hintedBoat),
            direction: t(
              CONTROLS_BY_ORIENTATION[hintedBoat.orientation][hint.steps > 0 ? 1 : 0].labelKey
            ),
          }),
          tone: 'neutral' as const,
        }
      : {
          text: selected
            ? t('play.tightHarbour.selected', { boat: nameOf(selected) })
            : t('play.tightHarbour.prompt'),
          tone: 'neutral' as const,
        };

  return (
    <div className={layout.stack}>
      <ScoreBoard
        cpu={{ label: t('play.tightHarbour.hints'), neutral: true, score: hints }}
        you={{ label: t('play.tightHarbour.moves'), score: moves }}
      />

      <div
        aria-label={t('play.tightHarbour.boardLabel')}
        className={styles.board}
        role="group"
        style={{ '--size': SIZE } as React.CSSProperties}
      >
        <div className={styles.field}>
          <span aria-hidden="true" className={styles.exit} />

          {boats.map((boat, index) => {
            const isSelected = boat.id === selectedId;

            return (
              <button
                aria-label={t('play.tightHarbour.boat', {
                  boat: nameOf(boat),
                  column: boat.column + 1,
                  length: boat.length,
                  orientation: t(`play.tightHarbour.${boat.orientation}`),
                  row: boat.row + 1,
                })}
                aria-pressed={isSelected}
                className={classNames(
                  styles.boat,
                  styles[boat.orientation],
                  isTarget(boat) ? styles.target : styles[`color${index % COLOR_CLASS_COUNT}`],
                  isSelected && styles.selected
                )}
                disabled={solved}
                key={boat.id}
                onClick={() => {
                  setSelectedId(isSelected ? null : boat.id);
                  setHint(null);
                }}
                onKeyDown={(event) => {
                  const direction = DIRECTION_BY_KEY[boat.orientation][event.key];
                  if (!direction) return;
                  event.preventDefault();
                  setSelectedId(boat.id);
                  slideOneCell(boat.id, direction);
                }}
                style={
                  {
                    '--column': boat.column,
                    '--length': boat.length,
                    '--row': boat.row,
                  } as React.CSSProperties
                }
                type="button"
              >
                {isTarget(boat) ? <Icon name="next" size={22} /> : boat.id}
              </button>
            );
          })}
        </div>
      </div>

      <div className={classNames(layout.center, styles.controls)}>
        {selected ? (
          CONTROLS_BY_ORIENTATION[selected.orientation].map(({ direction, icon, labelKey }) => (
            <Button
              className={classNames(hintedDirection === direction && styles.hinted)}
              disabled={solved || freeCells(boats, selected.id, direction) === 0}
              icon={icon}
              key={direction}
              onClick={() => slideOneCell(selected.id, direction)}
              size="sm"
              variant="secondary"
            >
              {t(labelKey)}
            </Button>
          ))
        ) : (
          <p className={layout.hint}>{t('play.tightHarbour.pickBoat')}</p>
        )}

        <Button disabled={solved} icon="hint" onClick={showHint} size="sm" variant="secondary">
          {t('play.tightHarbour.hint')}
        </Button>
      </div>

      <StatusLine tone={status.tone}>{status.text}</StatusLine>
    </div>
  );
}

TightHarbour.displayName = 'TightHarbour';

export default TightHarbour;
