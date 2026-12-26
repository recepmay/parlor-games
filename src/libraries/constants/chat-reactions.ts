/**
 * What can be said with one tap. Between people who do not know each other it is all that can be
 * said, because nobody watches over what is written there.
 */
export const CHAT_REACTIONS = [
  { nameKey: 'room.reactionThumbsUp', symbol: '👍' },
  { nameKey: 'room.reactionLaugh', symbol: '😂' },
  { nameKey: 'room.reactionWow', symbol: '😮' },
  { nameKey: 'room.reactionCelebrate', symbol: '🎉' },
] as const;

export const isChatReaction = (text: string): boolean =>
  CHAT_REACTIONS.some((reaction) => reaction.symbol === text);
