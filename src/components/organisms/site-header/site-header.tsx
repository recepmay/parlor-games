import Link from 'next/link';

import { getTranslator } from '@/libraries/getters/get-translator';

import styles from './site-header.module.scss';

function SiteHeader() {
  const { t } = getTranslator();
  return (
    <header className={styles.root}>
      <div className={styles.inner}>
        <Link aria-label={t('site.homeLabel')} className={styles.brand} href="/">
          <span aria-hidden="true" className={styles.mark}>
            <i className={styles.circle} />
            <i className={styles.arch} />
            <i className={styles.square} />
          </span>
          <span className={styles.name}>{t('site.name')}</span>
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
