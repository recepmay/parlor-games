import type { ReactNode } from 'react';

import Heading from '@/components/atoms/heading/heading';
import Text from '@/components/atoms/text/text';
import ButtonLink from '@/components/molecules/button-link/button-link';
import PageTemplate from '@/components/templates/page-template/page-template';
import { CONTACT_ADDRESS, hasAccounts } from '@/libraries/constants/account-service';
import { GAMES } from '@/libraries/constants/games';
import { BASE_PATH, REPORT_ADDRESS } from '@/libraries/constants/site-address';
import { getTranslator } from '@/libraries/getters/get-translator';
import { hasStatistics } from '@/libraries/utilities/browser/statistics';

import styles from './about-template.module.scss';

/** What Bentolino is, what happens with people's data, and where to go with a problem. */
function AboutTemplate() {
  const { list, t } = getTranslator();

  const section = (id: string, title: string, content: ReactNode) => (
    <section aria-labelledby={id} className={styles.section}>
      <Heading as="h2" id={id} size="lg">
        {title}
      </Heading>

      {content}
    </section>
  );

  const points = (texts: readonly string[]) => (
    <ul className={styles.points}>
      {texts.map((text) => (
        <li key={text}>{text}</li>
      ))}
    </ul>
  );

  return (
    <PageTemplate width="column">
      <div className={styles.root}>
        <header className={styles.section}>
          <Heading as="h1" size="xl">
            {t('about.title')}
          </Heading>

          <Text size="lg" tone="muted">
            {t('about.lead', { count: GAMES.length })}
          </Text>
        </header>

        {section(
          'privacy',
          t('about.privacy.title'),
          <>
            {points([
              ...list('about.privacy.points'),
              ...(hasAccounts ? list('about.privacy.withAccounts') : []),
              t(hasStatistics ? 'about.privacy.withStatistics' : 'about.privacy.withoutStatistics'),
              ...(CONTACT_ADDRESS
                ? [t('about.privacy.contact', { address: CONTACT_ADDRESS })]
                : []),
            ])}

            <ButtonLink href="/settings/" icon="settings" size="sm" variant="secondary">
              {t('site.settings')}
            </ButtonLink>
          </>
        )}

        {section(
          'accessibility',
          t('about.accessibility.title'),
          points(list('about.accessibility.points'))
        )}

        {section(
          'problems',
          t('about.problems.title'),
          <>
            <Text>{t('about.problems.text')}</Text>

            <ButtonLink
              href={REPORT_ADDRESS}
              rel="noreferrer"
              size="sm"
              target="_blank"
              variant="secondary"
            >
              {t('about.problems.report')}
            </ButtonLink>
          </>
        )}

        {section(
          'names',
          t('about.names.title'),
          <>
            <Text>{t('about.names.text')}</Text>

            <Text>{t('about.names.sources')}</Text>

            <div className={styles.links}>
              <a className={styles.link} href={`${BASE_PATH}/third-party/notices.txt`}>
                {t('about.names.notices')}
              </a>

              <a className={styles.link} href={`${BASE_PATH}/third-party/countries.json`}>
                {t('about.names.countries')}
              </a>
            </div>
          </>
        )}
      </div>
    </PageTemplate>
  );
}

AboutTemplate.displayName = 'AboutTemplate';

export default AboutTemplate;
