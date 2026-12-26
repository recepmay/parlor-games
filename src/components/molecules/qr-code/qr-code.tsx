'use client';

import { useEffect, useState } from 'react';

import styles from './qr-code.module.scss';

export interface QrCodeProps {
  /** Describes what the code opens, for screen readers. Already translated. */
  label: string;
  /** The text the code holds, here the invite link. */
  value: string;
}

interface Matrix {
  cells: boolean[];
  size: number;
}

/** Quiet space around the code, in modules. Scanners need it to find the edges. */
const QUIET_ZONE = 2;

/**
 * A scannable QR code, drawn as one SVG path so there is nothing to inject into the page. The
 * generator is loaded only when a code is shown. If it cannot be made, nothing is drawn.
 */
function QrCode({ label, value }: QrCodeProps) {
  const [matrix, setMatrix] = useState<Matrix | null>(null);

  useEffect(() => {
    let isCancelled = false;
    import('qrcode')
      .then(({ create }) => {
        const code = create(value, { errorCorrectionLevel: 'M' });

        if (!isCancelled) {
          setMatrix({ cells: Array.from(code.modules.data, Boolean), size: code.modules.size });
        }
      })
      .catch(() => {
        if (!isCancelled) setMatrix(null);
      });

    return () => {
      isCancelled = true;
    };
  }, [value]);

  if (!matrix) return null;

  const { cells, size } = matrix;

  const path = cells
    .map((isDark, index) =>
      isDark
        ? `M${(index % size) + QUIET_ZONE} ${Math.floor(index / size) + QUIET_ZONE}h1v1h-1z`
        : ''
    )
    .join('');

  const total = size + QUIET_ZONE * 2;

  return (
    <svg
      aria-label={label}
      className={styles.root}
      role="img"
      viewBox={`0 0 ${total} ${total}`}
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect fill="#fff" height={total} width={total} />

      <path d={path} fill="#000" shapeRendering="crispEdges" />
    </svg>
  );
}

QrCode.displayName = 'QrCode';

export default QrCode;
