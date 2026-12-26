// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';

import { type CanvasStub, stubCanvas } from '../secret-sketch.stubs';
import SecretSketchBoard from './secret-sketch-board';

let canvas: CanvasStub;

beforeEach(() => {
  canvas = stubCanvas();
});

afterEach(() => vi.restoreAllMocks());

const renderBoard = (disabled = false) =>
  render(
    <I18nProvider>
      <SecretSketchBoard disabled={disabled} />
    </I18nProvider>
  );

const paper = () => screen.getByLabelText(/Drawing paper/);

const drawLine = () => {
  fireEvent.pointerDown(paper(), { clientX: 10, clientY: 10, pointerId: 1 });
  fireEvent.pointerMove(paper(), { clientX: 60, clientY: 40, pointerId: 1 });
  fireEvent.pointerUp(paper(), { pointerId: 1 });
};

describe('SecretSketchBoard', () => {
  it('has no accessibility violations', async () => {
    const { container } = renderBoard();

    expect(await axe(container)).toHaveNoViolations();
  });

  it('paints the paper white when it appears', () => {
    renderBoard();

    expect(canvas.fillRect).toHaveBeenCalledWith(0, 0, 600, 450);
  });

  it('draws a line with the pen colour while the pointer is down', () => {
    renderBoard();

    drawLine();

    expect(canvas.lineTo).toHaveBeenCalledWith(60, 40);
    expect(canvas.strokeStyles.at(-1)).toBe('#1b1740');
  });

  it('keeps drawing in the colour that was picked', () => {
    renderBoard();
    fireEvent.click(screen.getByRole('button', { name: 'Red pen' }));

    drawLine();

    expect(canvas.strokeStyles.at(-1)).toBe('#d62a3b');
  });

  it('rubs out with the paper colour when the eraser is chosen', () => {
    renderBoard();
    fireEvent.click(screen.getByRole('button', { name: 'Eraser' }));

    drawLine();

    expect(canvas.strokeStyles.at(-1)).toBe('#ffffff');
  });

  it('does not draw when the pointer moves without being pressed', () => {
    renderBoard();

    fireEvent.pointerMove(paper(), { clientX: 60, clientY: 40, pointerId: 1 });

    expect(canvas.stroke).not.toHaveBeenCalled();
  });

  it('stops drawing once the pointer is released', () => {
    renderBoard();
    drawLine();
    const strokesAfterLine = canvas.stroke.mock.calls.length;

    fireEvent.pointerMove(paper(), { clientX: 90, clientY: 90, pointerId: 1 });

    expect(canvas.stroke).toHaveBeenCalledTimes(strokesAfterLine);
  });

  it('clears the paper', () => {
    renderBoard();
    canvas.fillRect.mockClear();

    fireEvent.click(screen.getByRole('button', { name: 'Clear paper' }));

    expect(canvas.fillRect).toHaveBeenCalledWith(0, 0, 600, 450);
  });

  it('ignores the pointer and the tools while disabled', () => {
    renderBoard(true);

    drawLine();

    expect(canvas.stroke).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Eraser' })).toBeDisabled();
  });
});
