import classNames from 'classnames';

import type { Shape, VisualSpec } from '../odd-one-out.logic';

import styles from './odd-shape.module.scss';

const POINTS: Record<Exclude<Shape, 'circle' | 'square'>, string> = {
  diamond: '50,6 94,50 50,94 6,50',
  hexagon: '50,6 88,28 88,72 50,94 12,72 12,28',
  star: '50,6 61,38 95,38 67,58 78,92 50,71 22,92 33,58 5,38 39,38',
  triangle: '50,8 94,88 6,88',
};

export interface OddShapeProps {
  spec: VisualSpec;
}

/** One coloured shape, drawn decoratively. Whatever uses it supplies the accessible name. */
function OddShape({ spec }: OddShapeProps) {
  const className = classNames(styles.shape, styles[spec.colour]);

  return (
    <svg
      aria-hidden="true"
      className={classNames(styles.root, spec.size === 'small' && styles.small)}
      focusable="false"
      viewBox="0 0 100 100"
    >
      {spec.shape === 'circle' && <circle className={className} cx="50" cy="50" r="44" />}

      {spec.shape === 'square' && (
        <rect className={className} height="84" rx="6" width="84" x="8" y="8" />
      )}

      {spec.shape !== 'circle' && spec.shape !== 'square' && (
        <polygon className={className} points={POINTS[spec.shape]} />
      )}
    </svg>
  );
}

OddShape.displayName = 'OddShape';

export default OddShape;
