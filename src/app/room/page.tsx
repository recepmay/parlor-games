import type { Metadata } from 'next';

import PageTemplate from '@/components/templates/page-template/page-template';
import RoomTemplate from '@/components/templates/room-template/room-template';
import { getTranslator } from '@/libraries/getters/get-translator';

export function generateMetadata(): Metadata {
  const { t } = getTranslator();
  return { description: t('room.lead'), title: t('room.title') };
}

export default function RoomPage() {
  return (
    <PageTemplate width="arena">
      <RoomTemplate />
    </PageTemplate>
  );
}
