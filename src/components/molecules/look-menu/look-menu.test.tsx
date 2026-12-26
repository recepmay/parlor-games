// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';
import { writeStoredText } from '@/libraries/utilities/browser/stored-text';
import { PALETTE_KEY, PALETTES, THEME_KEY } from '@/libraries/utilities/browser/theme';

import LookMenu from './look-menu';

const root = document.documentElement;

const setup = () =>
  render(
    <I18nProvider>
      <LookMenu />
    </I18nProvider>
  );

describe('LookMenu', () => {
  beforeEach(() => window.localStorage.clear());

  it('has no accessibility violations', async () => {
    const { container } = setup();

    expect(await axe(container)).toHaveNoViolations();
  });

  it('changes the colours and keeps the choice', () => {
    setup();
    expect(screen.getAllByRole('radio', { hidden: true })).toHaveLength(PALETTES.length + 3);
    fireEvent.click(screen.getByRole('radio', { hidden: true, name: 'Cocoa' }));

    expect(root).toHaveAttribute('data-palette', 'cocoa');
    expect(localStorage.getItem(PALETTE_KEY)).toBe('cocoa');
  });

  it('changes the brightness and leaves the colours alone', () => {
    localStorage.setItem(PALETTE_KEY, 'tide');
    setup();
    fireEvent.click(screen.getByRole('radio', { hidden: true, name: 'Light' }));

    expect(root).toHaveAttribute('data-theme', 'light');
    expect(root).toHaveAttribute('data-palette', 'tide');
  });

  it('follows a choice that was made somewhere else', () => {
    setup();
    act(() => writeStoredText(THEME_KEY, 'light'));
    act(() => writeStoredText(PALETTE_KEY, 'matcha'));

    expect(root).toHaveAttribute('data-theme', 'light');
    expect(root).toHaveAttribute('data-palette', 'matcha');
  });
});
