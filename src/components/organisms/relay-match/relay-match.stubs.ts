import type { RelayMatchProps } from './relay-match';

export const RELAY_MATCH_STUB: RelayMatchProps = {
  difficulty: 'easy',
  onFinish: () => undefined,
  ranking: 'highest',
  roster: [
    { id: 'seat-1', kind: 'human', name: 'Ada', tone: 'you' },
    { id: 'seat-2', kind: 'human', name: 'Bo', tone: 'cpu' },
  ],
  slug: 'flappy-bird',
};
