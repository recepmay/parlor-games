// @vitest-environment jsdom
import { render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { countPage } from '@/libraries/utilities/browser/statistics';

import VisitorStatistics from './visitor-statistics';

let path = '/';
vi.mock('next/navigation', () => ({ usePathname: () => path }));
vi.mock('@/libraries/utilities/browser/statistics', () => ({ countPage: vi.fn() }));

describe('VisitorStatistics', () => {
  it('counts each page once, and names where somebody came from only for the first', () => {
    vi.spyOn(document, 'referrer', 'get').mockReturnValue('https://search.example/');
    const { rerender } = render(<VisitorStatistics />);
    rerender(<VisitorStatistics />);
    path = '/games/nim/';
    rerender(<VisitorStatistics />);

    expect(vi.mocked(countPage).mock.calls).toEqual([
      ['/', 'https://search.example/'],
      ['/games/nim/', ''],
    ]);
  });
});
