'use client';

import classNames from 'classnames';
import { useEffect, useRef, useState } from 'react';

import type { GameProps } from '@/types/game';

import ScoreBoard from '@/components/atoms/score-board/score-board';
import StatusLine from '@/components/atoms/status-line/status-line';
import Button from '@/components/molecules/button/button';
import { useT } from '@/libraries/contexts/i18n-context';
import { useLater } from '@/libraries/hooks/use-later';
import layout from '@/styles/layout.module.scss';

import {
  type Board,
  createBoard,
  findHint,
  isSolved,
  press,
  SETUPS,
  SIZE,
} from './lights-out.logic';
import styles from './lights-out.module.scss';

const FINISH_DELAY_MS = 600;
const ARROW_STEPS: Record<string, [number, number]> = {
  ArrowDown: [1, 0],
  ArrowLeft: [0, -1],
  ArrowRight: [0, 1],
  ArrowUp: [-1, 0],
};

function LightsOut({ difficulty, onFinish }: GameProps) {
  const { t } = useT();
  const later = useLater();
  const [board, setBoard] = useState<Board>(() => createBoard(SETUPS[difficulty].presses));
  const [moves, setMoves] = useState(0);
  const [hints, setHints] = useState(0);
  const [hinted, setHinted] = useState<null | number>(null);
  const cellRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const solved = isSolved(board);
  const lit = board.filter(Boolean).length;

  useEffect(() => {
    if (!solved) return;
    return later(
      () => onFinish({ outcome: 'win', summary: t('play.lightsOut.summary', { hints, moves }) }),
      FINISH_DELAY_MS
    );
  }, [solved, moves, hints, onFinish, later, t]);

  const toggle = (index: number) => {
    if (solved) return;
    setBoard((current) => press(current, index));
    setMoves((current) => current + 1);
    setHinted(null);
  };

  const showHint = () => {
    const cell = findHint(board);
    if (cell === null || solved) return;
    setHints((current) => current + 1);
    setHinted(cell);
  };

  const moveFocus = (index: number, key: string) => {
    const step = ARROW_STEPS[key];
    if (!step) return;
    const row = Math.min(SIZE - 1, Math.max(0, Math.floor(index / SIZE) + step[0]));
    const column = Math.min(SIZE - 1, Math.max(0, (index % SIZE) + step[1]));
    cellRefs.current[row * SIZE + column]?.focus();
  };

  const status = solved
    ? { text: t('play.lightsOut.solved', { moves }), tone: 'you' as const }
    : { text: t('play.lightsOut.prompt', { count: lit }), tone: 'neutral' as const };

  return (
    <div className={layout.stack}>
      <ScoreBoard
        cpu={{ label: t('play.lightsOut.lit'), neutral: true, score: lit }}
        you={{ label: t('play.lightsOut.moves'), score: moves }}
      />
      <div
        aria-label={t('play.lightsOut.boardLabel')}
        className={styles.board}
        role="group"
        style={{ '--size': SIZE } as React.CSSProperties}
      >
        {board.map((isOn, index) => (
          <button
            aria-label={t('play.lightsOut.cell', {
              column: (index % SIZE) + 1,
              row: Math.floor(index / SIZE) + 1,
              state: isOn ? t('play.lightsOut.on') : t('play.lightsOut.off'),
            })}
            aria-pressed={isOn}
            className={classNames(
              styles.light,
              isOn && styles.on,
              hinted === index && styles.hinted
            )}
            disabled={solved}
            key={index}
            onClick={() => toggle(index)}
            onKeyDown={(event) => {
              if (!(event.key in ARROW_STEPS)) return;
              event.preventDefault();
              moveFocus(index, event.key);
            }}
            ref={(element) => {
              cellRefs.current[index] = element;
            }}
            type="button"
          />
        ))}
      </div>
      <div className={layout.center}>
        <Button disabled={solved} icon="hint" onClick={showHint} size="sm" variant="secondary">
          {t('play.lightsOut.hint')}
        </Button>
      </div>
      <StatusLine tone={status.tone}>{status.text}</StatusLine>
    </div>
  );
}

LightsOut.displayName = 'LightsOut';

export default LightsOut;
