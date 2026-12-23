'use client';

import classNames from 'classnames';
import { useEffect, useRef } from 'react';

import type { Outcome } from '@/types/game';
import type { Standing } from '@/types/players';

import Heading from '@/components/atoms/heading/heading';
import Icon from '@/components/atoms/icon/icon';
import Text from '@/components/atoms/text/text';
import ButtonLink from '@/components/molecules/button-link/button-link';
import Button from '@/components/molecules/button/button';
import StandingsList from '@/components/molecules/standings-list/standings-list';

import styles from './result-panel.module.scss';

export interface ResultPanelProps {
  /** Replaces the link back to the games with a button, for a match inside a room. */
  backAction?: { label: string; onClick: () => void };
  backLabel: string;
  headline: string;
  onPlayAgain: () => void;
  outcome: Outcome;
  playAgainLabel: string;
  /** The ranking of a match between several people, with the name that describes it. */
  standings?: { label: string; rows: readonly Standing[] };
  summary?: string;
  /** Shown in place of the play again button when somebody else decides when the next match starts. */
  waitingLabel?: string;
}

/** Shown when a match ends. Takes focus (without scrolling the page) so keyboard and screen-reader users land on it. */
function ResultPanel({
  backAction,
  backLabel,
  headline,
  onPlayAgain,
  outcome,
  playAgainLabel,
  standings,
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
        <Icon
          name={outcome === 'win' ? 'trophy' : outcome === 'draw' ? 'shuffle' : 'restart'}
          size={28}
        />
      </div>
      <div className={styles.copy}>
        <Heading as="h2" size="lg">
          {headline}
        </Heading>
        {summary && (
          <Text tone="muted" weight="medium">
            {summary}
          </Text>
        )}
      </div>
      {standings && (
        <div className={styles.standings}>
          <StandingsList label={standings.label} standings={standings.rows} />
        </div>
      )}
      <div className={styles.actions}>
        {waitingLabel ? (
          <div role="status">
            <Text tone="muted" weight="medium">
              {waitingLabel}
            </Text>
          </div>
        ) : (
          <Button icon="restart" onClick={onPlayAgain} variant="restart">
            {playAgainLabel}
          </Button>
        )}
        {backAction ? (
          <Button icon="back" onClick={backAction.onClick} variant="secondary">
            {backAction.label}
          </Button>
        ) : (
          <ButtonLink href="/" icon="back" variant="secondary">
            {backLabel}
          </ButtonLink>
        )}
      </div>
    </section>
  );
}

ResultPanel.displayName = 'ResultPanel';

export default ResultPanel;
