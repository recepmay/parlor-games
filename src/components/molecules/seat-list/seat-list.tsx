import type { RoomSeat } from '@/types/room';

import styles from './seat-list.module.scss';

export interface SeatListProps {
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
  youLabel: string;
}

/** Who sits in a room, each in their own colour, marked for the host, for you, and for anyone who left. */
function SeatList({
  emptySeats,
  hostLabel,
  hostSeatId,
  label,
  leftLabel,
  localSeatId,
  seats,
  youLabel,
}: SeatListProps) {
  return (
    <ul aria-label={label} className={styles.list}>
      {seats.map((seat) => (
        <li
          className={styles.seat}
          data-connected={seat.isConnected}
          data-tone={seat.tone}
          key={seat.id}
        >
          <span aria-hidden="true" className={styles.dot} />
          <span className={styles.name}>{seat.name}</span>
          <span className={styles.tags}>
            {seat.id === hostSeatId && <span className={styles.tag}>{hostLabel}</span>}
            {seat.id === localSeatId && <span className={styles.tag}>{youLabel}</span>}
            {!seat.isConnected && <span className={styles.tag}>{leftLabel}</span>}
          </span>
        </li>
      ))}
      {Array.from({ length: emptySeats?.count ?? 0 }, (_, position) => (
        <li className={styles.empty} key={`empty-${position}`}>
          {emptySeats?.label}
        </li>
      ))}
    </ul>
  );
}

SeatList.displayName = 'SeatList';

export default SeatList;
