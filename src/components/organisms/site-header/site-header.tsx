import type { CSSProperties } from 'react';

import classNames from 'classnames';
import Link from 'next/link';

import type { PageWidth } from '@/types/page-width';

import { getTranslator } from '@/libraries/getters/get-translator';
import layout from '@/styles/layout.module.scss';

import styles from './site-header.module.scss';

/** Matches the width of the page content, so the header and footer line up with the columns below. */
export interface SiteHeaderProps {
  width?: PageWidth;
}

function SiteHeader({ width = 'wide' }: SiteHeaderProps) {
  const { t } = getTranslator();
  const letters = Array.from(t('site.name'));
  return (
    <header className={styles.root}>
      <div className={classNames(styles.inner, layout[width])}>
        <Link aria-label={t('site.homeLabel')} className={styles.brand} href="/">
          <span aria-hidden="true" className={styles.mark}>
            <i className={styles.pebble} />
            <i className={styles.arch} />
            <i className={styles.leaf} />
          </span>
          <span aria-hidden="true" className={styles.name}>
            {letters.map((letter, position) => (
              <span
                className={styles.letter}
                key={`${letter}-${position}`}
                style={{ '--position': position } as CSSProperties}
              >
                {letter}
              </span>
            ))}
          </span>
        </Link>
        <nav aria-label={t('site.navLabel')}>
          <Link className={styles.link} href="/#games">
            {t('site.allGames')}
          </Link>
          <Link className={styles.link} href="/room/">
            {t('site.playOnline')}
          </Link>
        </nav>
      </div>
    </header>
  );
}

SiteHeader.displayName = 'SiteHeader';

export default SiteHeader;
