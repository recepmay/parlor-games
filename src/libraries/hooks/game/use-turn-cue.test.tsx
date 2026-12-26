// @vitest-environment jsdom
import { render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { I18nProvider } from '@/libraries/contexts/i18n-context';

import { useTurnCue } from './use-turn-cue';

function Probe({ isMyTurn }: { isMyTurn: boolean }) {
  useTurnCue(isMyTurn);

  return null;
}

const probe = (isMyTurn: boolean) => (
  <I18nProvider>
    <Probe isMyTurn={isMyTurn} />
  </I18nProvider>
);

const setTabHidden = (isHidden: boolean) => {
  vi.spyOn(document, 'hidden', 'get').mockReturnValue(isHidden);
};

beforeEach(() => {
  document.title = 'Reversi';
});

afterEach(() => vi.restoreAllMocks());

describe('useTurnCue', () => {
  it('says so in the title when the turn comes while the tab is hidden', () => {
    setTabHidden(true);
    const { rerender } = render(probe(false));
    expect(document.title).toBe('Reversi');

    rerender(probe(true));
    expect(document.title).toBe('Your move');

    rerender(probe(false));
    expect(document.title).toBe('Reversi');
  });

  it('leaves the title alone while the person is looking', () => {
    setTabHidden(false);
    render(probe(true));

    expect(document.title).toBe('Reversi');
  });
});
