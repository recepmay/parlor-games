import Heading from '@/components/atoms/heading/heading';
import Text from '@/components/atoms/text/text';
import ButtonLink from '@/components/molecules/button-link/button-link';
import Button from '@/components/molecules/button/button';
import PageTemplate from '@/components/templates/page-template/page-template';
import { REPORT_ADDRESS } from '@/libraries/constants/site-address';
import { useT } from '@/libraries/contexts/i18n-context';

import styles from './error-template.module.scss';

export interface ErrorTemplateProps {
  onRetry: () => void;
}

/** The page people see when something broke, with a way to try again and a way out. */
function ErrorTemplate({ onRetry }: ErrorTemplateProps) {
  const { t } = useT();

  return (
    <PageTemplate width="column">
      <div className={styles.root} role="alert">
        <Heading as="h1" size="xl">
          {t('error.title')}
        </Heading>

        <Text tone="muted">{t('error.body')}</Text>

        <div className={styles.actions}>
          <Button icon="restart" onClick={onRetry} variant="restart">
            {t('error.retry')}
          </Button>

          <ButtonLink href="/" icon="back" variant="secondary">
            {t('error.back')}
          </ButtonLink>

          <ButtonLink href={REPORT_ADDRESS} rel="noreferrer" target="_blank" variant="ghost">
            {t('error.report')}
          </ButtonLink>
        </div>
      </div>
    </PageTemplate>
  );
}

ErrorTemplate.displayName = 'ErrorTemplate';

export default ErrorTemplate;
