'use client';

import classNames from 'classnames';
import {
  type CSSProperties,
  type PointerEvent,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react';

import type { GameProps } from '@/types/game';

import RangeField from '@/components/atoms/range-field/range-field';
import ScoreBoard from '@/components/atoms/score-board/score-board';
import StatusLine from '@/components/atoms/status-line/status-line';
import Button from '@/components/molecules/button/button';
import { useT } from '@/libraries/contexts/i18n-context';
import { compareScores } from '@/libraries/utilities/game/outcome';
import layout from '@/styles/layout.module.scss';

import type { Shape } from './clean-cut.shapes';

import {
  buildRounds,
  centroid,
  cpuCut,
  cutScore,
  type Line,
  lineEnds,
  lineFromPoints,
  pieceDirection,
  ROUND_COUNT,
  SHAPES,
  smallerShare,
  type Split,
  splitShape,
} from './clean-cut.logic';
import styles from './clean-cut.module.scss';
import { type Point } from './clean-cut.points';

interface Cut {
  line: Line;
  score: number;
  /** Share of the smaller piece, in percent. */
  smaller: number;
  split: Split;
}

interface Reveal {
  cpu: Cut;
  you: Cut;
}

const formatPercentage = (value: number) => value.toFixed(1);
const toPoints = (polygon: readonly Point[]) => polygon.map(([x, y]) => `${x},${y}`).join(' ');

function BladeLine({ className, line }: { className: string | undefined; line: Line }) {
  const [[startX, startY], [endX, endY]] = lineEnds(line);

  return <line className={className} x1={startX} x2={endX} y1={startY} y2={endY} />;
}

function CleanCut({ difficulty, onFinish }: GameProps) {
  const { t } = useT();
  const rounds = useMemo(() => buildRounds(), []);
  const [index, setIndex] = useState(0);
  const [aim, setAim] = useState<Line | null>(null);
  const [reveal, setReveal] = useState<null | Reveal>(null);
  const [totals, setTotals] = useState({ cpu: 0, you: 0 });
  const dragStart = useRef<null | Point>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  const round = rounds[index] as (typeof rounds)[number];
  const shape = SHAPES[round.shape];
  const shapeName = t(`play.cleanCut.shapes.${round.shape}`);
  const open = reveal === null;

  useEffect(() => {
    if (reveal) nextRef.current?.focus();
  }, [reveal]);

  const measure = (line: Line): Cut => {
    const split = splitShape(shape.outline, line);
    const smaller = smallerShare(split.firstPieceShare);

    return { line, score: cutScore(smaller, round.target), smaller, split };
  };

  const commit = (line: Line) => {
    if (!open) return;
    const you = measure(line);
    const cpu = measure(cpuCut(shape, round.target, difficulty));
    setReveal({ cpu, you });
    setAim(null);
    setTotals((previousTotals) => ({
      cpu: previousTotals.cpu + cpu.score,
      you: previousTotals.you + you.score,
    }));
  };

  const toBoard = (event: PointerEvent<SVGSVGElement>): Point => {
    const rect = (svgRef.current as SVGSVGElement).getBoundingClientRect();

    return [
      ((event.clientX - rect.left) / rect.width) * 100,
      ((event.clientY - rect.top) / rect.height) * 100,
    ];
  };

  const onPointerDown = (event: PointerEvent<SVGSVGElement>) => {
    if (!open) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    dragStart.current = toBoard(event);
    setAim(null);
  };

  const onPointerMove = (event: PointerEvent<SVGSVGElement>) => {
    if (!dragStart.current) return;
    setAim(lineFromPoints(dragStart.current, toBoard(event)));
  };

  const onPointerUp = (event: PointerEvent<SVGSVGElement>) => {
    const start = dragStart.current;
    dragStart.current = null;
    if (!start || !open) return;
    const line = lineFromPoints(start, toBoard(event));
    if (line) commit(line);
    else setAim(null);
  };

  const next = () => {
    if (index + 1 >= ROUND_COUNT) {
      const outcome = compareScores(totals.you, totals.cpu);
      onFinish({ outcome, summary: t('race.summary', { cpu: totals.cpu, you: totals.you }) });

      return;
    }

    setReveal(null);
    setAim(null);
    setIndex(index + 1);
  };

  const status = reveal
    ? reveal.you.score > reveal.cpu.score
      ? {
          text: t('play.cleanCut.youBetter', { cpu: reveal.cpu.score, you: reveal.you.score }),
          tone: 'you' as const,
        }
      : reveal.you.score < reveal.cpu.score
        ? {
            text: t('play.cleanCut.cpuBetter', { cpu: reveal.cpu.score, you: reveal.you.score }),
            tone: 'cpu' as const,
          }
        : { text: t('play.cleanCut.level', { score: reveal.you.score }), tone: 'neutral' as const }
    : { text: t('play.cleanCut.prompt'), tone: 'neutral' as const };

  const detail = (cut: Cut) =>
    t('play.cleanCut.cutDetail', {
      big: formatPercentage(100 - cut.smaller),
      score: cut.score,
      small: formatPercentage(cut.smaller),
    });

  return (
    <div className={layout.stack}>
      <ScoreBoard
        cpu={{ label: t('common.cpu'), score: totals.cpu }}
        middle={t('race.round', { current: index + 1, total: ROUND_COUNT })}
        you={{ label: t('common.you'), score: totals.you }}
      />

      <div className={layout.prompt}>
        <h3 className={layout.promptTitle}>
          {round.target === 50
            ? t('play.cleanCut.half', { shape: shapeName })
            : t('play.cleanCut.slice', { percent: round.target, shape: shapeName })}
        </h3>

        <p className={layout.hint}>{t('play.cleanCut.help')}</p>
      </div>

      <svg
        aria-label={t('play.cleanCut.boardLabel', { shape: shapeName })}
        className={classNames(styles.board, open && styles.live)}
        key={index}
        onPointerCancel={() => {
          dragStart.current = null;
          setAim(null);
        }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        ref={svgRef}
        role="img"
        viewBox="0 0 100 100"
      >
        {reveal ? (
          <>
            <Pieces cut={reveal.you} label shape={shape} />

            <BladeLine className={styles.cpuBlade} line={reveal.cpu.line} />

            <BladeLine className={styles.youBlade} line={reveal.you.line} />
          </>
        ) : (
          <>
            <Pieces shape={shape} />

            {aim && <BladeLine className={styles.aimBlade} line={aim} />}
          </>
        )}
      </svg>

      {/* The sliders and the result share one place, so the button below them never moves. */}
      <div className={styles.below}>
        <fieldset className={classNames(styles.controls, !open && styles.controlsHidden)}>
          <legend className="visuallyHidden">{t('play.cleanCut.keyboardLegend')}</legend>

          <RangeField
            label={t('play.cleanCut.angle')}
            max={179}
            min={0}
            onChange={(angle) => setAim({ angle, offset: aim?.offset ?? 0 })}
            value={Math.round(aim?.angle ?? 90) % 180}
          />

          <RangeField
            label={t('play.cleanCut.position')}
            max={45}
            min={-45}
            onChange={(offset) => setAim({ angle: aim?.angle ?? 90, offset })}
            step={0.5}
            value={aim?.offset ?? 0}
          />

          <Button
            disabled={!aim || !open}
            icon="check"
            onClick={() => aim && commit(aim)}
            variant="accent"
          >
            {t('play.cleanCut.cutButton')}
          </Button>
        </fieldset>

        {reveal && (
          <dl className={styles.result}>
            <div>
              <dt>{t('play.cleanCut.target')}</dt>

              <dd>
                {t('play.cleanCut.targetDetail', { big: 100 - round.target, small: round.target })}
              </dd>
            </div>

            <div className={styles.youRow}>
              <dt>{t('common.you')}</dt>

              <dd>{detail(reveal.you)}</dd>
            </div>

            <div className={styles.cpuRow}>
              <dt>{t('common.cpu')}</dt>

              <dd>{detail(reveal.cpu)}</dd>
            </div>
          </dl>
        )}
      </div>

      <StatusLine tone={status.tone}>{status.text}</StatusLine>

      <div className={layout.actionSlot}>
        {reveal && (
          <Button icon="next" iconAfter onClick={next} ref={nextRef} variant="accent">
            {index + 1 >= ROUND_COUNT ? t('race.seeResult') : t('race.next')}
          </Button>
        )}
      </div>
    </div>
  );
}

function PercentLabel({ polygon, share }: { polygon: readonly Point[]; share: number }) {
  const [x, y] = centroid(polygon);

  return (
    <text className={styles.percent} dominantBaseline="central" textAnchor="middle" x={x} y={y}>
      {formatPercentage(share)}%
    </text>
  );
}

function Piece({
  clipId,
  polygon,
  shape,
}: {
  clipId: string;
  polygon: readonly Point[];
  shape: Shape;
}) {
  return (
    <g>
      <clipPath id={clipId}>
        <polygon points={toPoints(polygon)} />
      </clipPath>

      <g clipPath={`url(#${clipId})`}>
        <polygon fill={shape.fill} points={toPoints(polygon)} />

        {shape.decorations.map((decoration) => (
          <path
            d={decoration.d}
            fill="none"
            key={decoration.d}
            stroke="rgb(0 0 0 / 0.28)"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={decoration.width}
          />
        ))}
      </g>
    </g>
  );
}

/** The shape as one piece, or as the two halves of a cut that slide apart. */
function Pieces({ cut, label, shape }: { cut?: Cut; label?: boolean; shape: Shape }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  if (!cut) return <Piece clipId={`${uid}-whole`} polygon={shape.outline} shape={shape} />;
  const [deltaX, deltaY] = pieceDirection(cut.line);

  const {
    firstPiece: firstPolygon,
    firstPieceShare: shareA,
    secondPiece: secondPolygon,
  } = cut.split;

  return (
    <>
      {[
        { id: 'a', polygon: firstPolygon, share: shareA, sign: 1 },
        { id: 'b', polygon: secondPolygon, share: 100 - shareA, sign: -1 },
      ].map(({ id, polygon, share, sign }) =>
        polygon.length < 3 ? null : (
          <g
            className={styles.piece}
            key={id}
            style={
              {
                '--dx': `${deltaX * sign * 3.5}px`,
                '--dy': `${deltaY * sign * 3.5}px`,
              } as CSSProperties
            }
          >
            <Piece clipId={`${uid}-${id}`} polygon={polygon} shape={shape} />

            {label && <PercentLabel polygon={polygon} share={share} />}
          </g>
        )
      )}
    </>
  );
}

CleanCut.displayName = 'CleanCut';

export default CleanCut;
