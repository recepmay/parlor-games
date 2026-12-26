import type { ReactNode } from 'react';

import { useId } from 'react';

import Heading from '@/components/atoms/heading/heading';
import Text from '@/components/atoms/text/text';

import styles from './page-section.module.scss';

export interface PageSectionProps {
  children: ReactNode;
  /** Shown beside the title, such as the picture of a profile. */
  picture?: ReactNode;
  text?: string;
  title: string;
}

/**
 * One subject of a page to read or fill in: what it is about, and on a wide screen beside that what
 * can be done.
 */
function PageSection({ children, picture, text, title }: PageSectionProps) {
  const headingId = useId();

  return (
    <section aria-labelledby={headingId} className={styles.root}>
      <div className={styles.about}>
        {picture}

        <div className={styles.text}>
          <Heading as="h2" id={headingId} size="lg">
            {title}
          </Heading>

          {text && <Text tone="muted">{text}</Text>}
        </div>
      </div>

      <div className={styles.controls}>{children}</div>
    </section>
  );
}

PageSection.displayName = 'PageSection';

export default PageSection;
