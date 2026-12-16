import Text from '@/components/atoms/text/text';
import { getTranslator } from '@/libraries/getters/get-translator';

import styles from './site-footer.module.scss';

function SiteFooter() {
  const { t } = getTranslator();
  return (
    <footer className={styles.root}>
      <div className={styles.inner}>
        <Text size="sm" tone="muted">
          {t('site.footer')}
        </Text>
      </div>
    </footer>
  );
}

SiteFooter.displayName = 'SiteFooter';

export default SiteFooter;
