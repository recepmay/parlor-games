'use client';

import classNames from 'classnames';
import { useEffect, useRef } from 'react';

import type { Outcome } from '@/types/game';

import Heading from '@/components/atoms/heading/heading';
import Icon from '@/components/atoms/icon/icon';
import Text from '@/components/atoms/text/text';
import ButtonLink from '@/components/molecules/button-link/button-link';
import Button from '@/components/molecules/button/button';

import styles from './result-panel.module.scss';

export interface ResultPanelProps {
  backLabel: string;
  headline: string;
  onPlayAgain: () => void;
  outcome: Outcome;
  playAgainLabel: string;
  summary?: string;
}

/** Shown under the stage when a match ends. Takes focus so keyboard and screen-reader users land on it. */
function ResultPanel({
  backLabel,
  headline,
  onPlayAgain,
  outcome,
  playAgainLabel,
  summary,
}: ResultPanelProps) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    ref.current?.focus({ preventScroll: false });
    ref.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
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
      <div className={styles.actions}>
        <Button icon="restart" onClick={onPlayAgain} variant="accent">
          {playAgainLabel}
        </Button>
        <ButtonLink href="/" icon="back" variant="secondary">
          {backLabel}
        </ButtonLink>
      </div>
    </section>
  );
}

ResultPanel.displayName = 'ResultPanel';

export default ResultPanel;
