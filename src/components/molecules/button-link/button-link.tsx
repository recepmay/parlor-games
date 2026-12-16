import type { AnchorHTMLAttributes } from 'react';

import Link from 'next/link';

import {
  type ButtonCommonProps,
  ButtonContent,
  getButtonClassName,
} from '@/components/molecules/button/button';

function ButtonLink({
  children,
  className,
  fullWidth,
  href,
  icon,
  iconAfter,
  size,
  variant,
  ...rest
}: ButtonCommonProps & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> & { href: string }) {
  return (
    <Link
      className={getButtonClassName({ children, className, fullWidth, size, variant })}
      href={href}
      {...rest}
    >
      <ButtonContent icon={icon} iconAfter={iconAfter}>
        {children}
      </ButtonContent>
    </Link>
  );
}

ButtonLink.displayName = 'ButtonLink';

export default ButtonLink;
