// @vitest-environment jsdom

import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';

import CategoryFilter, { type CategoryFilterProps } from './category-filter';
import { CATEGORY_FILTER_STUB } from './category-filter.stubs';

const setup = (props: Partial<CategoryFilterProps> = {}) =>
  render(
    <I18nProvider>
      <CategoryFilter {...CATEGORY_FILTER_STUB} {...props} />
    </I18nProvider>
  );

describe('CategoryFilter', () => {
  it('has no accessibility violations', async () => {
    const { container } = setup();

    expect(await axe(container)).toHaveNoViolations();
  });

  it('shows and changes the chosen category', () => {
    const onChange = vi.fn();
    setup({ onChange, value: 'word' });
    expect(screen.getByRole('button', { name: 'Words' })).toHaveAttribute('aria-pressed', 'true');

    fireEvent.click(screen.getByRole('button', { name: 'World' }));

    expect(onChange).toHaveBeenCalledExactlyOnceWith('world');
  });
});
