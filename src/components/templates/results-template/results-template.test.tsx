// @vitest-environment jsdom
import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';

import ResultsTemplate from './results-template';

const renderResults = () =>
  render(
    <I18nProvider>
      <ResultsTemplate />
    </I18nProvider>
  );

const addRecord = (slug: string, record: object) =>
  localStorage.setItem(`parlor:record:${slug}`, JSON.stringify(record));

beforeEach(() => localStorage.clear());

describe('ResultsTemplate', () => {
  it('shows the way to the games before anything was played', async () => {
    const { container } = renderResults();

    expect(screen.getByRole('link', { name: 'Choose a game' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Delete my results' })).not.toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });

  it('lists what was played, without accessibility violations', async () => {
    addRecord('nim', { draw: 0, lose: 1, win: 2 });
    const { container } = renderResults();
    const row = screen.getByRole('row', { name: /Nim/ });

    expect(
      within(row)
        .getAllByRole('cell')
        .map((cell) => cell.textContent)
    ).toEqual(['3', '2', '1', '0']);
    expect(await axe(container)).toHaveNoViolations();
  });

  it('asks before it deletes everything', () => {
    addRecord('nim', { draw: 0, lose: 1, win: 2 });
    renderResults();

    fireEvent.click(screen.getByRole('button', { name: 'Delete my results' }));
    expect(screen.getByRole('row', { name: /Nim/ })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Yes, delete everything' }));

    expect(screen.queryByRole('row', { name: /Nim/ })).not.toBeInTheDocument();
    expect(screen.getByText('Everything is deleted.')).toBeInTheDocument();
    expect(localStorage.getItem('parlor:record:nim')).toBeNull();
  });

  it('loads a copy, and says so when a file is something else', async () => {
    renderResults();
    const field = document.querySelector('input[type=file]') as HTMLInputElement;
    const choose = (text: string) =>
      fireEvent.change(field, { target: { files: [new File([text], 'copy.json')] } });

    choose('not a copy');
    expect(
      await screen.findByText('This file is not a copy of Parlor results.')
    ).toBeInTheDocument();

    choose(
      JSON.stringify({
        app: 'parlor',
        entries: { 'parlor:record:nim': '{"win":4,"lose":0,"draw":0}' },
        version: 1,
      })
    );
    expect(await screen.findByRole('row', { name: /Nim/ })).toBeInTheDocument();
  });
});
