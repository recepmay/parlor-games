'use client';

import classNames from 'classnames';
import { type PointerEvent, useEffect, useRef, useState } from 'react';

import Button from '@/components/molecules/button/button';
import { useT } from '@/libraries/contexts/i18n-context';

import styles from './secret-sketch-board.module.scss';

const BOARD_WIDTH = 600;
const BOARD_HEIGHT = 450;

const PAPER_COLOUR = '#ffffff';
const THIN_WIDTH = 4;
const THICK_WIDTH = 12;
const ERASER_WIDTH = 28;

const PEN_COLOURS = [
  { id: 'ink', value: '#1b1740' },
  { id: 'red', value: '#d62a3b' },
  { id: 'blue', value: '#2f55e8' },
  { id: 'green', value: '#1f9b61' },
  { id: 'orange', value: '#f2650f' },
] as const;

export interface SecretSketchBoardProps {
  /** The board ignores the pointer while disabled, for example once the round is over. */
  disabled: boolean;
}

interface BoardPoint {
  horizontal: number;
  vertical: number;
}

type PenColourId = (typeof PEN_COLOURS)[number]['id'];

type Tool = 'eraser' | 'pen';

function paintPaper(canvas: HTMLCanvasElement | null) {
  const context = canvas?.getContext('2d');
  if (!context) return;
  context.fillStyle = PAPER_COLOUR;
  context.fillRect(0, 0, BOARD_WIDTH, BOARD_HEIGHT);
}

/** A sheet of paper that takes mouse, touch and pen input, with a pen, an eraser and a clear button. */
function SecretSketchBoard({ disabled }: SecretSketchBoardProps) {
  const { t } = useT();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const lastPoint = useRef<BoardPoint | null>(null);
  const [tool, setTool] = useState<Tool>('pen');
  const [colourId, setColourId] = useState<PenColourId>('ink');
  const [isThick, setIsThick] = useState(false);

  const colourNames: Record<PenColourId, string> = {
    blue: t('play.secretSketch.colourBlue'),
    green: t('play.secretSketch.colourGreen'),
    ink: t('play.secretSketch.colourInk'),
    orange: t('play.secretSketch.colourOrange'),
    red: t('play.secretSketch.colourRed'),
  };

  useEffect(() => paintPaper(canvasRef.current), []);

  const pointFrom = (event: PointerEvent<HTMLCanvasElement>): BoardPoint => {
    const bounds = event.currentTarget.getBoundingClientRect();

    return {
      horizontal: ((event.clientX - bounds.left) / bounds.width) * BOARD_WIDTH,
      vertical: ((event.clientY - bounds.top) / bounds.height) * BOARD_HEIGHT,
    };
  };

  const strokeBetween = (from: BoardPoint, to: BoardPoint) => {
    const context = canvasRef.current?.getContext('2d');
    if (!context) return;
    const penColour = PEN_COLOURS.find((colour) => colour.id === colourId)?.value ?? PAPER_COLOUR;
    context.lineCap = 'round';
    context.lineJoin = 'round';
    context.lineWidth = tool === 'eraser' ? ERASER_WIDTH : isThick ? THICK_WIDTH : THIN_WIDTH;
    context.strokeStyle = tool === 'eraser' ? PAPER_COLOUR : penColour;
    context.beginPath();
    context.moveTo(from.horizontal, from.vertical);
    context.lineTo(to.horizontal, to.vertical);
    context.stroke();
  };

  const startStroke = (event: PointerEvent<HTMLCanvasElement>) => {
    if (disabled) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const point = pointFrom(event);
    lastPoint.current = point;
    strokeBetween(point, point);
  };

  const continueStroke = (event: PointerEvent<HTMLCanvasElement>) => {
    if (disabled || !lastPoint.current) return;
    const point = pointFrom(event);
    strokeBetween(lastPoint.current, point);
    lastPoint.current = point;
  };

  const endStroke = () => {
    lastPoint.current = null;
  };

  return (
    <div className={styles.root}>
      <div aria-label={t('play.secretSketch.toolsLabel')} className={styles.tools} role="group">
        <Button
          aria-pressed={tool === 'pen'}
          disabled={disabled}
          onClick={() => setTool('pen')}
          size="sm"
          variant={tool === 'pen' ? 'accent' : 'secondary'}
        >
          {t('play.secretSketch.pen')}
        </Button>

        <Button
          aria-pressed={tool === 'eraser'}
          disabled={disabled}
          onClick={() => setTool('eraser')}
          size="sm"
          variant={tool === 'eraser' ? 'accent' : 'secondary'}
        >
          {t('play.secretSketch.eraser')}
        </Button>

        <Button
          aria-pressed={isThick}
          disabled={disabled || tool === 'eraser'}
          onClick={() => setIsThick((current) => !current)}
          size="sm"
          variant="secondary"
        >
          {isThick ? t('play.secretSketch.thickPen') : t('play.secretSketch.thinPen')}
        </Button>

        <Button
          disabled={disabled}
          icon="restart"
          onClick={() => paintPaper(canvasRef.current)}
          size="sm"
          variant="ghost"
        >
          {t('play.secretSketch.clear')}
        </Button>
      </div>

      <div aria-label={t('play.secretSketch.coloursLabel')} className={styles.colours} role="group">
        {PEN_COLOURS.map((colour) => (
          <button
            aria-label={colourNames[colour.id]}
            aria-pressed={tool === 'pen' && colourId === colour.id}
            className={classNames(
              styles.swatch,
              tool === 'pen' && colourId === colour.id && styles.selected
            )}
            disabled={disabled}
            key={colour.id}
            onClick={() => {
              setColourId(colour.id);
              setTool('pen');
            }}
            style={{ backgroundColor: colour.value }}
            type="button"
          />
        ))}
      </div>

      {/* Drawing needs a pointer. The guesser's side of the game works from the keyboard. */}
      {}

      <canvas
        aria-label={t('play.secretSketch.canvasLabel')}
        className={classNames(styles.canvas, disabled && styles.locked)}
        height={BOARD_HEIGHT}
        onPointerCancel={endStroke}
        onPointerDown={startStroke}
        onPointerMove={continueStroke}
        onPointerUp={endStroke}
        ref={canvasRef}
        width={BOARD_WIDTH}
      />
    </div>
  );
}

SecretSketchBoard.displayName = 'SecretSketchBoard';

export default SecretSketchBoard;
