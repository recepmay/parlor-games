import classNames from 'classnames';

import type { Side } from '../train-tracks.logic';

import styles from './track-piece.module.scss';

export interface TrackPieceProps {
  /** Draws the piece in the warning colour. */
  isWrong?: boolean;
  /** The sides of the cell that the piece reaches. */
  sides: readonly Side[];
}

interface Line {
  isCurve: boolean;
  path: string;
}

/** Where each side of the cell meets its edge, in the 100 × 100 drawing. */
const EDGE_POINTS: Record<Side, string> = {
  bottom: '50 100',
  left: '0 50',
  right: '100 50',
  top: '50 0',
};

const CENTER_POINT = '50 50';

const OPPOSITE_SIDE: Record<Side, Side> = {
  bottom: 'top',
  left: 'right',
  right: 'left',
  top: 'bottom',
};

/**
 * A curve is shorter than a straight piece, so it is drawn as if it were this long. Its sleepers
 * then sit as far apart as on a straight piece, which is 100 long.
 */
const CURVE_LENGTH = 80;

/**
 * Where all four sides are reached the track crosses itself: the line from top to bottom is drawn
 * first and the one from left to right over it. Otherwise a straight line between opposite sides, a
 * curve between neighbouring sides, and for a piece that is not connected on both ends yet, a
 * straight piece that fills the cell. Three sides are not a valid piece, and show as stubs.
 */
function linesOf(sides: readonly Side[]): Line[] {
  if (sides.length === 4) {
    return [
      { isCurve: false, path: `M${EDGE_POINTS.top} L${EDGE_POINTS.bottom}` },
      { isCurve: false, path: `M${EDGE_POINTS.left} L${EDGE_POINTS.right}` },
    ];
  }

  if (sides.length === 3) {
    const stubs = sides.map((side) => `M${EDGE_POINTS[side]} L${CENTER_POINT}`).join(' ');

    return [{ isCurve: false, path: stubs }];
  }

  const [first = 'left', second = OPPOSITE_SIDE[first]] = sides;
  const isStraight = second === OPPOSITE_SIDE[first];

  return [
    isStraight
      ? { isCurve: false, path: `M${EDGE_POINTS[first]} L${EDGE_POINTS[second]}` }
      : { isCurve: true, path: `M${EDGE_POINTS[first]} Q${CENTER_POINT} ${EDGE_POINTS[second]}` },
  ];
}

/** One line of track with its sleepers, rails and the gap between the rails. */
function TrackLine({ isCurve, isWrong, path }: Line & { isWrong: boolean }) {
  const curveLength = isCurve ? CURVE_LENGTH : undefined;

  return (
    <>
      <path className={styles.ties} d={path} pathLength={curveLength} />

      <path className={classNames(styles.rails, isWrong && styles.wrong)} d={path} />

      <path className={styles.bed} d={path} />

      <path className={styles.tiesBetween} d={path} pathLength={curveLength} />
    </>
  );
}

/** One cell of track: a straight piece, a curve, or two straight pieces where the track crosses. */
function TrackPiece({ isWrong = false, sides }: TrackPieceProps) {
  return (
    <svg aria-hidden="true" className={styles.piece} focusable="false" viewBox="0 0 100 100">
      {linesOf(sides).map((line) => (
        <TrackLine isWrong={isWrong} key={line.path} {...line} />
      ))}
    </svg>
  );
}

TrackPiece.displayName = 'TrackPiece';

export default TrackPiece;
