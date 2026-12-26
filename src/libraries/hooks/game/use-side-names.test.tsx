// @vitest-environment jsdom
import { renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { I18nProvider } from '@/libraries/contexts/i18n-context';
import { ONLINE_PLAYERS_STUB } from '@/libraries/utilities/online/online-match.stubs';

import { type SideNamesOptions, useSideNames } from './use-side-names';

const namesFor = (options: SideNamesOptions) =>
  renderHook(() => useSideNames(options), { wrapper: I18nProvider }).result.current;

describe('useSideNames', () => {
  it('uses the names people typed, also when they share a device', () => {
    expect(namesFor({ isAgainstCpu: false, players: ONLINE_PLAYERS_STUB })).toEqual({
      1: 'Ada',
      2: 'Bo',
    });
  });

  it('has names for people who typed none, and for the computer', () => {
    expect(namesFor({ isAgainstCpu: false, players: [] })).toEqual({
      1: 'Player 1',
      2: 'Player 2',
    });
    expect(namesFor({ isAgainstCpu: true, players: ONLINE_PLAYERS_STUB })).toEqual({
      1: 'You',
      2: 'CPU',
    });
  });
});
