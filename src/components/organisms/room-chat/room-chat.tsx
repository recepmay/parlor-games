'use client';

import type { ChatLine } from '@/types/room';

import ChatPanel from '@/components/molecules/chat-panel/chat-panel';
import { CHAT_REACTIONS } from '@/libraries/constants/chat-reactions';
import { useT } from '@/libraries/contexts/i18n-context';

export interface RoomChatProps {
  /** True between people who do not know each other: they can only send reactions. */
  isReactionsOnly?: boolean;
  lines: readonly ChatLine[];
  onSend: (text: string) => boolean;
}

/** The chat of a match with its words filled in. */
function RoomChat({ isReactionsOnly = false, lines, onSend }: RoomChatProps) {
  const { t } = useT();

  return (
    <ChatPanel
      closeLabel={t('room.chatClose')}
      emptyLabel={t(isReactionsOnly ? 'room.chatEmptyReactions' : 'room.chatEmpty')}
      inputLabel={t('room.chatInput')}
      isReactionsOnly={isReactionsOnly}
      label={t('room.chatLabel')}
      lines={lines}
      onSend={onSend}
      rateLimitLabel={t('room.chatRateLimit')}
      reactions={CHAT_REACTIONS.map(({ nameKey, symbol }) => ({ label: t(nameKey), symbol }))}
      reactionsLabel={t('room.chatReactions')}
      sendLabel={t('room.chatSend')}
      unreadLabel={(count) => t('room.chatUnread', { count })}
    />
  );
}

RoomChat.displayName = 'RoomChat';

export default RoomChat;
