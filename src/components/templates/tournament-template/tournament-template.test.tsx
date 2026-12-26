// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';

import TournamentTemplate from './tournament-template';

const renderTournament = () =>
  render(
    <I18nProvider>
      <TournamentTemplate />
    </I18nProvider>
  );

beforeEach(() => localStorage.clear());

describe('TournamentTemplate', () => {
  it('draws a bracket, tells people with one name apart, and keeps it for the next visit', async () => {
    const { container, unmount } = renderTournament();
    fireEvent.change(screen.getByRole('textbox', { name: 'Name of player 1' }), {
      target: { value: 'Ada' },
    });
    fireEvent.change(screen.getByRole('textbox', { name: 'Name of player 2' }), {
      target: { value: 'Ada' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Start the tournament' }));

    expect(screen.getByText('Ada')).toBeInTheDocument();
    expect(screen.getByText('Ada 2')).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();

    unmount();
    renderTournament();
    expect(screen.getByRole('heading', { name: 'Final' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Stop this tournament' }));
    expect(screen.getByRole('button', { name: 'Start the tournament' })).toBeInTheDocument();
  });

  it('leads back from a match to the bracket', () => {
    renderTournament();
    fireEvent.click(screen.getByRole('button', { name: 'Start the tournament' }));
    fireEvent.click(screen.getByRole('button', { name: 'Play' }));
    expect(screen.queryByRole('heading', { name: 'Final' })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('link', { name: 'Tournament' }));
    expect(screen.getByRole('heading', { name: 'Final' })).toBeInTheDocument();
  });
});
