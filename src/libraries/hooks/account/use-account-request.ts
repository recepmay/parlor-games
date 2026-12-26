'use client';

import { useCallback, useRef, useState } from 'react';

import type { AccountProblem } from '@/libraries/utilities/account/account-problem';

/** Asks the account service for something: whether it is busy, and what went wrong the last time. */
export function useAccountRequest() {
  const [isBusy, setIsBusy] = useState(false);
  const isAsking = useRef(false);
  const [problem, setProblem] = useState<AccountProblem | null>(null);

  /** True when it went well. A second request has to wait for the first. */
  const send = useCallback(
    async (request: () => Promise<AccountProblem | null>): Promise<boolean> => {
      if (isAsking.current) return false;
      isAsking.current = true;
      setIsBusy(true);
      setProblem(null);
      const found = await request();
      isAsking.current = false;
      setIsBusy(false);
      setProblem(found);

      return found === null;
    },
    []
  );

  return { isBusy, problem, send, setProblem };
}
