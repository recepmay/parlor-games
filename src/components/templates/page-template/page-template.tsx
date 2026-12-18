import type { ReactNode } from 'react';

import classNames from 'classnames';

import type { PageWidth } from '@/types/page-width';

import SiteFooter from '@/components/organisms/site-footer/site-footer';
import SiteHeader from '@/components/organisms/site-header/site-header';
import layout from '@/styles/layout.module.scss';

import styles from './page-template.module.scss';

/** Header + constrained main column + footer. Every route renders inside this. */
export interface PageTemplateProps {
  children: ReactNode;
  width?: PageWidth;
}

function PageTemplate({ children, width = 'wide' }: PageTemplateProps) {
  return (
    <>
      <SiteHeader width={width} />
      <main className={classNames(styles.main, layout[width])}>{children}</main>
      <SiteFooter width={width} />
    </>
  );
}

PageTemplate.displayName = 'PageTemplate';

export default PageTemplate;
