'use client';

import classNames from 'classnames';
import { useEffect, useRef } from 'react';

import type { Outcome } from '@/types/game';

import Heading from '@/components/atoms/heading/heading';
import Icon, { type IconName } from '@/components/atoms/icon/icon';
import Text from '@/components/atoms/text/text';
import Button from '@/components/molecules/button/button';

import styles from './result-panel.module.scss';

export interface ResultPanelProps {
  /** The way out of a finished match inside a room. Everywhere else the page has its own way back. */
  backAction?: { label: string; onClick: () => void };
  headline: string;
  onPlayAgain: () => void;
  outcome: Outcome;
  playAgainLabel: string;
  /** Lets people tell others about the result. */
  shareAction?: { label: string; onClick: () => void };
  summary?: string;
  /** Shown in place of the play again button when somebody else decides when the next match starts. */
  waitingLabel?: string;
}

const OUTCOME_ICONS: Record<Outcome, IconName> = { draw: 'shuffle', lose: 'sad', win: 'trophy' };

/** Shown when a match ends, in the place of the round info. Takes focus (without scrolling the page) so keyboard and screen-reader users land on it. */
function ResultPanel({
  backAction,
  headline,
  onPlayAgain,
  outcome,
  playAgainLabel,
  shareAction,
  summary,
  waitingLabel,
}: ResultPanelProps) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    ref.current?.focus({ preventScroll: true });
  }, []);

  return (
    <section
      aria-live="polite"
      className={classNames(styles.root, styles[outcome])}
      ref={ref}
      tabIndex={-1}
    >
      <div className={styles.badge}>
        <Icon name={OUTCOME_ICONS[outcome]} size={24} />
      </div>
      <div className={styles.copy}>
        <Heading as="h2" className={styles.headline} size="lg">
          {headline}
        </Heading>
        {summary && (
          <Text size="sm" tone="muted" weight="medium">
            {summary}
          </Text>
        )}
      </div>
      <div className={styles.actions}>
        {waitingLabel ? (
          <div role="status">
            <Text size="sm" tone="muted" weight="medium">
              {waitingLabel}
            </Text>
          </div>
        ) : (
          <Button icon="restart" onClick={onPlayAgain} size="sm" variant="restart">
            {playAgainLabel}
          </Button>
        )}
        {shareAction && (
          <Button icon="share" onClick={shareAction.onClick} size="sm" variant="secondary">
            {shareAction.label}
          </Button>
        )}
        {backAction && (
          <Button icon="back" onClick={backAction.onClick} size="sm" variant="secondary">
            {backAction.label}
          </Button>
        )}
      </div>
    </section>
  );
}

ResultPanel.displayName = 'ResultPanel';

export default ResultPanel;
