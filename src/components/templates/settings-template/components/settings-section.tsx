import type { ReactNode } from 'react';

import { useId } from 'react';

import Heading from '@/components/atoms/heading/heading';
import Text from '@/components/atoms/text/text';

import styles from '../settings-template.module.scss';

export interface SettingsSectionProps {
  children: ReactNode;
  /** Shown beside the title, such as the picture of a profile. */
  picture?: ReactNode;
  text?: string;
  title: string;
}

/** One subject of the settings: what it is about, and on a wide screen beside that what can be done. */
function SettingsSection({ children, picture, text, title }: SettingsSectionProps) {
  const headingId = useId();

  return (
    <section aria-labelledby={headingId} className={styles.section}>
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

SettingsSection.displayName = 'SettingsSection';

export default SettingsSection;
