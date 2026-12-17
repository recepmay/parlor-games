'use client';

import classNames from 'classnames';
import { useEffect, useState } from 'react';

import type { IconName } from '@/components/atoms/icon/icon';
import type { GameProps } from '@/types/game';
import type { TranslationKey } from '@/types/i18n';

import Icon from '@/components/atoms/icon/icon';
import ScoreBoard from '@/components/atoms/score-board/score-board';
import StatusLine from '@/components/atoms/status-line/status-line';
import Button from '@/components/molecules/button/button';
import { useT } from '@/libraries/contexts/i18n-context';
import { useLater } from '@/libraries/hooks/use-later';
import layout from '@/styles/layout.module.scss';

import {
  createLevel,
  freeCells,
  isSolved,
  isTarget,
  type Orientation,
  SIZE,
  type Slide,
  slideVehicle,
  solve,
  type Vehicle,
} from './traffic-jam.logic';
import styles from './traffic-jam.module.scss';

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
    { direction: -1, icon: 'back', labelKey: 'play.trafficJam.left' },
    { direction: 1, icon: 'next', labelKey: 'play.trafficJam.right' },
  ],
  vertical: [
    { direction: -1, icon: 'up', labelKey: 'play.trafficJam.up' },
    { direction: 1, icon: 'down', labelKey: 'play.trafficJam.down' },
  ],
};
const DIRECTION_BY_KEY: Record<Orientation, Partial<Record<string, Direction>>> = {
  horizontal: { ArrowLeft: -1, ArrowRight: 1 },
  vertical: { ArrowDown: 1, ArrowUp: -1 },
};

function TrafficJam({ difficulty, onFinish }: GameProps) {
  const { t } = useT();
  const later = useLater();
  const [vehicles, setVehicles] = useState<Vehicle[]>(() => createLevel(difficulty).vehicles);
  const [selectedId, setSelectedId] = useState<null | string>(null);
  const [moves, setMoves] = useState(0);
  const [hints, setHints] = useState(0);
  const [hint, setHint] = useState<null | Slide>(null);
  const solved = isSolved(vehicles);
  const selected = vehicles.find((vehicle) => vehicle.id === selectedId) ?? null;

  useEffect(() => {
    if (!solved) return;
    return later(
      () => onFinish({ outcome: 'win', summary: t('play.trafficJam.summary', { hints, moves }) }),
      FINISH_DELAY_MS
    );
  }, [solved, moves, hints, onFinish, later, t]);

  const nameOf = (vehicle: Vehicle) =>
    isTarget(vehicle)
      ? t('play.trafficJam.targetName')
      : t('play.trafficJam.carName', { id: vehicle.id });

  const slideOneCell = (id: string, direction: Direction) => {
    if (solved) return;
    const next = slideVehicle(vehicles, id, direction);
    if (!next) return;
    setVehicles(next);
    setMoves((current) => current + 1);
    setHint(null);
  };

  const showHint = () => {
    if (solved) return;
    const [firstSlide] = solve(vehicles) ?? [];
    if (!firstSlide) return;
    setHints((current) => current + 1);
    setSelectedId(firstSlide.id);
    setHint(firstSlide);
  };

  const hintedDirection = hint && hint.id === selectedId ? Math.sign(hint.steps) : 0;
  const hintedVehicle = hint ? vehicles.find((vehicle) => vehicle.id === hint.id) : undefined;

  const status = solved
    ? { text: t('play.trafficJam.solved', { moves }), tone: 'you' as const }
    : hint && hintedVehicle
      ? {
          text: t('play.trafficJam.hintText', {
            car: nameOf(hintedVehicle),
            direction: t(
              CONTROLS_BY_ORIENTATION[hintedVehicle.orientation][hint.steps > 0 ? 1 : 0].labelKey
            ),
          }),
          tone: 'neutral' as const,
        }
      : {
          text: selected
            ? t('play.trafficJam.selected', { car: nameOf(selected) })
            : t('play.trafficJam.prompt'),
          tone: 'neutral' as const,
        };

  return (
    <div className={layout.stack}>
      <ScoreBoard
        cpu={{ label: t('play.trafficJam.hints'), neutral: true, score: hints }}
        you={{ label: t('play.trafficJam.moves'), score: moves }}
      />
      <div
        aria-label={t('play.trafficJam.boardLabel')}
        className={styles.board}
        role="group"
        style={{ '--size': SIZE } as React.CSSProperties}
      >
        <div className={styles.field}>
          <span aria-hidden="true" className={styles.exit} />
          {vehicles.map((vehicle, index) => {
            const isSelected = vehicle.id === selectedId;
            return (
              <button
                aria-label={t('play.trafficJam.vehicle', {
                  car: nameOf(vehicle),
                  column: vehicle.column + 1,
                  length: vehicle.length,
                  orientation: t(`play.trafficJam.${vehicle.orientation}`),
                  row: vehicle.row + 1,
                })}
                aria-pressed={isSelected}
                className={classNames(
                  styles.vehicle,
                  styles[vehicle.orientation],
                  isTarget(vehicle) ? styles.target : styles[`color${index % COLOR_CLASS_COUNT}`],
                  isSelected && styles.selected
                )}
                disabled={solved}
                key={vehicle.id}
                onClick={() => {
                  setSelectedId(isSelected ? null : vehicle.id);
                  setHint(null);
                }}
                onKeyDown={(event) => {
                  const direction = DIRECTION_BY_KEY[vehicle.orientation][event.key];
                  if (!direction) return;
                  event.preventDefault();
                  setSelectedId(vehicle.id);
                  slideOneCell(vehicle.id, direction);
                }}
                style={
                  {
                    '--column': vehicle.column,
                    '--length': vehicle.length,
                    '--row': vehicle.row,
                  } as React.CSSProperties
                }
                type="button"
              >
                {isTarget(vehicle) ? <Icon name="next" size={22} /> : vehicle.id}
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
              disabled={solved || freeCells(vehicles, selected.id, direction) === 0}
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
          <p className={layout.hint}>{t('play.trafficJam.pickCar')}</p>
        )}
        <Button disabled={solved} icon="hint" onClick={showHint} size="sm" variant="secondary">
          {t('play.trafficJam.hint')}
        </Button>
      </div>
      <StatusLine tone={status.tone}>{status.text}</StatusLine>
    </div>
  );
}

TrafficJam.displayName = 'TrafficJam';

export default TrafficJam;
