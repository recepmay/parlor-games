'use client';

import { type ReactNode, useId } from 'react';

import Heading from '@/components/atoms/heading/heading';
import Icon from '@/components/atoms/icon/icon';

import styles from './help-menu.module.scss';

export interface HelpMenuProps {
  children: ReactNode;
  title: string;
}

/** A question mark with the help behind it. It opens over the page, so a game stays where it is. */
function HelpMenu({ children, title }: HelpMenuProps) {
  const panelId = useId();
  const titleId = useId();

  return (
    <>
      <button
        aria-label={title}
        className={styles.toggle}
        popoverTarget={panelId}
        title={title}
        type="button"
      >
        <Icon name="help" size={20} />
      </button>

      <div
        aria-labelledby={titleId}
        className={styles.panel}
        id={panelId}
        popover="auto"
        role="dialog"
      >
        <Heading as="h2" id={titleId} size="lg">
          {title}
        </Heading>

        {children}
      </div>
    </>
  );
}

HelpMenu.displayName = 'HelpMenu';

export default HelpMenu;
