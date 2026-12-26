'use client';

import type { FormEvent, ReactNode } from 'react';

import classNames from 'classnames';

import styles from './service-form.module.scss';

export interface ServiceFormProps {
  children: ReactNode;
  className?: string;
  onSubmit: (form: HTMLFormElement) => Promise<void>;
}

/**
 * A form whose answers go to the account service. The method `dialog` is on purpose: outside a dialog
 * it does nothing, so that somebody who is faster than the page never gets their password in the
 * address, where `get` would write it.
 */
function ServiceForm({ children, className, onSubmit }: ServiceFormProps) {
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void onSubmit(event.currentTarget);
  };

  return (
    <form
      className={classNames(styles.root, className)}
      method="dialog"
      noValidate
      onSubmit={submit}
    >
      {children}
    </form>
  );
}

ServiceForm.displayName = 'ServiceForm';

export default ServiceForm;
