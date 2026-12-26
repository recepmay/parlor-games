// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type { Roster } from '@/types/players';

import { I18nProvider } from '@/libraries/contexts/i18n-context';

import OnlineRelay, { type OnlineRelayProps } from './online-relay';

/** Stands in for the real game: it is over as soon as somebody presses the button. */
vi.mock('@/components/utilities/game-loader/game-loader', () => ({
  default: ({ onFinish, seed }: { onFinish: (result: object) => void; seed: number }) => (
    <button onClick={() => onFinish({ outcome: 'win', score: 7 })} type="button">
      {`run ${seed}`}
    </button>
  ),
}));

const ROSTER: Roster = [
  { id: 'seat-1', kind: 'human', name: 'Ada', tone: 'you' },
  { id: 'seat-2', kind: 'human', name: 'Ben', tone: 'cpu' },
];

const PROPS: OnlineRelayProps = {
  connectedSeatIds: new Set(['seat-1', 'seat-2']),
  difficulty: 'easy',
  localSeatId: 'seat-1',
  onFinish: vi.fn(),
  ranking: 'highest',
  reportScore: vi.fn(),
  roster: ROSTER,
  scores: {},
  seed: 42,
  slug: 'gap-glider',
};

const show = (changes: Partial<OnlineRelayProps> = {}) => (
  <I18nProvider>
    <OnlineRelay {...PROPS} {...changes} />
  </I18nProvider>
);

describe('a score game online', () => {
  it('lets everybody play the same run and tells the others the score', () => {
    const reportScore = vi.fn();
    render(show({ reportScore }));
    screen.getByRole('button', { name: 'run 42' }).click();
    expect(reportScore).toHaveBeenCalledWith(7);
  });

  it('waits for who is still playing, and ranks once everybody is done', () => {
    const onFinish = vi.fn();
    const { rerender } = render(show({ onFinish, scores: { 'seat-1': 7 } }));
    expect(screen.getByText('Your score: 7')).toBeInTheDocument();
    expect(screen.getByText('Waiting for Ben to finish.')).toBeInTheDocument();
    expect(onFinish).not.toHaveBeenCalled();

    rerender(show({ onFinish, scores: { 'seat-1': 7, 'seat-2': 9 } }));
    expect(screen.getByText('Everyone has finished.')).toBeInTheDocument();
    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(onFinish).toHaveBeenCalledWith(expect.objectContaining({ outcome: 'lose' }));
  });

  it('does not wait for somebody who left', () => {
    const onFinish = vi.fn();
    render(show({ connectedSeatIds: new Set(['seat-1']), onFinish, scores: { 'seat-1': 7 } }));
    expect(onFinish).toHaveBeenCalledTimes(1);
  });

  it('shows nothing to somebody without a seat', () => {
    const { container } = render(show({ localSeatId: 'seat-9' }));
    expect(container).toBeEmptyDOMElement();
  });
});
