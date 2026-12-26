'use client';

import { useCallback, useMemo } from 'react';

import { useStoredText } from '@/libraries/hooks/browser/use-stored-text';
import { readStoredText, writeStoredText } from '@/libraries/utilities/browser/stored-text';
import {
  createPlayerId,
  type Friend,
  FRIENDS_KEY,
  parseFriends,
  PLAYER_ID_KEY,
  withFriend,
} from '@/libraries/utilities/progress/scorecard';

/** The number of this browser, made when it is first needed. It says nothing about the person. */
export function readPlayerId(): string {
  const kept = readStoredText(PLAYER_ID_KEY);
  if (kept) return kept;
  const created = createPlayerId();
  writeStoredText(PLAYER_ID_KEY, created);

  return created;
}

/** The friends whose scorecards were added on this device. */
export function useFriends() {
  const text = useStoredText(FRIENDS_KEY);
  const friends = useMemo(() => parseFriends(text), [text]);

  const addFriend = useCallback((friend: Friend) => {
    const next = withFriend(parseFriends(readStoredText(FRIENDS_KEY)), friend);
    writeStoredText(FRIENDS_KEY, JSON.stringify(next));
  }, []);

  const removeFriend = useCallback((id: string) => {
    const next = parseFriends(readStoredText(FRIENDS_KEY)).filter((friend) => friend.id !== id);
    writeStoredText(FRIENDS_KEY, JSON.stringify(next));
  }, []);

  return { addFriend, friends, removeFriend };
}
