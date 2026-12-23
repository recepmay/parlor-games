'use client';

import ChatPanel, { type ChatLine } from '@/components/molecules/chat-panel/chat-panel';
import { useT } from '@/libraries/contexts/i18n-context';

export interface RoomChatProps {
  lines: readonly ChatLine[];
  onSend: (text: string) => boolean;
}

/** The chat of a match with its words filled in. */
function RoomChat({ lines, onSend }: RoomChatProps) {
  const { t } = useT();
  return (
    <ChatPanel
      closeLabel={t('room.chatClose')}
      emptyLabel={t('room.chatEmpty')}
      inputLabel={t('room.chatInput')}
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
