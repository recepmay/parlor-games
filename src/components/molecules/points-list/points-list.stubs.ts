import type { PointsListProps } from './points-list';

export const POINTS_LIST_STUB: PointsListProps = {
  entries: [
    { color: 'var(--cat-word)', id: 'word', name: 'Words', points: 120 },
    { color: 'var(--cat-brain)', href: '/games/nim/', id: 'nim', name: 'Nim', points: 60 },
  ],
};
