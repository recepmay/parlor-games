// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import IconButton from './icon-button';

describe('IconButton', () => {
  it('says what it switches and whether it is on, without accessibility violations', async () => {
    const onPress = vi.fn();

    const { container } = render(
      <IconButton icon="favourite" isPressed label="Favourite" onPress={onPress} />
    );

    const button = screen.getByRole('button', { name: 'Favourite', pressed: true });

    fireEvent.click(button);

    expect(onPress).toHaveBeenCalledTimes(1);
    expect(await axe(container)).toHaveNoViolations();
  });
});
