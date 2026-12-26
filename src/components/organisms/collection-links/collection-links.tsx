import Link from 'next/link';

import Heading from '@/components/atoms/heading/heading';
import {
  COLLECTION_SLUGS,
  collectionHref,
  type CollectionSlug,
} from '@/libraries/constants/collections';
import { getTranslator } from '@/libraries/getters/get-translator';

import styles from './collection-links.module.scss';

export interface CollectionLinksProps {
  /** The collection of the page itself, which needs no link. */
  current?: CollectionSlug;
}

const HEADING_ID = 'collections-heading';

/** The way to the games of one kind, for people and for search engines. */
function CollectionLinks({ current }: CollectionLinksProps) {
  const { t } = getTranslator();

  return (
    <nav aria-labelledby={HEADING_ID} className={styles.root}>
      <Heading as="h2" id={HEADING_ID} size="lg">
        {t('collections.heading')}
      </Heading>

      <ul className={styles.list}>
        {COLLECTION_SLUGS.filter((slug) => slug !== current).map((slug) => (
          <li key={slug}>
            <Link className={styles.link} href={collectionHref(slug)}>
              {t(`collections.items.${slug}.title`)}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

CollectionLinks.displayName = 'CollectionLinks';

export default CollectionLinks;
