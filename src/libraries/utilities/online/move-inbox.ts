/** One move that another seat made. */
export interface InboxMove {
  payload: unknown;
  seatId: string;
}

/**
 * Keeps the moves of one online match from the moment it starts, so that a move that arrives a
 * moment before the game has started listening is not lost. The game takes them in order, once.
 */
export interface MoveInbox {
  /** Adds a move, and hands it straight to the listener if there is one. */
  push: (move: InboxMove) => void;
  /** Delivers every move the listener has not seen yet, then each new one. One listener at a time. */
  subscribe: (listener: MoveListener) => () => void;
}

type MoveListener = (payload: unknown, seatId: string) => void;

export function createMoveInbox(): MoveInbox {
  const moves: InboxMove[] = [];
  let deliveredCount = 0;
  let listener: MoveListener | undefined;

  const deliverPending = () => {
    while (listener && deliveredCount < moves.length) {
      const move = moves[deliveredCount];
      deliveredCount += 1;
      if (move) listener(move.payload, move.seatId);
    }
  };

  return {
    push: (move) => {
      moves.push(move);
      deliverPending();
    },
    subscribe: (nextListener) => {
      listener = nextListener;
      deliverPending();

      return () => {
        if (listener === nextListener) listener = undefined;
      };
    },
  };
}
