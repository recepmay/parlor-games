'use client';

import classNames from 'classnames';

import type { AccountProblem } from '@/libraries/utilities/account/account-problem';

import { useT } from '@/libraries/contexts/i18n-context';

import styles from './request-notice.module.scss';

export interface RequestNoticeProps {
  /** Said when nothing went wrong. */
  done?: null | string;
  problem: AccountProblem | null;
}

/** What became of the last request. Read out as soon as it changes. */
function RequestNotice({ done, problem }: RequestNoticeProps) {
  const { t } = useT();

  return (
    <p className={classNames(styles.root, problem && styles.problem)} role="status">
      {problem ? t(`account.problems.${problem}`) : done}
    </p>
  );
}

RequestNotice.displayName = 'RequestNotice';

export default RequestNotice;
