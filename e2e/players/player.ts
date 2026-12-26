import type { Table } from '../support/table';

/** Somebody who knows how to play one game. */
export interface Player {
  /** How much time passes after a turn, in milliseconds. */
  pace?: number;
  /** After this many turns the game should be over. */
  patience?: number;
  /** Set when this player knows the answers, so that the game has to be won. */
  plays?: 'to win';
  /** Set when this player has something to choose before the game starts, and presses Start later. */
  startsAlone?: true;
  takeTurn: (table: Table, turn: number) => Promise<unknown>;
}

export const DEFAULT_PACE = 450;
export const DEFAULT_PATIENCE = 220;

/** Buttons that lead on, by the start of their name. They go before everything else. */
export const ONWARDS =
  /^(start|begin|play$|next|continue|see|i am|i'm|enter the|go on|light the|yes)/i;

/** What a player remembers during a game. Every table has its own memory. */
export function memoryOf<Memory>(create: () => Memory): (table: Table) => Memory {
  const memories = new WeakMap<Table, Memory>();

  return (table) => {
    const known = memories.get(table);
    if (known !== undefined) return known;
    const fresh = create();
    memories.set(table, fresh);

    return fresh;
  };
}
