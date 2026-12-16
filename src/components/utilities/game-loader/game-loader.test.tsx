// @vitest-environment jsdom
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';

import GameLoader from './game-loader';
import { GAME_LOADER_STUB } from './game-loader.stubs';

describe('GameLoader', () => {
  it('has no accessibility violations', async () => {
    const { container } = render(
      <I18nProvider>
        <GameLoader {...GAME_LOADER_STUB} />
      </I18nProvider>
    );

    expect(await axe(container)).toHaveNoViolations();
  });
});
