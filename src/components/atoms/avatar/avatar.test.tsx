// @vitest-environment jsdom
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import Avatar from './avatar';

describe('Avatar', () => {
  it('shows the picture, or the first letter without one', async () => {
    const { container, rerender } = render(<Avatar name="Ada" picture="pic-crown" />);
    expect(container.querySelector('svg')).toBeInTheDocument();
    rerender(<Avatar name="Ada" />);
    expect(container.querySelector('svg')).not.toBeInTheDocument();
    expect(container.firstElementChild).toHaveAttribute('data-initial', 'A');
    expect(await axe(container)).toHaveNoViolations();
    rerender(<Avatar name="Ada" photo="data:image/jpeg;base64,YWJj" picture="pic-crown" />);
    expect(container.querySelector('img')).toBeInTheDocument();
    expect(container.querySelector('svg')).not.toBeInTheDocument();
  });
});
