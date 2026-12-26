'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

import type { AccountProblem } from '@/libraries/utilities/account/account-problem';

import Text from '@/components/atoms/text/text';
import Button from '@/components/molecules/button/button';
import FormField from '@/components/molecules/form-field/form-field';
import RequestNotice from '@/components/molecules/request-notice/request-notice';
import ServiceForm from '@/components/molecules/service-form/service-form';
import { SECONDS_BETWEEN_EMAILS } from '@/libraries/constants/account-service';
import { useT } from '@/libraries/contexts/i18n-context';
import { useAccountRequest } from '@/libraries/hooks/account/use-account-request';
import { useCountdown } from '@/libraries/hooks/game/use-countdown';
import {
  confirmCode,
  sendConfirmation,
  sendPasswordLink,
  sendSignInLink,
} from '@/libraries/utilities/account/account-actions';
import { isEmailCode } from '@/libraries/utilities/account/account-form';
import { focusFirstProblem } from '@/libraries/utilities/account/focus-problem';
import { focusOnMount } from '@/libraries/utilities/browser/focus';

import styles from '../account-template.module.scss';

export interface MailNoticeProps extends SentMail {
  onBack: () => void;
}

export interface SentMail {
  email: string;
  kind: MailKind;
}

type MailKind = 'password' | 'signIn' | 'signUp';

const SEND_AGAIN: Readonly<Record<MailKind, (email: string) => Promise<AccountProblem | null>>> = {
  password: sendPasswordLink,
  signIn: sendSignInLink,
  signUp: sendConfirmation,
};

/** After an email was sent: open its link or type its code, and what to do when it does not come. */
function MailNotice({ email, kind, onBack }: MailNoticeProps) {
  const { t } = useT();
  const router = useRouter();
  const confirming = useAccountRequest();
  const sending = useAccountRequest();
  const [code, setCode] = useState('');
  const [codeProblem, setCodeProblem] = useState<string>();
  const [sentCount, setSentCount] = useState(1);
  const [isWaiting, setIsWaiting] = useState(true);

  const { secondsLeft } = useCountdown({
    durationSeconds: SECONDS_BETWEEN_EMAILS,
    isRunning: isWaiting,
    onExpire: () => setIsWaiting(false),
    pausesWhenHidden: false,
    runKey: sentCount,
  });

  const confirm = async (form: HTMLFormElement) => {
    const found = isEmailCode(code) ? undefined : t('account.errors.code');
    setCodeProblem(found);
    if (focusFirstProblem(form, { code: found })) return;
    const link = kind === 'password' ? 'recovery' : 'email';
    const isDone = await confirming.send(() => confirmCode(email, code.trim(), link));
    // The page itself goes on as soon as somebody is signed in.
    if (isDone && kind === 'password') router.push('/new-password/');
  };

  const sendAgain = async () => {
    if (!(await sending.send(() => SEND_AGAIN[kind](email)))) return;
    setSentCount(sentCount + 1);
    setIsWaiting(true);
  };

  return (
    <div className={styles.view}>
      <div ref={focusOnMount} tabIndex={-1}>
        <Text size="lg">{t(`account.mail.${kind}`, { email })}</Text>
      </div>

      <ServiceForm onSubmit={confirm}>
        <FormField
          autoComplete="one-time-code"
          hint={t('account.mail.codeHint')}
          id="email-code"
          inputMode="numeric"
          label={t('account.mail.codeLabel')}
          name="code"
          onChange={(text) => {
            setCode(text);
            setCodeProblem(undefined);
          }}
          problem={codeProblem}
          value={code}
        />

        <Button fullWidth isBusy={confirming.isBusy} type="submit" variant="start">
          {t('account.mail.codeSubmit')}
        </Button>

        <RequestNotice problem={confirming.problem} />
      </ServiceForm>

      <Text tone="muted">{t('account.mail.hint')}</Text>

      <div className={styles.actions}>
        <Button
          disabled={isWaiting}
          icon="mail"
          isBusy={sending.isBusy}
          onClick={() => void sendAgain()}
          variant="secondary"
        >
          {t('account.mail.again')}
        </Button>

        <Button onClick={onBack} variant="ghost">
          {t('account.mail.back')}
        </Button>
      </div>

      {isWaiting && (
        <Text size="sm" tone="muted">
          {t('account.mail.wait', { count: secondsLeft })}
        </Text>
      )}

      <RequestNotice
        done={sentCount > 1 ? t('account.mail.sentAgain') : null}
        problem={sending.problem}
      />
    </div>
  );
}

MailNotice.displayName = 'MailNotice';

export default MailNotice;
