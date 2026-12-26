'use client';

import { type FormEvent, useEffect, useId, useRef, useState } from 'react';

import TextField from '@/components/atoms/text-field/text-field';
import Text from '@/components/atoms/text/text';
import Button from '@/components/molecules/button/button';
import InviteCard from '@/components/molecules/invite-card/invite-card';
import PageSection from '@/components/molecules/page-section/page-section';
import { useT } from '@/libraries/contexts/i18n-context';
import { showAccountAgain } from '@/libraries/utilities/account/account-state';
import { applyMotion } from '@/libraries/utilities/browser/motion';
import { chooseRoomNetwork } from '@/libraries/utilities/online/choose-room-network';
import {
  offerResults,
  receiveResults,
  type ResultsOffer,
} from '@/libraries/utilities/online/results-transfer';
import {
  buildInviteLink,
  forgetInviteCode,
  parseInvite,
  readInviteCode,
} from '@/libraries/utilities/online/room-link';
import { exportPlayData, importPlayData } from '@/libraries/utilities/progress/play-data';

import styles from '../settings-template.module.scss';

type Step =
  | { kind: 'busy' }
  | { kind: 'done'; notice: 'codeInvalid' | 'loadFailed' | 'moved' | 'moveFailed' | 'sent' }
  | { kind: 'offering'; offer: ResultsOffer }
  | { kind: 'received'; text: string }
  | { kind: 'start' };

/**
 * Takes everything to another device over a direct connection: one device shows a code, and the
 * other types it, or opens the link. Nothing is replaced before the person has said yes.
 */
function MoveSection() {
  const { t } = useT();
  const [step, setStep] = useState<Step>({ kind: 'start' });
  const [typedCode, setTypedCode] = useState(() => readInviteCode(window.location.search) ?? '');
  const noticeId = useId();
  const openOffer = useRef<null | ResultsOffer>(null);
  const isGone = useRef(false);

  const stopOffer = () => {
    openOffer.current?.stop();
    openOffer.current = null;
  };

  useEffect(() => {
    isGone.current = false;

    return () => {
      isGone.current = true;
      stopOffer();
    };
  }, []);

  const send = async () => {
    setStep({ kind: 'busy' });

    try {
      const offer = await offerResults({
        network: chooseRoomNetwork(window.location.search),
        onReceived: () => {
          openOffer.current = null;
          setStep({ kind: 'done', notice: 'sent' });
        },
        text: exportPlayData(),
      });

      openOffer.current = offer;
      if (isGone.current) stopOffer();
      else setStep({ kind: 'offering', offer });
    } catch {
      setStep({ kind: 'done', notice: 'moveFailed' });
    }
  };

  const receive = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const code = parseInvite(typedCode);

    if (!code) {
      setStep({ kind: 'done', notice: 'codeInvalid' });

      return;
    }

    setStep({ kind: 'busy' });

    try {
      const text = await receiveResults(code, chooseRoomNetwork(window.location.search));
      forgetInviteCode();
      setTypedCode('');
      setStep({ kind: 'received', text });
    } catch {
      setStep({ kind: 'done', notice: 'moveFailed' });
    }
  };

  const replace = (text: string) => {
    const outcome = importPlayData(text);
    applyMotion();
    showAccountAgain();
    setStep({ kind: 'done', notice: outcome.ok ? 'moved' : 'loadFailed' });
  };

  const notice =
    step.kind === 'busy'
      ? t('settings.moveBusy')
      : step.kind === 'received'
        ? t('settings.moveQuestion')
        : step.kind === 'done'
          ? t(`settings.${step.notice}`)
          : null;

  const isCodeInvalid = step.kind === 'done' && step.notice === 'codeInvalid';

  return (
    <PageSection text={t('settings.moveText')} title={t('settings.moveTitle')}>
      {step.kind === 'offering' && (
        <>
          <InviteCard
            code={step.offer.code}
            codeLabel={t('settings.moveCode')}
            copiedLabel={t('room.copied')}
            copyLabel={t('room.copy')}
            link={buildInviteLink(window.location, step.offer.code)}
            linkLabel={t('settings.moveLink')}
            qr={{
              hideLabel: t('room.qrHide'),
              imageLabel: t('settings.moveQr'),
              showLabel: t('room.qrShow'),
            }}
            share={{
              label: t('room.share'),
              text: t('settings.moveTitle'),
              title: t('room.shareTitle'),
            }}
          />

          <Text tone="muted">{t('settings.moveWaiting')}</Text>

          <div className={styles.actions}>
            <Button
              onClick={() => {
                stopOffer();
                setStep({ kind: 'start' });
              }}
              variant="secondary"
            >
              {t('room.cancel')}
            </Button>
          </div>
        </>
      )}

      {step.kind === 'received' && (
        <div className={styles.actions}>
          <Button icon="check" onClick={() => replace(step.text)} variant="accent">
            {t('settings.moveConfirm')}
          </Button>

          <Button onClick={() => setStep({ kind: 'start' })} variant="secondary">
            {t('settings.moveKeep')}
          </Button>
        </div>
      )}

      {(step.kind === 'start' || step.kind === 'busy' || step.kind === 'done') && (
        <div className={styles.actions}>
          <Button
            disabled={step.kind === 'busy'}
            icon="send"
            onClick={() => void send()}
            variant="secondary"
          >
            {t('settings.moveSend')}
          </Button>

          <form className={styles.codeRow} noValidate onSubmit={(event) => void receive(event)}>
            <TextField
              aria-describedby={noticeId}
              autoCapitalize="characters"
              autoComplete="off"
              hideLabel
              invalid={isCodeInvalid}
              label={t('settings.moveCodeField')}
              onChange={setTypedCode}
              placeholder={t('settings.moveCodePlaceholder')}
              spellCheck={false}
              value={typedCode}
            />

            <Button
              disabled={step.kind === 'busy' || typedCode.trim() === ''}
              type="submit"
              variant="secondary"
            >
              {t('settings.moveReceive')}
            </Button>
          </form>
        </div>
      )}

      <p className={styles.notice} id={noticeId} role="status">
        {notice}
      </p>
    </PageSection>
  );
}

MoveSection.displayName = 'MoveSection';

export default MoveSection;
