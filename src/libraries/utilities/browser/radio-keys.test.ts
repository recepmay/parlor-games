// @vitest-environment jsdom
import type { KeyboardEvent } from 'react';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { moveInRadioGroup } from './radio-keys';

function press(key: string, position: number) {
  document.body.innerHTML = '<div><button>A</button><button>B</button><button>C</button></div>';
  const buttons = [...document.querySelectorAll('button')];
  const preventDefault = vi.fn();
  const currentTarget = buttons[position] as HTMLButtonElement;
  currentTarget.focus();

  const next = moveInRadioGroup(
    { currentTarget, key, preventDefault } as unknown as KeyboardEvent<HTMLElement>,
    position,
    buttons.length
  );

  return { focused: document.activeElement?.textContent, next, preventDefault };
}

describe('moveInRadioGroup', () => {
  afterEach(() => void (document.body.innerHTML = ''));

  it('goes to the next or the earlier choice, and takes the focus along', () => {
    expect(press('ArrowRight', 0)).toMatchObject({ focused: 'B', next: 1 });
    expect(press('ArrowDown', 1)).toMatchObject({ focused: 'C', next: 2 });
    expect(press('ArrowLeft', 2)).toMatchObject({ focused: 'B', next: 1 });
    expect(press('ArrowUp', 1)).toMatchObject({ focused: 'A', next: 0 });
  });

  it('goes round at both ends', () => {
    expect(press('ArrowRight', 2).next).toBe(0);
    expect(press('ArrowLeft', 0).next).toBe(2);
  });

  it('keeps the page from scrolling, and leaves other keys alone', () => {
    expect(press('ArrowDown', 0).preventDefault).toHaveBeenCalledOnce();

    const enter = press('Enter', 1);
    expect(enter).toMatchObject({ focused: 'B', next: null });
    expect(enter.preventDefault).not.toHaveBeenCalled();
  });
});
