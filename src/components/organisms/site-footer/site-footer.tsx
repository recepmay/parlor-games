import classNames from 'classnames';

import Text from '@/components/atoms/text/text';
import { getTranslator } from '@/libraries/getters/get-translator';

import styles from './site-footer.module.scss';

/** Matches the width of the page content, so the header and footer line up with the columns below. */
export interface SiteFooterProps {
  width?: 'arena' | 'game' | 'wide';
}

function SiteFooter({ width = 'wide' }: SiteFooterProps) {
  const { t } = getTranslator();
  return (
    <footer className={styles.root}>
      <div className={classNames(styles.inner, styles[width])}>
        <Text size="sm" tone="muted">
          {t('site.footer')}
        </Text>
      </div>
    </footer>
  );
}

SiteFooter.displayName = 'SiteFooter';

export default SiteFooter;
