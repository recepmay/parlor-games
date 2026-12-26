'use client';

import { useEffect } from 'react';

import { startAccount } from '@/libraries/utilities/account/account-state';

/** Draws nothing. It finds out who is signed in, and keeps their results in the account. */
function AccountSupport() {
  useEffect(() => startAccount(), []);

  return null;
}

AccountSupport.displayName = 'AccountSupport';

export default AccountSupport;
