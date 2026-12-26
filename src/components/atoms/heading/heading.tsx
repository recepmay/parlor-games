import type { ElementType, ReactNode } from 'react';

import classNames from 'classnames';

import styles from './heading.module.scss';

export interface HeadingProps {
  as?: 'h1' | 'h2' | 'h3' | 'h4' | 'p' | 'span';
  children: ReactNode;
  className?: string;
  id?: string;
  size?: Size;
}

type Size = 'hero' | 'lg' | 'md' | 'sm' | 'xl';

/** Display type. `as` controls the outline level, `size` controls the look. */
function Heading({ as = 'h2', children, className, id, size = 'lg' }: HeadingProps) {
  const Tag = as as ElementType;

  return (
    <Tag className={classNames(styles.root, styles[size], className)} id={id}>
      {children}
    </Tag>
  );
}

Heading.displayName = 'Heading';

export default Heading;
