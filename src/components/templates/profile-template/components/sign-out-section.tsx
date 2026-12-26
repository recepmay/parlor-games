'use client';

import { useState } from 'react';

import Button from '@/components/molecules/button/button';
import PageSection from '@/components/molecules/page-section/page-section';
import RequestNotice from '@/components/molecules/request-notice/request-notice';
import { useT } from '@/libraries/contexts/i18n-context';
import { useAccountRequest } from '@/libraries/hooks/account/use-account-request';
import { signOut, wouldLoseResults } from '@/libraries/utilities/account/account-actions';
import { focusOnMount } from '@/libraries/utilities/browser/focus';

import styles from '../profile-template.module.scss';

export interface SignOutSectionProps {
  onDone: () => void;
}

type Scope = Parameters<typeof signOut>[0];

/** Signing out takes the results off the device, so it asks when some are not saved yet. */
function SignOutSection({ onDone }: SignOutSectionProps) {
  const { t } = useT();
  const { isBusy, problem, send } = useAccountRequest();
  const [hasAsked, setHasAsked] = useState(false);
  const [riskyScope, setRiskyScope] = useState<null | Scope>(null);

  const leave = (scope: Scope) =>
    send(async () => {
      if (riskyScope === null && (await wouldLoseResults())) {
        setRiskyScope(scope);

        return null;
      }

      const signOutProblem = await signOut(scope);
      if (!signOutProblem) onDone();

      return signOutProblem;
    });

  return (
    <PageSection text={t('account.profile.signOutText')} title={t('account.profile.signOutTitle')}>
      <RequestNotice
        done={riskyScope ? t('account.profile.signOutRisk') : null}
        problem={problem}
      />

      <div className={styles.actions}>
        {riskyScope ? (
          <>
            <Button
              icon="leave"
              isBusy={isBusy}
              onClick={() => void leave(riskyScope)}
              ref={focusOnMount}
              variant="accent"
            >
              {t('account.profile.signOutAnyway')}
            </Button>

            <Button
              onClick={() => {
                setRiskyScope(null);
                setHasAsked(true);
              }}
              variant="secondary"
            >
              {t('account.profile.stay')}
            </Button>
          </>
        ) : (
          <>
            <Button
              icon="leave"
              isBusy={isBusy}
              onClick={() => void leave('local')}
              ref={hasAsked ? focusOnMount : undefined}
              variant="secondary"
            >
              {t('account.profile.signOut')}
            </Button>

            <Button isBusy={isBusy} onClick={() => void leave('global')} variant="ghost">
              {t('account.profile.signOutAll')}
            </Button>
          </>
        )}
      </div>
    </PageSection>
  );
}

SignOutSection.displayName = 'SignOutSection';

export default SignOutSection;
