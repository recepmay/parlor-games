import type { RoomSeat } from '@/types/room';

import Avatar from '@/components/atoms/avatar/avatar';
import { findPicture } from '@/libraries/utilities/progress/profile';

import styles from './seat-list.module.scss';

export interface SeatListProps {
  /** Marks a seat whose connection dropped and that may still come back. Already translated. */
  awayLabel: string;
  /** What to show for the seats that are not taken yet, so people can see how many are still needed. */
  emptySeats?: { count: number; label: string };
  /** What to call the host's seat, the seat of this device, and a seat that left. Already translated. */
  hostLabel: string;
  hostSeatId: string;
  /** Names the list, for example "Players in the room". */
  label: string;
  leftLabel: string;
  localSeatId: string;
  seats: readonly RoomSeat[];
  /** Marks somebody who is not in the match. Left out in a lobby, where there is no match. */
  watchingLabel?: string;
  youLabel: string;
}

/** Who sits in a room, each in their own colour, marked for the host, for you, and for anyone who left. */
function SeatList({
  awayLabel,
  emptySeats,
  hostLabel,
  hostSeatId,
  label,
  leftLabel,
  localSeatId,
  seats,
  watchingLabel,
  youLabel,
}: SeatListProps) {
  return (
    <ul aria-label={label} className={styles.list}>
      {seats.map((seat) => (
        <li
          className={styles.seat}
          data-connected={seat.isConnected && !seat.isAway}
          data-tone={seat.tone}
          key={seat.id}
        >
          <Avatar className={styles.avatar} name={seat.name} picture={findPicture(seat.picture)} />

          <span className={styles.name}>{seat.name}</span>

          <span className={styles.tags}>
            {seat.id === hostSeatId && <span>{hostLabel}</span>}

            {seat.id === localSeatId && <span>{youLabel}</span>}

            {seat.isWatching && watchingLabel && <span>{watchingLabel}</span>}

            {seat.isAway && <span>{awayLabel}</span>}

            {!seat.isConnected && <span>{leftLabel}</span>}
          </span>
        </li>
      ))}

      {Array.from({ length: emptySeats?.count ?? 0 }, (_, position) => (
        <li className={styles.empty} key={`empty-${position}`}>
          <span aria-hidden="true" className={styles.emptyAvatar} />

          <span>{emptySeats?.label}</span>
        </li>
      ))}
    </ul>
  );
}

SeatList.displayName = 'SeatList';

export default SeatList;
