import type { ElementType, ReactNode } from 'react';

import classNames from 'classnames';

import styles from './text.module.scss';

export interface TextProps {
  align?: 'center' | 'start';
  as?: 'div' | 'label' | 'legend' | 'li' | 'p' | 'span';
  children: ReactNode;
  className?: string;
  id?: string;
  size?: 'lg' | 'md' | 'sm';
  tone?: 'danger' | 'default' | 'faint' | 'muted' | 'success';
  weight?: 'bold' | 'medium' | 'regular';
}

function Text({
  align,
  as = 'p',
  children,
  className,
  id,
  size = 'md',
  tone = 'default',
  weight = 'regular',
}: TextProps) {
  const Tag = as as ElementType;

  return (
    <Tag
      className={classNames(
        styles.root,
        styles[size],
        styles[tone],
        styles[weight],
        align === 'center' && styles.center,
        className
      )}
      id={id}
    >
      {children}
    </Tag>
  );
}

Text.displayName = 'Text';

export default Text;
