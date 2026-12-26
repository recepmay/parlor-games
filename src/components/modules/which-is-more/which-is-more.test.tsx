// @vitest-environment jsdom
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';
import { GAME_PROPS_STUB } from '@/types/game.stubs';

import WhichIsMore from './which-is-more';

describe('WhichIsMore', () => {
  it('has no accessibility violations', async () => {
    const { container } = render(
      <I18nProvider>
        <WhichIsMore {...GAME_PROPS_STUB} />
      </I18nProvider>
    );

    expect(await axe(container)).toHaveNoViolations();
  });
});
