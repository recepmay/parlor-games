import Heading from '@/components/atoms/heading/heading';
import Text from '@/components/atoms/text/text';
import ButtonLink from '@/components/molecules/button-link/button-link';
import PageTemplate from '@/components/templates/page-template/page-template';
import { getTranslator } from '@/libraries/getters/get-translator';

export default function NotFound() {
  const { t } = getTranslator();
  return (
    <PageTemplate width="game">
      <div
        style={{
          display: 'grid',
          gap: 'var(--space-4)',
          justifyItems: 'start',
          paddingBlock: 'var(--space-7)',
        }}
      >
        <Heading as="h1" size="xl">
          {t('notFound.title')}
        </Heading>
        <Text tone="muted">{t('notFound.body')}</Text>
        <ButtonLink href="/" icon="back">
          {t('notFound.cta')}
        </ButtonLink>
      </div>
    </PageTemplate>
  );
}
