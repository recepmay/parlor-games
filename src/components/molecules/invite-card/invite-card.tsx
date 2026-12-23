'use client';

import { useId, useState } from 'react';

import Icon from '@/components/atoms/icon/icon';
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

/** The room code to read out and the link to send, with one button that copies the link. */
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
  const linkId = useId();
  const [isCopied, setIsCopied] = useState(false);
  const [isQrShown, setIsQrShown] = useState(false);
  const canShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setIsCopied(true);
    } catch {
      // Without clipboard access the link stays selectable in the field below.
      setIsCopied(false);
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
      <label className={styles.linkLabel} htmlFor={linkId}>
        {linkLabel}
      </label>
      <div className={styles.linkRow}>
        <input
          className={styles.link}
          id={linkId}
          onFocus={(event) => event.currentTarget.select()}
          readOnly
          value={link}
        />
        <button className={styles.copy} onClick={copyLink} type="button">
          <Icon name={isCopied ? 'check' : 'copy'} size={18} />
          <span aria-live="polite">{isCopied ? copiedLabel : copyLabel}</span>
        </button>
        {canShare && (
          <button className={styles.copy} onClick={shareLink} type="button">
            <Icon name="send" size={18} />
            <span>{share.label}</span>
          </button>
        )}
      </div>
      <button
        aria-expanded={isQrShown}
        className={styles.qrToggle}
        onClick={() => setIsQrShown((previous) => !previous)}
        type="button"
      >
        {isQrShown ? qr.hideLabel : qr.showLabel}
      </button>
      {isQrShown && <QrCode label={qr.imageLabel} value={link} />}
    </div>
  );
}

InviteCard.displayName = 'InviteCard';

export default InviteCard;
