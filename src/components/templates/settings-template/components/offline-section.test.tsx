// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type { SaveProgress } from '@/libraries/utilities/browser/offline';

import { I18nProvider } from '@/libraries/contexts/i18n-context';
import { saveAllGames } from '@/libraries/utilities/browser/offline';

import OfflineSection from './offline-section';

vi.mock('@/libraries/utilities/browser/offline', () => ({ saveAllGames: vi.fn() }));

/** Starts saving, and returns the way to tell how far it is. */
function startSaving(): (progress: SaveProgress) => void {
  render(
    <I18nProvider>
      <OfflineSection />
    </I18nProvider>
  );

  fireEvent.click(screen.getByRole('button', { name: 'Save all games' }));
  const tell = vi.mocked(saveAllGames).mock.lastCall?.[0];

  return (progress) => act(() => tell?.(progress));
}

describe('saving every game', () => {
  it('counts up and is done', () => {
    const tell = startSaving();
    expect(screen.getByRole('status')).toHaveTextContent('Saving, 0% done');
    tell({ savedCount: 1, status: 'saving', totalCount: 4 });
    expect(screen.getByRole('status')).toHaveTextContent('Saving, 25% done');
    expect(screen.getByRole('button')).toBeDisabled();
    tell({ savedCount: 4, status: 'done', totalCount: 4 });
    expect(screen.getByRole('status')).toHaveTextContent('All games are saved on this device.');
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('can be tried again after a failure', () => {
    const tell = startSaving();
    tell({ savedCount: 1, status: 'failed', totalCount: 4 });
    expect(screen.getByRole('status')).toHaveTextContent('Not everything could be saved.');
    expect(screen.getByRole('button', { name: 'Save all games' })).toBeEnabled();
  });
});
