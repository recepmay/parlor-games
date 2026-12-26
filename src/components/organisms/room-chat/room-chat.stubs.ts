import type { RoomChatProps } from './room-chat';

export const ROOM_CHAT_STUB: RoomChatProps = {
  lines: [{ authorName: 'Ada', authorTone: 'you', id: 1, isOwn: false, text: 'Good luck!' }],
  onSend: () => true,
};
