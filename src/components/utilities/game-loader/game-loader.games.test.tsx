// @vitest-environment jsdom
import { render, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { GAMES } from '@/libraries/constants/games';
import { I18nProvider } from '@/libraries/contexts/i18n-context';
import { GAME_PROPS_STUB, LOCAL_GAME_PROPS_STUB } from '@/types/game.stubs';

import GameLoader from './game-loader';

beforeEach(() => {
  // jsdom draws nothing.
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
});

describe('every game', () => {
  it.each(GAMES.map(({ modes, slug }) => ({ mode: modes[0] ?? 'solo', slug })))(
    '$slug is found, loaded and shown',
    async ({ mode, slug }) => {
      const props = mode === 'local' ? LOCAL_GAME_PROPS_STUB : GAME_PROPS_STUB;

      const { container } = render(
        <I18nProvider>
          <GameLoader {...props} mode={mode} slug={slug} />
        </I18nProvider>
      );

      await waitFor(() => expect(container.querySelector('[data-loading]')).toBeNull(), {
        timeout: 15_000,
      });

      expect(container.querySelector('button, input, canvas, svg')).not.toBeNull();
    }
  );
});
