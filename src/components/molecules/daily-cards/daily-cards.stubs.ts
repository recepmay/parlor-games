import type { DailyCardsProps } from './daily-cards';

export const DAILY_CARDS_STUB: DailyCardsProps = {
  cards: [
    {
      category: 'word',
      href: '/daily/word/',
      icon: 'five-letters',
      isCurrent: false,
      isDone: true,
      kind: 'Word',
      status: '4/6',
      title: 'Five Letters',
    },
    {
      category: 'brain',
      href: '/daily/puzzle/',
      icon: 'kings',
      isCurrent: true,
      isDone: false,
      kind: 'Puzzle',
      status: 'Play',
      title: 'Kings',
    },
  ],
  label: 'Today',
};
