import type { PlayMode } from '@/types/game';
import type { PlayerSeat, Roster, SeatTone } from '@/types/players';

/** The most people at one device. */
export const MAX_PARTY_PLAYERS = 6;
export const MIN_PARTY_PLAYERS = 3;

/** In seating order, so player 1 is blue, player 2 pink, and the others follow. */
export const SEAT_TONES: readonly SeatTone[] = ['you', 'cpu', 'mint', 'sun', 'flame', 'grape'];

export interface RosterOptions {
  /** How many people play, for `party`. Two for `local`. Ignored for `solo` and `cpu`. */
  humanCount?: number;
  mode: PlayMode;
  /** What a seat is called when nobody typed a name. */
  nameFor: (position: number) => string;
  /** Names typed by the players, in seating order. Blank ones fall back to `nameFor`. */
  names?: readonly string[];
}

const CPU_TONE: SeatTone = 'cpu';

export function clampPartySize(count: number, maximum = MAX_PARTY_PLAYERS): number {
  return Math.min(
    Math.max(Math.round(count), MIN_PARTY_PLAYERS),
    Math.max(maximum, MIN_PARTY_PLAYERS)
  );
}

/** The seats for a mode: one person, a person and the CPU, two people, or a whole party. */
export function createRoster({ humanCount, mode, nameFor, names = [] }: RosterOptions): Roster {
  const humans =
    mode === 'local' ? 2 : mode === 'party' ? clampPartySize(humanCount ?? MIN_PARTY_PLAYERS) : 1;

  const people: PlayerSeat[] = Array.from({ length: humans }, (_, position) => ({
    id: `seat-${position + 1}`,
    kind: 'human',
    name: names[position]?.trim() || nameFor(position),
    tone: SEAT_TONES[position] ?? 'you',
  }));

  if (mode !== 'cpu') return people;

  return [...people, { id: 'seat-cpu', kind: 'cpu', name: nameFor(-1), tone: CPU_TONE }];
}

/** The seat after this one, wrapping round the table. */
export function nextSeat(roster: Roster, seatId: string): PlayerSeat {
  const index = roster.findIndex((seat) => seat.id === seatId);

  return roster[(index + 1) % roster.length] as PlayerSeat;
}
