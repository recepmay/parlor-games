'use client';

import type { ReactNode } from 'react';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

export interface NavLinkProps {
  'aria-label'?: string;
  children: ReactNode;
  className?: string;
  href: string;
  /** The starts of all addresses that belong to this link. `/` stands for the home page alone. */
  paths: readonly string[];
  title?: string;
}

/** A link in the header that says so when it leads to the part of the site you are in. */
function NavLink({ paths, ...linkProps }: NavLinkProps) {
  const pathname = usePathname();

  const isCurrent = paths.some((path) =>
    path === '/' ? pathname === '/' : pathname?.startsWith(path)
  );

  return <Link {...linkProps} aria-current={isCurrent ? 'true' : undefined} />;
}

NavLink.displayName = 'NavLink';

export default NavLink;
