// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';

import SteeringButtons from './steering-buttons';

const renderButtons = (onHold = vi.fn()) => {
  const view = render(
    <I18nProvider>
      <SteeringButtons onHold={onHold} />
    </I18nProvider>
  );

  return { onHold, ...view };
};

describe('SteeringButtons', () => {
  it('has two named buttons and no accessibility violations', async () => {
    const { container } = renderButtons();

    expect(screen.getAllByRole('button')).toHaveLength(2);
    expect(await axe(container)).toHaveNoViolations();
  });

  it('steers while a button is held and stops when it is let go', () => {
    const { onHold } = renderButtons();
    const left = screen.getByRole('button', { name: 'Left' });
    const right = screen.getByRole('button', { name: 'Right' });

    fireEvent.pointerDown(left);
    expect(onHold).toHaveBeenLastCalledWith(-1);
    fireEvent.pointerUp(left);
    expect(onHold).toHaveBeenLastCalledWith(0);

    fireEvent.pointerDown(right);
    expect(onHold).toHaveBeenLastCalledWith(1);
    fireEvent.pointerLeave(right);
    expect(onHold).toHaveBeenLastCalledWith(0);
  });
});
