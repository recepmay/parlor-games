import MeantGames from '@/components/organisms/meant-games/meant-games';
import MessageTemplate from '@/components/templates/message-template/message-template';
import { getTranslator } from '@/libraries/getters/get-translator';

export default function NotFound() {
  const { t } = getTranslator();

  return (
    <MessageTemplate
      actionLabel={t('notFound.cta')}
      body={t('notFound.body')}
      title={t('notFound.title')}
    >
      <MeantGames />
    </MessageTemplate>
  );
}
