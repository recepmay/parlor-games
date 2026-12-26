/**
 * Who is at the table. A game never asks "is this the second player?", it asks the roster.
 * That is what lets the same game run with two people on one device today and with one local
 * and one remote player in an online room later.
 */

export interface PlayerSeat {
  /** Stable for the whole match, so it can address a seat in a message or a save. */
  id: string;
  kind: SeatKind;
  /** What the player is called on screen. Already translated or typed by the player. */
  name: string;
  tone: SeatTone;
}

export type Roster = readonly PlayerSeat[];

/** Whether a higher or a lower score is better: points against time or moves. */
export type ScoreRanking = 'highest' | 'lowest';

/** `cpu` is played by the game itself. `human` is a person, on this device or, later, on another. */
export type SeatKind = 'cpu' | 'human';

/** Which colour a seat is drawn in. The first two are the familiar "you" and "CPU" colours. */
export type SeatTone = 'cpu' | 'flame' | 'grape' | 'mint' | 'sun' | 'you';

/** One line of a final ranking. Equal scores share a rank. */
export interface Standing {
  /** Already formatted for display. */
  display: string;
  name: string;
  /** 1 is the winner. */
  rank: number;
  score: number;
  seatId: string;
  tone: SeatTone;
}
