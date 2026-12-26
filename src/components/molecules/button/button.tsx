import type { ComponentPropsWithRef, ReactNode } from 'react';

import classNames from 'classnames';

import type { IconName } from '@/libraries/constants/icons';

import Icon from '@/components/atoms/icon/icon';

import styles from './button.module.scss';

export interface ButtonCommonProps {
  children: ReactNode;
  fullWidth?: boolean;
  icon?: IconName;
  iconAfter?: boolean;
  size?: Size;
  variant?: Variant;
}

export interface ButtonProps
  extends ButtonCommonProps, Omit<ComponentPropsWithRef<'button'>, 'children'> {
  /**
   * Something it started is not done yet. A press does nothing until then. Unlike with `disabled` it
   * keeps the focus, so that somebody with a keyboard stays where they are.
   */
  isBusy?: boolean;
}

type Size = 'lg' | 'md' | 'sm';

type Variant = 'accent' | 'ghost' | 'pause' | 'primary' | 'restart' | 'secondary' | 'start';

export function ButtonContent({
  children,
  icon,
  iconAfter,
}: Pick<ButtonCommonProps, 'children' | 'icon' | 'iconAfter'>) {
  return (
    <>
      {icon && !iconAfter && <Icon name={icon} size={18} />}

      <span>{children}</span>

      {icon && iconAfter && <Icon name={icon} size={18} />}
    </>
  );
}

export function getButtonClassName({
  className,
  fullWidth,
  size = 'md',
  variant = 'primary',
}: ButtonCommonProps & { className?: string }) {
  return classNames(
    styles.root,
    styles[variant],
    styles[size],
    fullWidth && styles.full,
    className
  );
}

function Button({
  children,
  className,
  fullWidth,
  icon,
  iconAfter,
  isBusy = false,
  onClick,
  size,
  type = 'button',
  variant,
  ...rest
}: ButtonProps) {
  return (
    <button
      aria-busy={isBusy || undefined}
      aria-disabled={isBusy || undefined}
      className={getButtonClassName({
        children,
        className: classNames(isBusy && styles.busy, className),
        fullWidth,
        size,
        variant,
      })}
      onClick={(event) => {
        // Also keeps a form from being sent twice.
        if (isBusy) event.preventDefault();
        else onClick?.(event);
      }}
      type={type}
      {...rest}
    >
      <ButtonContent icon={icon} iconAfter={iconAfter}>
        {children}
      </ButtonContent>
    </button>
  );
}

Button.displayName = 'Button';

export default Button;
