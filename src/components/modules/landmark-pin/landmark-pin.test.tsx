// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';
import { GAME_PROPS_STUB } from '@/types/game.stubs';

import LandmarkPin from './landmark-pin';

describe('LandmarkPin', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('has no accessibility violations', async () => {
    const { container } = render(
      <I18nProvider>
        <LandmarkPin {...GAME_PROPS_STUB} />
      </I18nProvider>
    );

    expect(await axe(container)).toHaveNoViolations();
  });

  it('names the source of the photo, without a link that gives the place away', async () => {
    const source = 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/A.jpg/320px-A.jpg';
    vi.stubGlobal('fetch', async () => Response.json({ thumbnail: { source } }));

    render(
      <I18nProvider>
        <LandmarkPin {...GAME_PROPS_STUB} />
      </I18nProvider>
    );

    expect(await screen.findByText('Photo: Wikimedia Commons')).toBeInTheDocument();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });
});
