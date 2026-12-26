'use client';

import classNames from 'classnames';
import { type ReactNode, useId, useState } from 'react';

import Icon from '@/components/atoms/icon/icon';

import styles from './settings-fold.module.scss';

export interface SettingsFoldProps {
  children: ReactNode;
  /** What is chosen right now, shown on the closed fold. Already translated. */
  summary: string;
  title: string;
}

/** Only narrow screens fold the settings away, so that the game itself is in view. */
function SettingsFold({ children, summary, title }: SettingsFoldProps) {
  const [isOpen, setIsOpen] = useState(false);
  const contentId = useId();

  return (
    <>
      <button
        aria-controls={contentId}
        aria-expanded={isOpen}
        className={styles.toggle}
        onClick={() => setIsOpen((wasOpen) => !wasOpen)}
        type="button"
      >
        <span>{title}</span>

        <span className={styles.summary}>{summary}</span>

        <Icon className={classNames(styles.chevron, isOpen && styles.chevronOpen)} name="chevron" />
      </button>

      <div className={classNames(styles.content, !isOpen && styles.folded)} id={contentId}>
        {children}
      </div>
    </>
  );
}

SettingsFold.displayName = 'SettingsFold';

export default SettingsFold;
