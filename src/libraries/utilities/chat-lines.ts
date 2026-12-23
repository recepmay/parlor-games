import type { ChatLine } from '@/components/molecules/chat-panel/chat-panel';
import type { ChatEntry } from '@/libraries/hooks/use-room-session';
import type { RoomSeat } from '@/types/room';

/**
 * Gives each chat entry the name and colour of the seat that wrote it. A player who has left the
 * room is not in the seat list any more, so their old lines are credited to `unknownName`.
 */
export function buildChatLines(
  entries: readonly ChatEntry[],
  seats: readonly RoomSeat[],
  localSeatId: string,
  unknownName: string
): ChatLine[] {
  return entries.map((entry) => {
    const seat = seats.find((candidate) => candidate.id === entry.seatId);
    return {
      authorName: seat?.name ?? unknownName,
      authorTone: seat?.tone ?? 'cpu',
      id: entry.id,
      isOwn: entry.seatId === localSeatId,
      text: entry.text,
    };
  });
}
