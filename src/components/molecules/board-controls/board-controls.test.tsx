// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';

import BoardControls, { type BoardControlsProps } from './board-controls';

const renderControls = (props: Partial<BoardControlsProps>) =>
  render(
    <I18nProvider>
      <BoardControls canTakeBack review={null} takeBack={vi.fn()} {...props} />
    </I18nProvider>
  );

describe('BoardControls', () => {
  it('takes a move back and tells the game', async () => {
    const takeBack = vi.fn();
    const handleTakenBack = vi.fn();
    const { container } = renderControls({ onTakenBack: handleTakenBack, takeBack });
    fireEvent.click(screen.getByRole('button', { name: 'Take back' }));
    expect(takeBack).toHaveBeenCalledOnce();
    expect(handleTakenBack).toHaveBeenCalledOnce();
    expect(await axe(container)).toHaveNoViolations();
  });

  it('cannot take back when there is nothing, and does not offer it online', () => {
    const { unmount } = renderControls({ canTakeBack: false });
    expect(screen.getByRole('button', { name: 'Take back' })).toBeDisabled();
    unmount();
    renderControls({ isTakingBackAllowed: false });
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('walks through a finished game', async () => {
    const showMove = vi.fn();
    const toggleAdvice = vi.fn();

    const { container } = renderControls({
      review: { advice: 'other', hasAdvice: true, move: 3, moveCount: 9, showMove, toggleAdvice },
    });

    fireEvent.click(screen.getByRole('button', { name: 'Earlier move' }));
    fireEvent.click(screen.getByRole('button', { name: 'Later move' }));
    expect(showMove.mock.calls).toEqual([[2], [4]]);
    fireEvent.click(screen.getByRole('button', { name: 'What Hard would play' }));
    expect(toggleAdvice).toHaveBeenCalledOnce();
    expect(screen.getByText('Hard would play this')).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });
});
