import type { ChatPanelProps } from './chat-panel';

export const CHAT_PANEL_STUB: ChatPanelProps = {
  closeLabel: 'Close chat',
  emptyLabel: 'No messages yet.',
  inputLabel: 'Message',
  label: 'Chat',
  lines: [
    { authorName: 'Ada', authorTone: 'you', id: 1, isOwn: true, text: 'Ready?' },
    { authorName: 'Boris', authorTone: 'cpu', id: 2, isOwn: false, text: 'Always.' },
  ],
  onSend: () => true,
  rateLimitLabel: 'Slow down a little.',
  reactions: [
    { label: 'Thumbs up', symbol: '👍' },
    { label: 'Laughing', symbol: '😂' },
  ],
  reactionsLabel: 'Quick reactions',
  sendLabel: 'Send message',
  unreadLabel: (count) => `${count} new`,
};
