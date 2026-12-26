'use client';

import { useSyncExternalStore } from 'react';

import {
  type AccountState,
  CHECKING,
  readAccountState,
  subscribeToAccount,
} from '@/libraries/utilities/account/account-state';
import {
  readSavingState,
  type SavingState,
  subscribeToSaving,
} from '@/libraries/utilities/account/results-keeper';

/** Who is signed in, kept up to date. It is not known yet while the page is being built. */
export const useAccount = (): AccountState =>
  useSyncExternalStore(subscribeToAccount, readAccountState, () => CHECKING);

/** Whether the results of this device are in the account. */
export const useSavingState = (): SavingState =>
  useSyncExternalStore(subscribeToSaving, readSavingState, () => 'saving');
