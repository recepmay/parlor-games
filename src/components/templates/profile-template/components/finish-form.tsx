'use client';

import { useState } from 'react';

import Text from '@/components/atoms/text/text';
import AgreeField from '@/components/molecules/agree-field/agree-field';
import Button from '@/components/molecules/button/button';
import FormField from '@/components/molecules/form-field/form-field';
import RequestNotice from '@/components/molecules/request-notice/request-notice';
import ServiceForm from '@/components/molecules/service-form/service-form';
import { LOWEST_AGE } from '@/libraries/constants/account-service';
import { useT } from '@/libraries/contexts/i18n-context';
import { useAccountRequest } from '@/libraries/hooks/account/use-account-request';
import { useStoredText } from '@/libraries/hooks/browser/use-stored-text';
import {
  PLAYER_NAME_MAX_LENGTH,
  usePlayerNames,
} from '@/libraries/hooks/progress/use-player-names';
import { completeAccount, deleteAccount } from '@/libraries/utilities/account/account-actions';
import { cleanName } from '@/libraries/utilities/account/account-form';
import { focusFirstProblem } from '@/libraries/utilities/account/focus-problem';
import { findPicture, PICTURE_KEY } from '@/libraries/utilities/progress/profile';

import styles from '../profile-template.module.scss';

export interface FinishFormProps {
  email: string;
  /** They do not want an account after all, and it is gone. */
  onStop: () => void;
  suggestedName: string;
}

/**
 * Somebody who came with Google or a link has not said how old they are. Until they do, nothing about
 * them is kept but the address they signed in with.
 */
function FinishForm({ email, onStop, suggestedName }: FinishFormProps) {
  const { t } = useT();
  const { isBusy, problem, send } = useAccountRequest();
  const { names } = usePlayerNames();
  const picture = findPicture(useStoredText(PICTURE_KEY));
  const [typedName, setTypedName] = useState<null | string>(null);
  const [hasAgreed, setHasAgreed] = useState(false);
  const [problems, setProblems] = useState<{ agree?: string; name?: string }>({});
  const name = typedName ?? (names[0] || suggestedName);

  const submit = async (form: HTMLFormElement) => {
    const found = {
      agree: hasAgreed ? undefined : t('account.errors.agree', { age: LOWEST_AGE }),
      name: cleanName(name) ? undefined : t('account.errors.name'),
    };

    setProblems(found);
    if (focusFirstProblem(form, found)) return;
    await send(() => completeAccount({ name: cleanName(name), picture }));
  };

  return (
    <ServiceForm className={styles.narrow} onSubmit={submit}>
      <Text tone="muted">{t('account.finish.text', { email })}</Text>

      <FormField
        autoComplete="nickname"
        hint={t('account.nameHint')}
        id="finish-name"
        label={t('room.nameLabel')}
        maxLength={PLAYER_NAME_MAX_LENGTH}
        name="name"
        onChange={(text) => {
          setTypedName(text);
          setProblems({ ...problems, name: undefined });
        }}
        problem={problems.name}
        required
        value={name}
      />

      <AgreeField
        isChecked={hasAgreed}
        onChange={(isChecked) => {
          setHasAgreed(isChecked);
          setProblems({ ...problems, agree: undefined });
        }}
        problem={problems.agree}
      />

      <div className={styles.actions}>
        <Button isBusy={isBusy} type="submit" variant="start">
          {t('account.finish.submit')}
        </Button>

        <Button
          isBusy={isBusy}
          onClick={() =>
            void send(deleteAccount).then((isDone) => {
              if (isDone) onStop();
            })
          }
          variant="ghost"
        >
          {t('account.finish.stop')}
        </Button>
      </div>

      <RequestNotice problem={problem} />
    </ServiceForm>
  );
}

FinishForm.displayName = 'FinishForm';

export default FinishForm;
