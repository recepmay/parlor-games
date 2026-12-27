// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';

import FinderPanel from './components/finder-panel';
import GameFinder from './game-finder';
import { FINDER_RECENT_STUB } from './game-finder.stubs';

const push = vi.fn();
const router = { push };
vi.mock('next/navigation', () => ({ useRouter: () => router }));

const onLeave = vi.fn();
const names = () => screen.queryAllByRole('listitem').map((item) => item.textContent);

const type = (value: string) =>
  fireEvent.change(screen.getByRole('searchbox'), { target: { value } });

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.setItem('bentolino:recent-games', JSON.stringify(FINDER_RECENT_STUB));
});

describe('GameFinder', () => {
  it('starts with the last games, without accessibility violations', async () => {
    const { container } = render(<FinderPanel onLeave={onLeave} />, { wrapper: I18nProvider });
    expect(names()).toEqual(['NimBrain', 'KingsBrain']);
    expect(await axe(container)).toHaveNoViolations();
  });

  it('opens the first game that fits with Enter', () => {
    render(<FinderPanel onLeave={onLeave} />, { wrapper: I18nProvider });
    const form = screen.getByRole('search');
    fireEvent.submit(form);
    expect(push).not.toHaveBeenCalled();
    type('zzz');
    expect(screen.getByRole('status')).toHaveTextContent('No game fits. Try another word.');
    fireEvent.submit(form);
    expect(push).not.toHaveBeenCalled();
    type('sodoku');
    expect(screen.getByRole('status')).toHaveTextContent('Did you mean one of these?');
    expect(names()[0]).toBe('SudokuBrain');
    type('sudo');
    expect(names()).toEqual(['SudokuBrain']);
    fireEvent.submit(form);
    expect(push).toHaveBeenCalledWith('/games/sudoku/');
    expect(onLeave).toHaveBeenCalledOnce();
  });

  it('keeps its keys from the game behind it', () => {
    const onKey = vi.fn();
    window.addEventListener('keydown', onKey);
    render(<FinderPanel onLeave={onLeave} />, { wrapper: I18nProvider });
    fireEvent.keyDown(screen.getByRole('searchbox'), { key: 'ArrowUp' });
    expect(onKey).not.toHaveBeenCalled();
    window.removeEventListener('keydown', onKey);
  });

  it('opens with Ctrl and K on every page', async () => {
    const { container } = render(<GameFinder hasShortcut />, { wrapper: I18nProvider });
    const panel = container.querySelector('[popover]') as HTMLElement;
    panel.togglePopover = vi.fn(() => true);
    fireEvent.keyDown(window, { key: 'k' });
    expect(panel.togglePopover).not.toHaveBeenCalled();
    expect(fireEvent.keyDown(window, { ctrlKey: true, key: 'k' })).toBe(false);
    expect(panel.togglePopover).toHaveBeenCalledOnce();
    fireEvent(panel, Object.assign(new Event('toggle'), { newState: 'open' }));
    await waitFor(() =>
      expect(screen.getByRole('searchbox', { hidden: true })).toBeInTheDocument()
    );
  });
});
