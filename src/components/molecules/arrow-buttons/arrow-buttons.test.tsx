// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';

import ArrowButtons from './arrow-buttons';

const renderButtons = (onPress = vi.fn(), disabled = false) => {
  const view = render(
    <I18nProvider>
      <ArrowButtons disabled={disabled} onPress={onPress} />
    </I18nProvider>
  );

  return { onPress, ...view };
};

describe('ArrowButtons', () => {
  it('has four named buttons and no accessibility violations', async () => {
    const { container } = renderButtons();

    expect(screen.getAllByRole('button')).toHaveLength(4);
    expect(await axe(container)).toHaveNoViolations();
  });

  it('reports the direction of each press', () => {
    const { onPress } = renderButtons();

    for (const [name, direction] of [
      ['Up', 'up'],
      ['Left', 'left'],
      ['Down', 'down'],
      ['Right', 'right'],
    ] as const) {
      fireEvent.click(screen.getByRole('button', { name }));
      expect(onPress).toHaveBeenLastCalledWith(direction);
    }
  });

  it('does nothing while disabled', () => {
    const { onPress } = renderButtons(vi.fn(), true);

    fireEvent.click(screen.getByRole('button', { name: 'Up' }));

    expect(onPress).not.toHaveBeenCalled();
  });
});
