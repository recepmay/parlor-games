import type { ReactNode } from 'react';

import classNames from 'classnames';

import type { PageWidth } from '@/types/page-width';

import SiteFooter from '@/components/organisms/site-footer/site-footer';
import SiteHeader from '@/components/organisms/site-header/site-header';
import { getTranslator } from '@/libraries/getters/get-translator';
import layout from '@/styles/layout.module.scss';

import styles from './page-template.module.scss';

/** Header + constrained main column + footer. Every route renders inside this. */
export interface PageTemplateProps {
  children: ReactNode;
  width?: PageWidth;
}

const MAIN_CONTENT_ID = 'main-content';

function PageTemplate({ children, width = 'wide' }: PageTemplateProps) {
  const { t } = getTranslator();
  return (
    <>
      <a className={styles.skipLink} href={`#${MAIN_CONTENT_ID}`}>
        {t('site.skipToContent')}
      </a>
      <SiteHeader width={width} />
      <main className={classNames(styles.main, layout[width])} id={MAIN_CONTENT_ID} tabIndex={-1}>
        {children}
      </main>
      <SiteFooter width={width} />
    </>
  );
}

PageTemplate.displayName = 'PageTemplate';

export default PageTemplate;
