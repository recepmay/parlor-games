import classNames from 'classnames';
import Link from 'next/link';

import type { PageWidth } from '@/types/page-width';

import Text from '@/components/atoms/text/text';
import { getTranslator } from '@/libraries/getters/get-translator';
import layout from '@/styles/layout.module.scss';

import styles from './site-footer.module.scss';

/** Matches the width of the page content, so the header and footer line up with the columns below. */
export interface SiteFooterProps {
  width?: PageWidth;
}

function SiteFooter({ width = 'wide' }: SiteFooterProps) {
  const { t } = getTranslator();
  return (
    <footer className={styles.root}>
      <div className={classNames(styles.inner, layout[width])}>
        <Text size="sm" tone="muted">
          {t('site.footer')}
        </Text>
        <Link className={styles.link} href="/results/">
          {t('site.results')}
        </Link>
      </div>
    </footer>
  );
}

SiteFooter.displayName = 'SiteFooter';

export default SiteFooter;
