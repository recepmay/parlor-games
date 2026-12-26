'use client';

import { useEffect, useState } from 'react';

import Button from '@/components/molecules/button/button';
import QrCode from '@/components/molecules/qr-code/qr-code';

import styles from './invite-card.module.scss';

export interface InviteCardProps {
  code: string;
  /** Names the code, for example "Room code". */
  codeLabel: string;
  copiedLabel: string;
  copyLabel: string;
  link: string;
  /** Names the link field, for example "Invite link". */
  linkLabel: string;
  /** Labels for the QR code toggle and the code itself. */
  qr: { hideLabel: string; imageLabel: string; showLabel: string };
  /** Labels for the share sheet. The button only appears on devices that have one. */
  share: { label: string; text: string; title: string };
}

const COPIED_MILLISECONDS = 2500;

/** The room code to read out, with one button that copies the link to send. */
function InviteCard({
  code,
  codeLabel,
  copiedLabel,
  copyLabel,
  link,
  linkLabel,
  qr,
  share,
}: InviteCardProps) {
  const [isCopied, setIsCopied] = useState(false);
  const [isCopyBlocked, setIsCopyBlocked] = useState(false);
  const [isQrShown, setIsQrShown] = useState(false);
  const canShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  // The button offers to copy again after a moment.
  useEffect(() => {
    if (!isCopied) return;
    const timer = setTimeout(() => setIsCopied(false), COPIED_MILLISECONDS);

    return () => clearTimeout(timer);
  }, [isCopied]);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setIsCopied(true);
    } catch {
      setIsCopyBlocked(true);
    }
  };

  const shareLink = async () => {
    try {
      await navigator.share({ text: share.text, title: share.title, url: link });
    } catch {
      // Closing the share sheet is not an error, and the link can still be copied.
    }
  };

  return (
    <div className={styles.root}>
      <p className={styles.codeLabel}>{codeLabel}</p>

      <p aria-label={`${codeLabel}: ${[...code].join(' ')}`} className={styles.code}>
        {code}
      </p>

      <div className={styles.actions}>
        <Button icon={isCopied ? 'check' : 'copy'} onClick={copyLink} variant="primary">
          <span aria-live="polite">{isCopied ? copiedLabel : copyLabel}</span>
        </Button>

        {canShare && (
          <Button icon="send" onClick={shareLink} variant="secondary">
            {share.label}
          </Button>
        )}

        <Button
          aria-expanded={isQrShown}
          onClick={() => setIsQrShown((previous) => !previous)}
          variant="ghost"
        >
          {isQrShown ? qr.hideLabel : qr.showLabel}
        </Button>
      </div>

      {isQrShown && <QrCode label={qr.imageLabel} value={link} />}

      {/* The link itself is only needed when the browser would not copy it. */}
      {isCopyBlocked && (
        <label className={styles.linkField}>
          {linkLabel}

          <input
            className={styles.link}
            onFocus={(event) => event.currentTarget.select()}
            readOnly
            value={link}
          />
        </label>
      )}
    </div>
  );
}

InviteCard.displayName = 'InviteCard';

export default InviteCard;
