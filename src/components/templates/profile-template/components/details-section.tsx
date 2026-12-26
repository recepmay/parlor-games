'use client';

import { useState } from 'react';

import type { Account } from '@/libraries/utilities/account/account-state';

import Button from '@/components/molecules/button/button';
import FormField from '@/components/molecules/form-field/form-field';
import PageSection from '@/components/molecules/page-section/page-section';
import PicturePicker from '@/components/molecules/picture-picker/picture-picker';
import RequestNotice from '@/components/molecules/request-notice/request-notice';
import ServiceForm from '@/components/molecules/service-form/service-form';
import { useT } from '@/libraries/contexts/i18n-context';
import { useAccountRequest } from '@/libraries/hooks/account/use-account-request';
import { PLAYER_NAME_MAX_LENGTH } from '@/libraries/hooks/progress/use-player-names';
import { saveDetails } from '@/libraries/utilities/account/account-actions';
import { cleanName } from '@/libraries/utilities/account/account-form';
import { focusFirstProblem } from '@/libraries/utilities/account/focus-problem';

import styles from '../profile-template.module.scss';

export interface DetailsSectionProps {
  account: Account;
}

/** What others see. Saved with a button, because it goes to every device. */
function DetailsSection({ account }: DetailsSectionProps) {
  const { t } = useT();
  const { isBusy, problem, send, setProblem } = useAccountRequest();
  const [draft, setDraft] = useState({ name: account.name, picture: account.picture });
  const [nameProblem, setNameProblem] = useState<string>();
  const [isSaved, setIsSaved] = useState(false);
  const name = cleanName(draft.name);

  const change = (changes: Partial<typeof draft>) => {
    setDraft({ ...draft, ...changes });
    setIsSaved(false);
    setNameProblem(undefined);
    setProblem(null);
  };

  const submit = async (form: HTMLFormElement) => {
    const found = name ? undefined : t('account.errors.name');
    setNameProblem(found);
    if (focusFirstProblem(form, { name: found })) return;
    setIsSaved(await send(() => saveDetails({ name, picture: draft.picture })));
  };

  return (
    <PageSection text={t('account.profile.detailsText')} title={t('account.profile.detailsTitle')}>
      <ServiceForm onSubmit={submit}>
        <FormField
          autoComplete="nickname"
          id="profile-name"
          label={t('room.nameLabel')}
          maxLength={PLAYER_NAME_MAX_LENGTH}
          name="name"
          onChange={(value) => change({ name: value })}
          problem={nameProblem}
          required
          value={draft.name}
        />

        <PicturePicker
          name={draft.name}
          onChange={(picture) => change({ picture })}
          value={draft.picture}
        />

        <div className={styles.actions}>
          <Button isBusy={isBusy} type="submit" variant="start">
            {t('account.profile.save')}
          </Button>
        </div>

        <RequestNotice done={isSaved ? t('account.profile.saved') : null} problem={problem} />
      </ServiceForm>
    </PageSection>
  );
}

DetailsSection.displayName = 'DetailsSection';

export default DetailsSection;
