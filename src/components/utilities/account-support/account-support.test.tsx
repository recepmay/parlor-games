// @vitest-environment jsdom
import { render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { startAccount } from '@/libraries/utilities/account/account-state';

import AccountSupport from './account-support';

vi.mock('@/libraries/utilities/account/account-state', () => ({ startAccount: vi.fn() }));

describe('AccountSupport', () => {
  it('finds out who is signed in, and draws nothing', () => {
    const { container } = render(<AccountSupport />);
    expect(startAccount).toHaveBeenCalledOnce();
    expect(container).toBeEmptyDOMElement();
  });
});
