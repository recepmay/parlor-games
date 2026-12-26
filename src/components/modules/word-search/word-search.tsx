'use client';

import classNames from 'classnames';
import { type KeyboardEvent, type PointerEvent, useEffect, useMemo, useRef, useState } from 'react';

import type { GameProps } from '@/types/game';

import ScoreBoard from '@/components/atoms/score-board/score-board';
import StatusLine from '@/components/atoms/status-line/status-line';
import { useLocalized, useT } from '@/libraries/contexts/i18n-context';
import { useLater } from '@/libraries/hooks/browser/use-later';
import { drawFresh } from '@/libraries/utilities/game/fresh-picks';
import { pick } from '@/libraries/utilities/game/random';
import englishContent from '@/locales/en/content/word-search.json';
import layout from '@/styles/layout.module.scss';

import {
  buildPuzzle,
  type Cell,
  cellsOf,
  cpuPick,
  GRID_SIZE,
  lineBetween,
  matchSelection,
  nextCpuDelayMs,
  WINNING_COUNT,
} from './word-search.logic';
import styles from './word-search.module.scss';

/** One entry for every language. Only this game downloads it. */
const CONTENT = { en: englishContent };

type Finder = 'cpu' | 'you';

const key = (cell: Cell) => `${cell.row}-${cell.col}`;

function cellAt(x: number, y: number): Cell | null {
  const element = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-row]');
  if (!element) return null;

  return { col: Number(element.dataset.col), row: Number(element.dataset.row) };
}

function WordSearch({ difficulty, onFinish }: GameProps) {
  const { t } = useT();
  const later = useLater();
  const wordSearch = useLocalized(CONTENT);

  const theme = useMemo(
    () =>
      drawFresh(
        { keyOf: (candidate) => candidate.id, scope: 'word-search' },
        wordSearch.themes,
        1
      )[0] ?? pick(wordSearch.themes),
    [wordSearch.themes]
  );

  const puzzle = useMemo(() => buildPuzzle(theme.words), [theme]);

  const words = useMemo(
    () => puzzle.placements.map((placement) => placement.word).sort(),
    [puzzle]
  );

  const [found, setFound] = useState<Record<string, Finder>>({});
  const [anchor, setAnchor] = useState<Cell | null>(null);
  const [hover, setHover] = useState<Cell | null>(null);
  const [cursor, setCursor] = useState<Cell>({ col: 0, row: 0 });
  const [miss, setMiss] = useState(false);
  const dragging = useRef(false);
  const tapMode = useRef(false);
  const gridRef = useRef<HTMLDivElement>(null);

  const counts = useMemo(() => {
    const values = Object.values(found);

    return {
      cpu: values.filter((finder) => finder === 'cpu').length,
      you: values.filter((finder) => finder === 'you').length,
    };
  }, [found]);

  const finished = counts.you >= WINNING_COUNT || counts.cpu >= WINNING_COUNT;

  useEffect(() => {
    if (!finished) return;
    later(
      () =>
        onFinish({
          outcome: counts.you > counts.cpu ? 'win' : 'lose',
          summary: t('race.summary', { cpu: counts.cpu, you: counts.you }),
        }),
      1300
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps -- fire once when the match ends
  }, [finished]);

  // The CPU finds a word every so often; its timer restarts only after its own finds.
  useEffect(() => {
    if (finished) return;

    const id = setTimeout(() => {
      setFound((current) => {
        const word = cpuPick(words.filter((otherWord) => !current[otherWord]));

        return word ? { ...current, [word]: 'cpu' } : current;
      });
    }, nextCpuDelayMs(difficulty));

    return () => clearTimeout(id);
  }, [counts.cpu, finished, difficulty, words]);

  const commit = (from: Cell, to: Cell) => {
    const line = lineBetween(from, to);
    setAnchor(null);
    setHover(null);
    tapMode.current = false;
    if (!line || line.length < 2) return;

    const word = matchSelection(
      puzzle.grid,
      line,
      words.filter((otherWord) => !found[otherWord])
    );

    if (word) setFound((previousFound) => ({ ...previousFound, [word]: 'you' }));
    else {
      setMiss(true);
      later(() => setMiss(false), 350);
    }
  };

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (finished) return;
    const cell = cellAt(event.clientX, event.clientY);
    if (!cell) return;
    setCursor(cell);

    if (anchor && tapMode.current) {
      commit(anchor, cell);

      return;
    }

    dragging.current = true;
    tapMode.current = false;
    setAnchor(cell);
    setHover(cell);
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!dragging.current) return;
    const cell = cellAt(event.clientX, event.clientY);
    if (cell)
      setHover((previousHover) =>
        previousHover && previousHover.row === cell.row && previousHover.col === cell.col
          ? previousHover
          : cell
      );
  };

  const onPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    if (!dragging.current || !anchor) return;
    dragging.current = false;
    const cell = cellAt(event.clientX, event.clientY) ?? hover ?? anchor;
    if (cell.row === anchor.row && cell.col === anchor.col)
      tapMode.current = true; // a tap: the next tap picks the end
    else commit(anchor, cell);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const moves: Record<string, [number, number]> = {
      ArrowDown: [1, 0],
      ArrowLeft: [0, -1],
      ArrowRight: [0, 1],
      ArrowUp: [-1, 0],
    };

    const move = moves[event.key];

    if (move) {
      event.preventDefault();

      const next = {
        col: Math.min(GRID_SIZE - 1, Math.max(0, cursor.col + move[1])),
        row: Math.min(GRID_SIZE - 1, Math.max(0, cursor.row + move[0])),
      };

      setCursor(next);
      if (anchor) setHover(next);
      gridRef.current
        ?.querySelector<HTMLElement>(`[data-row="${next.row}"][data-col="${next.col}"]`)
        ?.focus();
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (finished) return;
      if (!anchor) {
        setAnchor(cursor);
        setHover(cursor);
        tapMode.current = true;
      } else if (anchor.row === cursor.row && anchor.col === cursor.col) {
        setAnchor(null);
        setHover(null);
        tapMode.current = false;
      } else commit(anchor, cursor);
    } else if (event.key === 'Escape') {
      setAnchor(null);
      setHover(null);
      tapMode.current = false;
    }
  };

  const preview = useMemo(
    () => new Set((anchor && hover ? (lineBetween(anchor, hover) ?? [anchor]) : []).map(key)),
    [anchor, hover]
  );

  const owners = useMemo(() => {
    const map = new Map<string, Finder>();
    puzzle.placements.forEach((placement) => {
      const finder = found[placement.word];
      if (finder) cellsOf(placement).forEach((cell) => map.set(key(cell), finder));
    });

    return map;
  }, [found, puzzle]);

  const status = finished
    ? counts.you > counts.cpu
      ? { text: t('play.wordSearch.youWon'), tone: 'you' as const }
      : { text: t('play.wordSearch.cpuWon'), tone: 'cpu' as const }
    : miss
      ? { text: t('play.wordSearch.miss'), tone: 'danger' as const }
      : {
          text: anchor
            ? t('play.wordSearch.pickEnd')
            : t('play.wordSearch.help', { need: WINNING_COUNT }),
          tone: 'neutral' as const,
        };

  return (
    <div className={layout.stack}>
      <ScoreBoard
        cpu={{ label: t('common.cpu'), score: counts.cpu }}
        middle={t('play.wordSearch.theme', { theme: theme.label })}
        you={{ label: t('common.you'), score: counts.you }}
      />

      <div
        aria-label={t('play.wordSearch.gridLabel')}
        className={classNames(styles.grid, miss && layout.shake)}
        onPointerCancel={() => {
          dragging.current = false;
          setAnchor(null);
          setHover(null);
        }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        ref={gridRef}
        role="grid"
      >
        {puzzle.grid.map((line, row) => (
          <div className={styles.line} key={row} role="row">
            {line.map((letter, col) => {
              const cell = { col, row };
              const owner = owners.get(key(cell));

              return (
                <button
                  aria-label={t('play.wordSearch.cellLabel', {
                    col: col + 1,
                    letter: letter.toUpperCase(),
                    row: row + 1,
                  })}
                  className={classNames(
                    styles.cell,
                    preview.has(key(cell)) && styles.selected,
                    owner === 'you' && styles.you,
                    owner === 'cpu' && styles.cpu
                  )}
                  data-col={col}
                  data-row={row}
                  key={col}
                  onFocus={() => setCursor(cell)}
                  onKeyDown={onKeyDown}
                  role="gridcell"
                  tabIndex={cursor.row === row && cursor.col === col ? 0 : -1}
                  type="button"
                >
                  {letter.toUpperCase()}
                </button>
              );
            })}
          </div>
        ))}
      </div>

      <ul aria-label={t('play.wordSearch.listLabel')} className={styles.words}>
        {words.map((word) => (
          <li
            className={classNames(
              styles.word,
              found[word] === 'you' && styles.wordYou,
              found[word] === 'cpu' && styles.wordCpu
            )}
            key={word}
          >
            {word}
          </li>
        ))}
      </ul>

      <StatusLine tone={status.tone}>{status.text}</StatusLine>
    </div>
  );
}

WordSearch.displayName = 'WordSearch';

export default WordSearch;
