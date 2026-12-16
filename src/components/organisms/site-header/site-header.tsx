import type { CSSProperties } from 'react';

import Link from 'next/link';

import { getTranslator } from '@/libraries/getters/get-translator';

import styles from './site-header.module.scss';

function SiteHeader() {
  const { t } = getTranslator();
  const letters = Array.from(t('site.name'));
  return (
    <header className={styles.root}>
      <div className={styles.inner}>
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
        </nav>
      </div>
    </header>
  );
}

SiteHeader.displayName = 'SiteHeader';

export default SiteHeader;
