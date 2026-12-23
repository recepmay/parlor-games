'use client';

import { useEffect } from 'react';

import ErrorTemplate from '@/components/templates/error-template/error-template';

export interface ErrorPageProps {
  error: unknown;
}

/** Shown when a page or game breaks, for example when its files changed because the site was updated. */
export default function ErrorPage({ error }: ErrorPageProps) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  // A full reload, not a re-render: it also fetches the new files after the site was updated.
  return <ErrorTemplate onRetry={() => window.location.reload()} />;
}
