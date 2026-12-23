import type { InviteCardProps } from './invite-card';

export const INVITE_CARD_STUB: InviteCardProps = {
  code: 'K7MQ2X',
  codeLabel: 'Room code',
  copiedLabel: 'Copied',
  copyLabel: 'Copy link',
  link: 'https://example.github.io/parlor-games/games/flappy-bird/?room=K7MQ2X',
  linkLabel: 'Invite link',
  qr: {
    hideLabel: 'Hide QR code',
    imageLabel: 'QR code for the invite link',
    showLabel: 'Show QR code',
  },
  share: { label: 'Share', text: 'Join my room', title: 'Parlor' },
};
