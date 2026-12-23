// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type { GameLoaderProps } from '@/components/utilities/game-loader/game-loader';

import { I18nProvider } from '@/libraries/contexts/i18n-context';

import RelayMatch, { type RelayMatchProps } from './relay-match';
import { RELAY_MATCH_STUB } from './relay-match.stubs';

const SCORES_BY_SEAT: Record<string, number> = { 'seat-1': 12, 'seat-2': 30 };

vi.mock('@/components/utilities/game-loader/game-loader', () => ({
  default: ({ onFinish, players }: GameLoaderProps) => (
    <button
      onClick={() => onFinish({ outcome: 'win', score: SCORES_BY_SEAT[players[0]?.id ?? ''] })}
      type="button"
    >
      {'Finish run'}
    </button>
  ),
}));

const renderMatch = (props: Partial<RelayMatchProps>) =>
  render(
    <I18nProvider>
      <RelayMatch {...RELAY_MATCH_STUB} {...props} />
    </I18nProvider>
  );

describe('RelayMatch', () => {
  it('hands the device to each player in turn and ranks them by score', () => {
    const onFinish = vi.fn();
    renderMatch({ onFinish });

    expect(screen.getByRole('heading', { name: /Ada/ })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Ada is ready/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Finish run' }));

    expect(onFinish).not.toHaveBeenCalled();
    expect(screen.getByRole('heading', { name: /Bo/ })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Bo is ready/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Finish run' }));

    expect(onFinish).toHaveBeenCalledTimes(1);
    const result = onFinish.mock.calls[0]?.[0];
    expect(result.headline).toBe('Bo wins!');
    expect(result.outcome).toBe('lose');
    expect(result.standings.map((entry: { name: string }) => entry.name)).toEqual(['Bo', 'Ada']);
  });

  it('ranks a lower score first when lower is better', () => {
    const onFinish = vi.fn();
    renderMatch({ onFinish, ranking: 'lowest' });

    fireEvent.click(screen.getByRole('button', { name: /Ada is ready/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Finish run' }));
    fireEvent.click(screen.getByRole('button', { name: /Bo is ready/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Finish run' }));

    expect(onFinish.mock.calls[0]?.[0].headline).toBe('Ada wins!');
  });
});
