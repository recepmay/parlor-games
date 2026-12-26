'use client';

import { type ReactNode, type Ref, useId } from 'react';

import type { IconName } from '@/libraries/constants/icons';

import Heading from '@/components/atoms/heading/heading';
import Icon from '@/components/atoms/icon/icon';

import styles from './panel-menu.module.scss';

export interface PanelMenuProps {
  children: ReactNode;
  icon: IconName;
  onOpenChange?: (isOpen: boolean) => void;
  panelRef?: Ref<HTMLDivElement>;
  title: string;
}

/** A small button with a panel behind it. It opens over the page, so a game stays where it is. */
function PanelMenu({ children, icon, onOpenChange, panelRef, title }: PanelMenuProps) {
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
        <Icon name={icon} size={20} />
      </button>

      <div
        aria-labelledby={titleId}
        className={styles.panel}
        id={panelId}
        onToggle={(event) => onOpenChange?.(event.newState === 'open')}
        popover="auto"
        ref={panelRef}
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

PanelMenu.displayName = 'PanelMenu';

export default PanelMenu;
