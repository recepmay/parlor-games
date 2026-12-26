// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import SettingsFold from './settings-fold';
import { SETTINGS_FOLD_STUB } from './settings-fold.stubs';

describe('SettingsFold', () => {
  it('has no accessibility violations', async () => {
    const { container } = render(<SettingsFold {...SETTINGS_FOLD_STUB} />);

    expect(await axe(container)).toHaveNoViolations();
  });

  it('says what is chosen, and whether it is open', () => {
    render(<SettingsFold {...SETTINGS_FOLD_STUB} />);
    const toggle = screen.getByRole('button', { name: /Settings/ });
    expect(toggle).toHaveTextContent('Against the CPU · Medium');
    expect(toggle).toHaveAttribute('aria-expanded', 'false');

    fireEvent.click(toggle);

    expect(toggle).toHaveAttribute('aria-expanded', 'true');
  });
});
