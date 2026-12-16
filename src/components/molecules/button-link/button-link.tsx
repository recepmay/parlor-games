import type { AnchorHTMLAttributes } from 'react';

import Link from 'next/link';

import {
  type ButtonCommonProps,
  ButtonContent,
  getButtonClassName,
} from '@/components/molecules/button/button';

export interface ButtonLinkProps
  extends ButtonCommonProps, Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'children' | 'href'> {
  href: string;
}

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
}: ButtonLinkProps) {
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
