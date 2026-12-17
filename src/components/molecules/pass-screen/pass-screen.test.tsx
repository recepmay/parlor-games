// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import PassScreen from './pass-screen';

const renderScreen = (onReady = vi.fn()) =>
  render(
    <PassScreen
      buttonLabel="I am ready"
      description="Hand the device to Player 2."
      onReady={onReady}
      title="Pass the device"
      tone="cpu"
    />
  );

describe('PassScreen', () => {
  it('names who is next and has no accessibility violations', async () => {
    const { container } = renderScreen();

    expect(screen.getByRole('heading', { name: 'Pass the device' })).toBeInTheDocument();
    expect(screen.getByText('Hand the device to Player 2.')).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });

  it('puts focus on the ready button and calls back when it is used', () => {
    const onReady = vi.fn();
    renderScreen(onReady);

    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'I am ready' }));
    fireEvent.click(screen.getByRole('button', { name: 'I am ready' }));
    expect(onReady).toHaveBeenCalledTimes(1);
  });
});
