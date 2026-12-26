import type { CSSProperties } from 'react';

import classNames from 'classnames';
import Link from 'next/link';

import Icon from '@/components/atoms/icon/icon';
import AccountLink from '@/components/molecules/account-link/account-link';
import LookMenu from '@/components/molecules/look-menu/look-menu';
import NavLink from '@/components/molecules/nav-link/nav-link';
import PointsLink from '@/components/molecules/points-link/points-link';
import GameFinder from '@/components/organisms/game-finder/game-finder';
import { hasAccounts } from '@/libraries/constants/account-service';
import { getTranslator } from '@/libraries/getters/get-translator';
import layout from '@/styles/layout.module.scss';

import styles from './site-header.module.scss';

function SiteHeader() {
  const { t } = getTranslator();
  const letters = Array.from(t('site.name'));

  return (
    <header className={styles.root}>
      <div className={classNames(styles.inner, layout.full)}>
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
                data-letter={letter}
                key={`${letter}-${position}`}
                style={{ '--position': position } as CSSProperties}
              >
                {letter}
              </span>
            ))}
          </span>
        </Link>

        <nav aria-label={t('site.navLabel')}>
          <NavLink
            className={classNames(styles.link, styles.wide)}
            href="/#games"
            paths={['/', '/games/']}
          >
            {t('site.allGames')}
          </NavLink>

          <NavLink className={styles.link} href="/daily/" paths={['/daily/']}>
            {t('site.daily')}
          </NavLink>

          <NavLink
            aria-label={t('site.playOnline')}
            className={styles.link}
            href="/room/"
            paths={['/room/', '/turns/', '/tournament/']}
          >
            <span className={styles.wide}>{t('site.playOnline')}</span>

            <span className={styles.narrow}>{t('site.playOnlineShort')}</span>
          </NavLink>

          <span className={styles.finder}>
            <GameFinder hasShortcut />
          </span>

          <PointsLink />

          <NavLink
            aria-label={t('site.settings')}
            className={classNames(styles.settings, styles.wide)}
            href="/settings/"
            paths={['/settings/']}
            title={t('site.settings')}
          >
            <Icon name="settings" size={20} />
          </NavLink>

          <span className={classNames(styles.look, hasAccounts && styles.wide)}>
            <LookMenu />
          </span>

          {hasAccounts && <AccountLink />}
        </nav>
      </div>
    </header>
  );
}

SiteHeader.displayName = 'SiteHeader';

export default SiteHeader;
