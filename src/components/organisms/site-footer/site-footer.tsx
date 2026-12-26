import classNames from 'classnames';
import Link from 'next/link';

import Text from '@/components/atoms/text/text';
import { hasAccounts } from '@/libraries/constants/account-service';
import { getTranslator } from '@/libraries/getters/get-translator';
import layout from '@/styles/layout.module.scss';

import styles from './site-footer.module.scss';

function SiteFooter() {
  const { t } = getTranslator();

  return (
    <footer className={styles.root}>
      <div className={classNames(styles.inner, layout.full)}>
        <Text size="sm" tone="muted">
          {t(hasAccounts ? 'site.footerWithAccounts' : 'site.footer')}
        </Text>

        <nav aria-label={t('site.footerNavLabel')} className={styles.links}>
          <Link className={styles.link} href="/results/">
            {t('site.results')}
          </Link>

          <Link className={styles.link} href="/settings/">
            {t('site.settings')}
          </Link>

          <Link className={styles.link} href="/about/">
            {t('site.about')}
          </Link>
        </nav>
      </div>
    </footer>
  );
}

SiteFooter.displayName = 'SiteFooter';

export default SiteFooter;
