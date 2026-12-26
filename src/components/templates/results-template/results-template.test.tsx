// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react';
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
  localStorage.setItem(`bentolino:record:${slug}`, JSON.stringify(record));

beforeEach(() => localStorage.clear());

describe('ResultsTemplate', () => {
  it('shows the way to the games before anything was played', async () => {
    const { container } = renderResults();

    expect(screen.getByRole('link', { name: 'Choose a game' })).toBeInTheDocument();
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
    ).toEqual(['3', '2', '1', '0', '0']);
    expect(await axe(container)).toHaveNoViolations();
  });
});
