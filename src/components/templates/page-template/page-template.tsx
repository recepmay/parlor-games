import type { ReactNode } from 'react';

import SiteFooter from '@/components/organisms/site-footer/site-footer';
import SiteHeader from '@/components/organisms/site-header/site-header';

import styles from './page-template.module.scss';

/** Header + constrained main column + footer. Every route renders inside this. */
export interface PageTemplateProps {
  children: ReactNode;
  width?: 'arena' | 'game' | 'wide';
}

function PageTemplate({ children, width = 'wide' }: PageTemplateProps) {
  return (
    <>
      <SiteHeader width={width} />
      <main className={styles[width]}>{children}</main>
      <SiteFooter width={width} />
    </>
  );
}

PageTemplate.displayName = 'PageTemplate';

export default PageTemplate;
