// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';

import AgreeField from './agree-field';
import { AGREE_FIELD_STUB } from './agree-field.stubs';

describe('AgreeField', () => {
  it('asks for the age and leads to the privacy text, without accessibility violations', async () => {
    const onChange = vi.fn();

    const { container } = render(
      <I18nProvider>
        <AgreeField {...AGREE_FIELD_STUB} onChange={onChange} problem="This is needed." />
      </I18nProvider>
    );

    const field = screen.getByRole('checkbox', { name: /16 or older/ });
    expect(field).toHaveAccessibleDescription('This is needed.');
    fireEvent.click(field);
    expect(onChange).toHaveBeenCalledWith(true);
    expect(screen.getByRole('link')).toHaveAttribute(
      'href',
      expect.stringMatching(/about.*#privacy$/)
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
