// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';

import TurnsTemplate from './turns-template';

const openPage = (address: string) => {
  window.history.replaceState(null, '', address);

  return render(
    <I18nProvider>
      <TurnsTemplate />
    </I18nProvider>
  );
};

beforeEach(() => localStorage.clear());

describe('TurnsTemplate', () => {
  it('starts a match, and lists it on the way back', async () => {
    const { container } = openPage('/turns/');
    expect(await axe(container)).toHaveNoViolations();
    fireEvent.click(screen.getByRole('button', { name: 'Mancala' }));
    expect(window.location.search).toContain('game=mancala');
    expect(screen.getByRole('button', { name: 'Send the link' })).toBeDisabled();

    fireEvent.click(screen.getByRole('link', { name: 'Play by link' }));
    expect(window.location.search).toBe('');
    expect(screen.getByRole('heading', { name: 'Your matches' })).toBeInTheDocument();
  });

  it('follows the back button of the browser', () => {
    openPage('/turns/');
    fireEvent.click(screen.getByRole('button', { name: 'Nim' }));
    window.history.replaceState(null, '', '/turns/');
    act(() => void window.dispatchEvent(new PopStateEvent('popstate')));
    expect(screen.getByRole('heading', { name: 'Start a new match' })).toBeInTheDocument();
  });

  it('asks a friend for their name first, and explains a broken link', () => {
    const { unmount } = openPage('/turns/?game=nim&id=abc12345&moves=1.1.0&seat=2&name1=Ada');
    expect(screen.getByRole('heading', { name: 'Ada wants to play Nim' })).toBeInTheDocument();
    unmount();
    openPage('/turns/?game=nim&id=abc12345&moves=1.1');
    expect(screen.getByRole('heading', { name: 'This link is incomplete' })).toBeInTheDocument();
  });
});
