// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import NavLink from './nav-link';

const pathname = vi.hoisted(() => ({ current: '/' }));
vi.mock('next/navigation', () => ({ usePathname: () => pathname.current }));

afterEach(() => {
  pathname.current = '/';
});

const renderLink = (paths: string[]) =>
  render(
    <NavLink href="/room/" paths={paths}>
      {'Play online'}
    </NavLink>
  );

describe('NavLink', () => {
  it('is marked on every page of its part of the site', () => {
    pathname.current = '/turns/';
    renderLink(['/room/', '/turns/']);
    expect(screen.getByRole('link')).toHaveAttribute('aria-current', 'true');
  });

  it('is not marked elsewhere, and the home page does not stand for everything', () => {
    pathname.current = '/daily/';
    renderLink(['/', '/room/']);
    expect(screen.getByRole('link')).not.toHaveAttribute('aria-current');
  });
});
