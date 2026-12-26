// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';

import PicturePicker from './picture-picker';
import { PICTURE_PICKER_STUB } from './picture-picker.stubs';

describe('PicturePicker', () => {
  it('shows the choice and reports another one, without accessibility violations', async () => {
    const onChange = vi.fn();

    const { container } = render(
      <I18nProvider>
        <PicturePicker {...PICTURE_PICKER_STUB} onChange={onChange} />
      </I18nProvider>
    );

    expect(screen.getByRole('button', { pressed: true })).toHaveAccessibleName('Crown');
    fireEvent.click(screen.getByRole('button', { name: 'Sun' }));
    fireEvent.click(screen.getByRole('button', { name: 'First letter of your name' }));
    expect(onChange.mock.calls).toEqual([['pic-sun'], [undefined]]);
    expect(await axe(container)).toHaveNoViolations();
  });
});
