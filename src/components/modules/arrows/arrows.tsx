'use client';

import classNames from 'classnames';
import { type CSSProperties, type KeyboardEvent, useState } from 'react';

import type { GameProps } from '@/types/game';

import ScoreBoard from '@/components/atoms/score-board/score-board';
import StatusLine from '@/components/atoms/status-line/status-line';
import Button from '@/components/molecules/button/button';
import GridSizePicker from '@/components/molecules/grid-size-picker/grid-size-picker';
import { useT } from '@/libraries/contexts/i18n-context';
import { useLater } from '@/libraries/hooks/browser/use-later';
import { useKeepRun, useRunStart } from '@/libraries/hooks/game/use-kept-run';
import { usePuzzleResult } from '@/libraries/hooks/game/use-puzzle-result';
import { useRunRandom } from '@/libraries/hooks/game/use-run-random';
import { useStopwatch } from '@/libraries/hooks/game/use-stopwatch';
import { formatClock } from '@/libraries/utilities/game/clock';
import layout from '@/styles/layout.module.scss';

import {
  type Arrow,
  blockersOf,
  canLeave,
  createPuzzle,
  DEFAULT_GRID_SIZE,
  findHint,
  GRID_SIZES,
  type GridSize,
  type Puzzle,
} from './arrows.logic';
import styles from './arrows.module.scss';

const BLOCKED_HIGHLIGHT_MILLISECONDS = 700;
const LINE_WIDTH = 0.15;
const HEAD_LENGTH = 0.34;
const HEAD_HALF_WIDTH = 0.24;
const HIT_WIDTH = 0.7;

const SLIDE: Record<Arrow['direction'], { column: number; row: number }> = {
  down: { column: 0, row: 1 },
  left: { column: -1, row: 0 },
  right: { column: 1, row: 0 },
  up: { column: 0, row: -1 },
};

/** The corners of the arrowhead, which sits on the last cell and points the way the arrow slides. */
function headPoints(arrow: Arrow): string {
  const head = arrow.cells[arrow.cells.length - 1] as Arrow['cells'][number];
  const forward = SLIDE[arrow.direction];
  const centerColumn = head.column + 0.5;
  const centerRow = head.row + 0.5;
  const tip = [centerColumn + forward.column * HEAD_LENGTH, centerRow + forward.row * HEAD_LENGTH];
  const baseColumn = centerColumn - forward.column * (HEAD_LENGTH / 4);
  const baseRow = centerRow - forward.row * (HEAD_LENGTH / 4);
  const sideColumn = forward.row * HEAD_HALF_WIDTH;
  const sideRow = forward.column * HEAD_HALF_WIDTH;

  return [
    tip.join(','),
    `${baseColumn + sideColumn},${baseRow + sideRow}`,
    `${baseColumn - sideColumn},${baseRow - sideRow}`,
  ].join(' ');
}

const linePoints = (arrow: Arrow): string =>
  arrow.cells.map((cell) => `${cell.column + 0.5},${cell.row + 0.5}`).join(' ');

function Arrows({ difficulty, onFinish, progress, seed }: GameProps) {
  const { t } = useT();
  const random = useRunRandom(seed);
  const later = useLater();

  const start = useRunStart(progress, () => {
    const puzzle = createPuzzle(DEFAULT_GRID_SIZE, difficulty, random);

    return {
      gridSize: DEFAULT_GRID_SIZE as GridSize,
      hints: 0,
      mistakes: 0,
      puzzle,
      removedIds: [] as number[],
      seconds: 0,
    };
  });

  const [gridSize, setGridSize] = useState(start.gridSize);
  const [puzzle, setPuzzle] = useState<Puzzle>(start.puzzle);

  const [removedIds, setRemovedIds] = useState<number[]>(start.removedIds);
  const [blocked, setBlocked] = useState<null | { blockerIds: number[]; id: number }>(null);
  const [hintedId, setHintedId] = useState<null | number>(null);
  const [mistakes, setMistakes] = useState(start.mistakes);
  const [hints, setHints] = useState(start.hints);
  const remaining = puzzle.arrows.filter((arrow) => !removedIds.includes(arrow.id));
  const solved = remaining.length === 0;
  const seconds = useStopwatch(!solved, start.seconds);

  // A puzzle that others solve too is shown solved at the next visit. Any other one is over then.
  const isWorthKeeping =
    (removedIds !== start.removedIds || hints > start.hints) && (!solved || seed !== undefined);

  useKeepRun(
    progress,
    isWorthKeeping ? { gridSize, hints, mistakes, puzzle, removedIds } : null,
    seconds
  );

  usePuzzleResult({
    gridSize,
    isAssisted: hints > 0,
    isSolved: solved,
    onFinish,
    seconds,
    sizeStep: GRID_SIZES.indexOf(gridSize),
    summary: t('play.arrows.summary', { hints, mistakes, time: formatClock(seconds) }),
  });

  const startPuzzle = (size: GridSize) => {
    setGridSize(size);
    setPuzzle(createPuzzle(size, difficulty));
    setRemovedIds([]);
    setBlocked(null);
    setHintedId(null);
    setMistakes(0);
    setHints(0);
  };

  const pressArrow = (arrow: Arrow) => {
    if (solved || removedIds.includes(arrow.id)) return;
    setHintedId(null);

    if (canLeave(arrow, remaining, puzzle.size)) {
      setRemovedIds((current) => [...current, arrow.id]);
      setBlocked(null);

      return;
    }

    setMistakes((current) => current + 1);
    setBlocked({
      blockerIds: blockersOf(arrow, remaining, puzzle.size).map((blocker) => blocker.id),
      id: arrow.id,
    });
    later(() => setBlocked(null), BLOCKED_HIGHLIGHT_MILLISECONDS);
  };

  const handleKeyDown = (event: KeyboardEvent<SVGGElement>, arrow: Arrow) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    pressArrow(arrow);
  };

  const showHint = () => {
    const arrow = findHint(remaining, puzzle.size);
    if (!arrow || solved) return;
    setHints((current) => current + 1);
    setHintedId(arrow.id);
  };

  const status = solved
    ? { text: t('play.arrows.solved'), tone: 'you' as const }
    : blocked
      ? { text: t('play.arrows.blocked'), tone: 'cpu' as const }
      : { text: t('play.arrows.prompt'), tone: 'neutral' as const };

  return (
    <div className={layout.stack}>
      {/* A puzzle that others solve too has one size. */}
      {seed === undefined && (
        <GridSizePicker onChange={startPuzzle} size={gridSize} sizes={GRID_SIZES} />
      )}

      <ScoreBoard
        cpu={{ label: t('play.arrows.time'), neutral: true, score: formatClock(seconds) }}
        you={{ label: t('play.arrows.left'), score: remaining.length }}
      />

      <svg
        aria-label={t('play.arrows.boardLabel')}
        className={styles.board}
        role="group"
        viewBox={`0 0 ${puzzle.size} ${puzzle.size}`}
      >
        {Array.from({ length: puzzle.size * puzzle.size }, (_, index) => (
          <circle
            className={styles.dot}
            cx={(index % puzzle.size) + 0.5}
            cy={Math.floor(index / puzzle.size) + 0.5}
            key={index}
            r={0.05}
          />
        ))}

        {puzzle.arrows.map((arrow) => {
          const isGone = removedIds.includes(arrow.id);
          const slide = SLIDE[arrow.direction];

          return (
            <g
              aria-hidden={isGone}
              aria-label={t('play.arrows.arrow', {
                direction: t(`play.arrows.direction.${arrow.direction}`),
                number: arrow.id + 1,
              })}
              className={classNames(
                styles.arrow,
                isGone && styles.gone,
                blocked?.id === arrow.id && styles.blocked,
                blocked?.blockerIds.includes(arrow.id) && styles.blocking,
                hintedId === arrow.id && styles.hinted
              )}
              key={arrow.id}
              onClick={() => pressArrow(arrow)}
              onKeyDown={(event) => handleKeyDown(event, arrow)}
              role="button"
              style={
                {
                  '--slide': `translate(${slide.column * puzzle.size}px, ${slide.row * puzzle.size}px)`,
                } as CSSProperties
              }
              tabIndex={isGone ? -1 : 0}
            >
              <polyline className={styles.hit} points={linePoints(arrow)} strokeWidth={HIT_WIDTH} />

              <polyline
                className={styles.line}
                points={linePoints(arrow)}
                strokeWidth={LINE_WIDTH}
              />

              <polygon className={styles.head} points={headPoints(arrow)} />
            </g>
          );
        })}
      </svg>

      <div className={layout.center}>
        <Button disabled={solved} icon="hint" onClick={showHint} size="sm" variant="secondary">
          {t('play.arrows.hint')}
        </Button>
      </div>

      <StatusLine tone={status.tone}>{status.text}</StatusLine>
    </div>
  );
}

Arrows.displayName = 'Arrows';

export default Arrows;
