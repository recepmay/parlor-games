// @vitest-environment jsdom
import { act, render } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';
import { keepBestTime } from '@/libraries/utilities/progress/best-times';

import BestTimes from './best-times';
import { BEST_TIMES_STUB } from './best-times.stubs';

beforeEach(() => localStorage.clear());

describe('BestTimes', () => {
  it('appears after the first time, with one for each grid', async () => {
    const { container } = render(<BestTimes {...BEST_TIMES_STUB} />, { wrapper: I18nProvider });
    expect(container).toBeEmptyDOMElement();
    act(() => keepBestTime('kings-medium-6', 84));
    act(() => keepBestTime('kings-medium-8', 192));
    act(() => keepBestTime('kings-hard-8', 500));
    expect(container).toHaveTextContent('Best times: 6 by 6 in 1:24, 8 by 8 in 3:12.');
    expect(await axe(container)).toHaveNoViolations();
  });

  it('is one time for a game without grids', () => {
    keepBestTime('fifteen-puzzle', 140);

    const { container } = render(<BestTimes slug="fifteen-puzzle" />, { wrapper: I18nProvider });
    expect(container).toHaveTextContent('Best time: 2:20.');
  });
});
