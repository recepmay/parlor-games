import type { StandingsListProps } from './standings-list';

export const STANDINGS_LIST_STUB: StandingsListProps = {
  label: 'Final ranking',
  standings: [
    { display: '120', name: 'Ada', rank: 1, score: 120, seatId: 'seat-2', tone: 'cpu' },
    { display: '120', name: 'Cem', rank: 1, score: 120, seatId: 'seat-3', tone: 'mint' },
    { display: '80', name: 'Bo', rank: 3, score: 80, seatId: 'seat-1', tone: 'you' },
  ],
};
