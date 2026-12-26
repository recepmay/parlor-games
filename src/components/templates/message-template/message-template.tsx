import Heading from '@/components/atoms/heading/heading';
import Text from '@/components/atoms/text/text';
import ButtonLink from '@/components/molecules/button-link/button-link';
import PageTemplate from '@/components/templates/page-template/page-template';

import styles from './message-template.module.scss';

export interface MessageTemplateProps {
  /** The way back to the games. */
  actionLabel: string;
  body: string;
  title: string;
}

/** A page that only has something to say: that it was not found, or that there is no internet. */
function MessageTemplate({ actionLabel, body, title }: MessageTemplateProps) {
  return (
    <PageTemplate width="column">
      <div className={styles.root}>
        <Heading as="h1" size="xl">
          {title}
        </Heading>

        <Text tone="muted">{body}</Text>

        <ButtonLink href="/" icon="back">
          {actionLabel}
        </ButtonLink>
      </div>
    </PageTemplate>
  );
}

MessageTemplate.displayName = 'MessageTemplate';

export default MessageTemplate;
