'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';

import Text from '@/components/atoms/text/text';
import ButtonLink from '@/components/molecules/button-link/button-link';
import Button from '@/components/molecules/button/button';
import RequestNotice from '@/components/molecules/request-notice/request-notice';
import { useT } from '@/libraries/contexts/i18n-context';
import { useAccount } from '@/libraries/hooks/account/use-account';
import { useAccountRequest } from '@/libraries/hooks/account/use-account-request';
import { useIsInBrowser } from '@/libraries/hooks/browser/use-browser-value';
import { confirmLink, tradeArrivalCode } from '@/libraries/utilities/account/account-actions';
import { hasSession } from '@/libraries/utilities/account/account-client';
import { type EmailLink, readArrival } from '@/libraries/utilities/account/arrival';
import { readReturnPlace } from '@/libraries/utilities/account/return-place';

import styles from '../account-template.module.scss';

const PROFILE = '/profile/';
const NEW_PASSWORD = '/new-password/';

/** Other links sign somebody in, who then goes back to where they were. */
const TARGETS: Partial<Record<EmailLink, string>> = {
  email_change: PROFILE,
  recovery: NEW_PASSWORD,
};

const questionFor = (link: EmailLink) =>
  link === 'recovery'
    ? 'account.arrival.confirmPassword'
    : link === 'email_change'
      ? 'account.arrival.confirmEmail'
      : 'account.arrival.confirm';

/** What the address says is only known in the browser. */
function ArrivalView() {
  const { t } = useT();

  return useIsInBrowser() ? <Arrived /> : <Text tone="muted">{t('account.checking')}</Text>;
}

/**
 * Where links from emails and Google lead to. A link asks for one click, because the programs that
 * look through emails for viruses open every link, and it only works once.
 */
function Arrived() {
  const { t } = useT();
  const router = useRouter();
  const { isBusy, problem, send } = useAccountRequest();
  const { status } = useAccount();
  const [isHalfway, setIsHalfway] = useState(false);
  const [isSignedIn, setIsSignedIn] = useState(false);
  const hasStarted = useRef(false);
  // Read once, because after that the address is cleaned.
  const [arrival] = useState(() => readArrival(window.location.search, window.location.hash));

  const goOn = useCallback(
    (target: null | string) => {
      // Some links only do half of the work, and nobody is signed in by them.
      if (!hasSession()) setIsHalfway(true);
      else if (target) router.replace(target);
      else setIsSignedIn(true);
    },
    [router]
  );

  // Back to where they were, but a new account needs a name first, which the profile asks for.
  useEffect(() => {
    if (!isSignedIn || status === 'checking' || status === 'signedOut') return;
    router.replace(status === 'signedIn' ? readReturnPlace() : PROFILE);
  }, [isSignedIn, router, status]);

  useEffect(() => {
    if (arrival.kind !== 'code' || hasStarted.current) return;
    hasStarted.current = true;

    void send(() => tradeArrivalCode(arrival.code)).then((isDone) => {
      if (isDone) goOn(arrival.wantsPassword ? NEW_PASSWORD : null);
    });
  }, [arrival, goOn, send]);

  // What is in the address opens the account, so it should not stay in the history of the browser.
  useEffect(() => {
    window.history.replaceState(window.history.state, '', window.location.pathname);
  }, []);

  const shownProblem = arrival.kind === 'failed' ? arrival.problem : problem;

  if (isHalfway) return <RequestNotice done={t('account.arrival.emailHalf')} problem={null} />;

  if (shownProblem) {
    return (
      <>
        <RequestNotice problem={shownProblem} />

        <div className={styles.actions}>
          <ButtonLink href="/sign-in/" variant="secondary">
            {t('account.signIn.title')}
          </ButtonLink>
        </div>
      </>
    );
  }

  if (arrival.kind === 'link') {
    return (
      <>
        <Text tone="muted">{t(questionFor(arrival.link))}</Text>

        <div className={styles.actions}>
          <Button
            isBusy={isBusy}
            onClick={() =>
              void send(() => confirmLink(arrival.tokenHash, arrival.link)).then((isDone) => {
                if (isDone) goOn(TARGETS[arrival.link] ?? null);
              })
            }
            variant="start"
          >
            {t('account.arrival.continue')}
          </Button>
        </div>
      </>
    );
  }

  if (arrival.kind === 'nothing') {
    return (
      <>
        <Text tone="muted">{t('account.arrival.nothing')}</Text>

        <div className={styles.actions}>
          <ButtonLink href="/sign-in/" variant="secondary">
            {t('account.signIn.title')}
          </ButtonLink>
        </div>
      </>
    );
  }

  return <Text tone="muted">{t('account.checking')}</Text>;
}

ArrivalView.displayName = 'ArrivalView';

export default ArrivalView;
