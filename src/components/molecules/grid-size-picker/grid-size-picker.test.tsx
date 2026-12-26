// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';

import GridSizePicker from './grid-size-picker';
import { GRID_SIZE_PICKER_STUB } from './grid-size-picker.stubs';

describe('GridSizePicker', () => {
  it('has no accessibility violations', async () => {
    const { container } = render(
      <I18nProvider>
        <GridSizePicker {...GRID_SIZE_PICKER_STUB} />
      </I18nProvider>
    );

    expect(await axe(container)).toHaveNoViolations();
  });

  it('shows the current size and reports another one as a number', () => {
    const onChange = vi.fn();
    render(
      <I18nProvider>
        <GridSizePicker {...GRID_SIZE_PICKER_STUB} onChange={onChange} />
      </I18nProvider>
    );
    expect(screen.getByRole('radio', { name: '6 × 6' })).toBeChecked();

    fireEvent.click(screen.getByRole('radio', { name: '10 × 10' }));

    expect(onChange).toHaveBeenCalledExactlyOnceWith(10);
  });
});
