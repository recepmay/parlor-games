'use client';

import Text from '@/components/atoms/text/text';
import Button from '@/components/molecules/button/button';
import PageSection from '@/components/molecules/page-section/page-section';
import { useT } from '@/libraries/contexts/i18n-context';
import { useSavingState } from '@/libraries/hooks/account/use-account';
import { saveResultsNow } from '@/libraries/utilities/account/results-keeper';

import styles from '../profile-template.module.scss';

const TEXTS = {
  saved: 'account.profile.resultsSaved',
  saving: 'account.profile.resultsSaving',
  waiting: 'account.profile.resultsWaiting',
} as const;

/** Whether the results of this device are in the account. They go there by themselves. */
function SavedResultsSection() {
  const { t } = useT();
  const savingState = useSavingState();

  return (
    <PageSection text={t('account.profile.resultsText')} title={t('account.profile.resultsTitle')}>
      <div role="status">
        <Text>{t(TEXTS[savingState])}</Text>
      </div>

      <div className={styles.actions}>
        <Button
          disabled={savingState === 'saving'}
          onClick={() => void saveResultsNow()}
          variant="secondary"
        >
          {t('account.profile.saveNow')}
        </Button>
      </div>
    </PageSection>
  );
}

SavedResultsSection.displayName = 'SavedResultsSection';

export default SavedResultsSection;
