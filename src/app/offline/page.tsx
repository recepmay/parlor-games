import type { Metadata } from 'next';

import MessageTemplate from '@/components/templates/message-template/message-template';
import { getTranslator } from '@/libraries/getters/get-translator';

export function generateMetadata(): Metadata {
  const { t } = getTranslator();

  return { robots: { index: false }, title: t('offline.title') };
}

/** Shown by the offline worker in place of a page that has not been saved on the device. */
export default function OfflinePage() {
  const { t } = getTranslator();

  return (
    <MessageTemplate
      actionLabel={t('notFound.cta')}
      body={t('offline.body')}
      title={t('offline.title')}
    />
  );
}
