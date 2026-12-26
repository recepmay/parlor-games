import type { MatchMessage } from '@/types/room';

export type Listeners<Value> = Set<(value: Value) => void>;

export const notify = <Value>(listeners: Listeners<Value>, value: Value) => {
  for (const listener of listeners) listener(value);
};

export const subscribeTo =
  <Value>(listeners: Listeners<Value>) =>
  (listener: (value: Value) => void) => {
    listeners.add(listener);

    return () => {
      listeners.delete(listener);
    };
  };

/** Collects messages until somebody listens, so that none is lost while a screen is being opened. */
export function createMessageBuffer(pending: MatchMessage[] = []) {
  const listeners: Listeners<MatchMessage> = new Set();

  return {
    push: (message: MatchMessage) => {
      if (listeners.size === 0) pending.push(message);
      else notify(listeners, message);
    },
    subscribe: (listener: (message: MatchMessage) => void) => {
      const stop = subscribeTo(listeners)(listener);
      for (const message of pending.splice(0)) listener(message);

      return stop;
    },
  };
}
