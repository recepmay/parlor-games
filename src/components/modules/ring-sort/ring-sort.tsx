'use client';

import classNames from 'classnames';
import { useEffect, useState } from 'react';

import type { GameProps } from '@/types/game';

import ScoreBoard from '@/components/atoms/score-board/score-board';
import StatusLine from '@/components/atoms/status-line/status-line';
import Button from '@/components/molecules/button/button';
import { useT } from '@/libraries/contexts/i18n-context';
import { useLater } from '@/libraries/hooks/browser/use-later';
import { useKeepRun, useRunStart } from '@/libraries/hooks/game/use-kept-run';
import layout from '@/styles/layout.module.scss';

import {
  canMove,
  createPuzzle,
  isSolved,
  moveRing,
  type Peg,
  type RingColor,
  SETUPS,
  sortedPegCount,
} from './ring-sort.logic';
import styles from './ring-sort.module.scss';

const FINISH_DELAY_MS = 600;

/** A shape on each ring as well as a color, so the colors are not the only clue. */
const RING_GLYPHS: Record<RingColor, string> = {
  blue: '●',
  green: '★',
  red: '▲',
  silver: '◆',
  yellow: '■',
};

function RingSort({ difficulty, onFinish, progress }: GameProps) {
  const { t } = useT();
  const later = useLater();
  const setup = SETUPS[difficulty];

  const start = useRunStart(progress, () => ({
    history: [] as Peg[][],
    pegs: createPuzzle(setup),
  }));

  const [pegs, setPegs] = useState<Peg[]>(start.pegs);
  const [history, setHistory] = useState<Peg[][]>(start.history);
  const [selectedPeg, setSelectedPeg] = useState<null | number>(null);
  const [isTargetFull, setIsTargetFull] = useState(false);
  const solved = isSolved(pegs);
  const moves = history.length;
  useKeepRun(progress, pegs !== start.pegs && !solved ? { history, pegs } : null);
  const sortedPegs = sortedPegCount(pegs, setup);

  useEffect(() => {
    if (!solved) return;

    return later(
      () => onFinish({ outcome: 'win', summary: t('play.ringSort.summary', { moves }) }),
      FINISH_DELAY_MS
    );
  }, [solved, moves, onFinish, later, t]);

  const handlePegPress = (pegIndex: number) => {
    if (solved) return;
    setIsTargetFull(false);

    if (selectedPeg === null) {
      if ((pegs[pegIndex] as Peg).length > 0) setSelectedPeg(pegIndex);

      return;
    }

    if (selectedPeg === pegIndex) {
      setSelectedPeg(null);

      return;
    }

    const move = { from: selectedPeg, to: pegIndex };

    if (!canMove(pegs, move, setup.pegCapacity)) {
      setIsTargetFull(true);

      return;
    }

    setHistory((current) => [...current, pegs]);
    setPegs(moveRing(pegs, move, setup.pegCapacity));
    setSelectedPeg(null);
  };

  const handleUndo = () => {
    const previous = history[history.length - 1];
    if (!previous || solved) return;
    setHistory((current) => current.slice(0, -1));
    setPegs(previous);
    setSelectedPeg(null);
    setIsTargetFull(false);
  };

  const describePeg = (peg: Peg): string =>
    peg.length === 0
      ? t('play.ringSort.empty')
      : t('play.ringSort.rings', {
          rings: [...peg]
            .reverse()
            .map((ring) => t(`play.ringSort.color.${ring}`))
            .join(', '),
        });

  const status = solved
    ? { text: t('play.ringSort.solved', { moves }), tone: 'you' as const }
    : isTargetFull
      ? { text: t('play.ringSort.full'), tone: 'cpu' as const }
      : {
          text: selectedPeg === null ? t('play.ringSort.prompt') : t('play.ringSort.chooseTarget'),
          tone: 'neutral' as const,
        };

  return (
    <div className={layout.stack}>
      <ScoreBoard
        cpu={{
          label: t('play.ringSort.sorted'),
          neutral: true,
          score: `${sortedPegs}/${setup.colorCount}`,
        }}
        you={{ label: t('play.ringSort.moves'), score: moves }}
      />

      <div
        aria-label={t('play.ringSort.boardLabel')}
        className={styles.board}
        role="group"
        style={{ '--capacity': setup.pegCapacity } as React.CSSProperties}
      >
        {pegs.map((peg, pegIndex) => (
          <button
            aria-label={t('play.ringSort.peg', {
              contents: describePeg(peg),
              number: pegIndex + 1,
            })}
            aria-pressed={selectedPeg === pegIndex}
            className={styles.peg}
            disabled={solved}
            key={pegIndex}
            onClick={() => handlePegPress(pegIndex)}
            type="button"
          >
            {peg.map((ring, ringIndex) => (
              <span
                aria-hidden="true"
                className={classNames(
                  styles.ring,
                  styles[ring],
                  selectedPeg === pegIndex && ringIndex === peg.length - 1 && styles.lifted
                )}
                key={ringIndex}
              >
                {RING_GLYPHS[ring]}
              </span>
            ))}
          </button>
        ))}
      </div>

      <div className={layout.center}>
        <Button
          disabled={solved || history.length === 0}
          icon="undo"
          onClick={handleUndo}
          size="sm"
          variant="secondary"
        >
          {t('play.ringSort.undo')}
        </Button>
      </div>

      <StatusLine tone={status.tone}>{status.text}</StatusLine>
    </div>
  );
}

RingSort.displayName = 'RingSort';

export default RingSort;
