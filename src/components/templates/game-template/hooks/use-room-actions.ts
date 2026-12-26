'use client';

import type { ResultPanelProps } from '@/components/molecules/result-panel/result-panel';
import type { RoomController } from '@/libraries/hooks/online/use-room-session';

import { useT } from '@/libraries/contexts/i18n-context';
import { isPresent } from '@/libraries/utilities/online/room-seats';

/**
 * What a finished match in a room leads to. Only the host starts the next one, with enough people
 * here. For everybody else the way out of a finished match is out of the room; the host takes the
 * room back to its lobby.
 */
export function useRoomActions(
  room: RoomController | undefined
): Pick<ResultPanelProps, 'backAction' | 'waitingLabel'> {
  const { t } = useT();

  if (room?.state.phase !== 'ready') return {};

  const { isHost, room: details } = room.state;

  if (!isHost) {
    return {
      backAction: { label: t('room.leave'), onClick: room.leave },
      waitingLabel: t('room.waitingForRematch'),
    };
  }

  const joined = details.seats.filter(isPresent).length;
  const needed = details.minSeats;

  return {
    backAction: { label: t('room.backToLobby'), onClick: room.returnToLobby },
    waitingLabel: joined < needed ? t('room.waitingForPlayers', { joined, needed }) : undefined,
  };
}
