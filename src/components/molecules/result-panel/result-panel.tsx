'use client';

import classNames from 'classnames';
import { type ReactNode, useEffect, useRef } from 'react';

import type { IconName } from '@/libraries/constants/icons';
import type { Outcome } from '@/types/game';

import Heading from '@/components/atoms/heading/heading';
import Icon from '@/components/atoms/icon/icon';
import Text from '@/components/atoms/text/text';
import ButtonLink from '@/components/molecules/button-link/button-link';
import Button from '@/components/molecules/button/button';
import { useWindowKey } from '@/libraries/hooks/browser/use-window-key';

import styles from './result-panel.module.scss';

/** A button, or a link when it leads to another page. */
export type ResultAction = ({ href: string } | { onClick: () => void }) & {
  icon: IconName;
  label: string;
};

export interface ResultPanelProps {
  /** The way out of a finished match inside a room. Everywhere else the page has its own way back. */
  backAction?: { label: string; onClick: () => void };
  /** Stands beside the headline, for example the stars of a win. */
  extra?: ReactNode;
  headline: string;
  /** What else makes sense now. There is room for two buttons in all. */
  moreActions?: readonly ResultAction[];
  /** Left out when a run can be played only once. */
  onPlayAgain?: () => void;
  outcome: Outcome;
  playAgainLabel: string;
  summary?: string;
  /** Shown in place of the play again button when somebody else decides when the next match starts. */
  waitingLabel?: string;
}

const OUTCOME_ICONS: Record<Outcome, IconName> = { draw: 'shuffle', lose: 'sad', win: 'trophy' };

function ActionButton({ action }: { action: ResultAction }) {
  if ('href' in action) {
    return (
      <ButtonLink href={action.href} icon={action.icon} size="sm" variant="secondary">
        {action.label}
      </ButtonLink>
    );
  }

  return (
    <Button icon={action.icon} onClick={action.onClick} size="sm" variant="secondary">
      {action.label}
    </Button>
  );
}

/** Shown when a match ends, in the place of the round info. Takes focus (without scrolling the page) so keyboard and screen-reader users land on it. */
function ResultPanel({
  backAction,
  extra,
  headline,
  moreActions = [],
  onPlayAgain,
  outcome,
  playAgainLabel,
  summary,
  waitingLabel,
}: ResultPanelProps) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    ref.current?.focus({ preventScroll: true });
  }, []);

  // The panel has the focus when a run ends, so Enter alone starts the next one. A key that is still
  // held down from the game does not count.
  useWindowKey('keydown', (event) => {
    if (event.key !== 'Enter' || event.repeat || event.target !== ref.current) return;
    if (waitingLabel || !onPlayAgain) return;
    // Otherwise the same key press would also reach the start button that takes the focus next.
    event.preventDefault();
    onPlayAgain();
  });

  return (
    <section
      aria-live="polite"
      className={classNames(styles.root, styles[outcome])}
      data-result-panel
      ref={ref}
      tabIndex={-1}
    >
      <div className={styles.badge}>
        <Icon name={OUTCOME_ICONS[outcome]} size={24} />
      </div>

      <div className={styles.copy}>
        <div className={styles.headlineRow}>
          <Heading as="h2" className={styles.headline} size="lg">
            {headline}
          </Heading>

          {extra}
        </div>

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
          onPlayAgain && (
            <Button icon="restart" onClick={onPlayAgain} size="sm" variant="restart">
              {playAgainLabel}
            </Button>
          )
        )}

        {moreActions.map((action) => (
          <ActionButton action={action} key={action.icon} />
        ))}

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
