import type { PointerEventHandler, ReactNode, Ref } from 'react';

import type { ArcadePhase } from '@/libraries/hooks/game/use-arcade-run';

import Button from '@/components/molecules/button/button';
import StartGate from '@/components/molecules/start-gate/start-gate';
import { useT } from '@/libraries/contexts/i18n-context';
import { focusOnMount } from '@/libraries/utilities/browser/focus';

import styles from './arcade-canvas.module.scss';

export interface ArcadeCanvasProps {
  /** The canvas to draw on. Not needed when the game brings its own field as children. */
  canvasRef?: Ref<HTMLCanvasElement>;
  /** What is played on, when it is not a canvas, such as buttons laid out on the field. */
  children?: ReactNode;
  /** Extra controls shown beside the pause button, such as on-screen arrows. */
  controls?: ReactNode;
  /** Height of the play field in game units. */
  fieldHeight: number;
  /** Width of the play field in game units. */
  fieldWidth: number;
  /** Accessible name of the play area. */
  label: string;
  onPause: () => void;
  onPointerCancel?: PointerEventHandler<HTMLCanvasElement>;
  onPointerDown?: PointerEventHandler<HTMLCanvasElement>;
  onPointerMove?: PointerEventHandler<HTMLCanvasElement>;
  onPointerUp?: PointerEventHandler<HTMLCanvasElement>;
  onResume: () => void;
  onStart: () => void;
  phase: ArcadePhase;
  /** How many canvas pixels there are per game unit. */
  scale?: number;
}

/**
 * The frame every arcade game is played in: a canvas that keeps its shape, a start button
 * on the field, and pause and resume that work the same everywhere. Drawing is left to the game.
 */
function ArcadeCanvas({
  canvasRef,
  children,
  controls,
  fieldHeight,
  fieldWidth,
  label,
  onPause,
  onPointerCancel,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onResume,
  onStart,
  phase,
  scale = 1,
}: ArcadeCanvasProps) {
  const { t } = useT();
  const paused = phase === 'paused';

  return (
    <div
      className={styles.root}
      style={{ '--aspect': fieldWidth / fieldHeight } as React.CSSProperties}
    >
      <StartGate
        className={styles.gate}
        isScreen
        isWaiting={phase === 'ready'}
        label={t('play.arcade.start')}
        onStart={onStart}
      >
        <div aria-label={label} className={styles.field} role="group">
          {children ?? (
            <canvas
              aria-hidden="true"
              className={styles.canvas}
              height={fieldHeight * scale}
              onPointerCancel={onPointerCancel}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              ref={canvasRef}
              width={fieldWidth * scale}
            />
          )}

          {paused && (
            <div className={styles.paused}>
              <p className={styles.pausedLabel}>{t('play.arcade.paused')}</p>

              <Button icon="play" onClick={onResume} ref={focusOnMount} size="lg" variant="start">
                {t('play.arcade.resume')}
              </Button>
            </div>
          )}
        </div>
      </StartGate>

      <div className={styles.controls}>
        {controls}

        {(phase === 'running' || paused) && (
          <Button
            icon={paused ? 'play' : 'pause'}
            onClick={paused ? onResume : onPause}
            size="sm"
            variant="pause"
          >
            {paused ? t('play.arcade.resume') : t('play.arcade.pause')}
          </Button>
        )}
      </div>
    </div>
  );
}

ArcadeCanvas.displayName = 'ArcadeCanvas';

export default ArcadeCanvas;
