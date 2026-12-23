'use client';

import ChatPanel, { type ChatLine } from '@/components/molecules/chat-panel/chat-panel';
import { useT } from '@/libraries/contexts/i18n-context';

export interface RoomChatProps {
  /** Folded away at first, for the place where the game is the main thing on screen. */
  isOpenAtStart?: boolean;
  lines: readonly ChatLine[];
  onSend: (text: string) => boolean;
}

/** The chat of a room with its words filled in, so each screen that shows it has one line to write. */
function RoomChat({ isOpenAtStart = true, lines, onSend }: RoomChatProps) {
  const { t } = useT();
  return (
    <ChatPanel
      emptyLabel={t('room.chatEmpty')}
      inputLabel={t('room.chatInput')}
      isOpenAtStart={isOpenAtStart}
      label={t('room.chatLabel')}
      lines={lines}
      onSend={onSend}
      rateLimitLabel={t('room.chatRateLimit')}
      reactions={[
        { label: t('room.reactionThumbsUp'), symbol: '👍' },
        { label: t('room.reactionLaugh'), symbol: '😂' },
        { label: t('room.reactionWow'), symbol: '😮' },
        { label: t('room.reactionCelebrate'), symbol: '🎉' },
      ]}
      reactionsLabel={t('room.chatReactions')}
      sendLabel={t('room.chatSend')}
      unreadLabel={(count) => t('room.chatUnread', { count })}
    />
  );
}

RoomChat.displayName = 'RoomChat';

export default RoomChat;
