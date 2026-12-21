import classNames from 'classnames';

import type { Side } from '../train-tracks.logic';

import styles from './track-piece.module.scss';

export interface TrackPieceProps {
  /** Draws the piece in the warning colour. */
  isWrong?: boolean;
  /** The sides of the cell that the piece reaches. */
  sides: readonly Side[];
}

/** Where each side of the cell meets its edge, in the 100 × 100 drawing. */
const EDGE_POINTS: Record<Side, string> = {
  bottom: '50 100',
  left: '0 50',
  right: '100 50',
  top: '50 0',
};
const CENTER_POINT = '50 50';
const OPPOSITE_SIDES: readonly (readonly [Side, Side])[] = [
  ['left', 'right'],
  ['bottom', 'top'],
];

/** A straight line between opposite sides, a curve between neighbouring sides, else stubs to the middle. */
function pathOf(sides: readonly Side[]): null | string {
  if (sides.length === 0) return null;
  const [first, second] = sides as [Side, Side];
  if (sides.length === 2) {
    const isStraight = OPPOSITE_SIDES.some(
      ([one, other]) => (first === one && second === other) || (first === other && second === one)
    );
    return isStraight
      ? `M${EDGE_POINTS[first]} L${EDGE_POINTS[second]}`
      : `M${EDGE_POINTS[first]} Q${CENTER_POINT} ${EDGE_POINTS[second]}`;
  }
  return sides.map((side) => `M${EDGE_POINTS[side]} L${CENTER_POINT}`).join(' ');
}

/** One cell of track: a straight piece, a curve, or a stub that ends in the cell. */
function TrackPiece({ isWrong = false, sides }: TrackPieceProps) {
  const path = pathOf(sides);

  return (
    <svg aria-hidden="true" className={styles.piece} focusable="false" viewBox="0 0 100 100">
      {path === null ? (
        <circle className={styles.lone} cx="50" cy="50" r="14" />
      ) : (
        <>
          <path className={styles.ties} d={path} pathLength="100" />
          <path className={classNames(styles.rails, isWrong && styles.wrong)} d={path} />
          <path className={styles.bed} d={path} />
          <path className={styles.tiesBetween} d={path} pathLength="100" />
        </>
      )}
    </svg>
  );
}

TrackPiece.displayName = 'TrackPiece';

export default TrackPiece;
