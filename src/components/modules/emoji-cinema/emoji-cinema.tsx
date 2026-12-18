'use client';

import { useMemo } from 'react';

import type { LevelGameProps } from '@/types/game';

import TypedRace, { type TypedItem } from '@/components/organisms/typed-race/typed-race';
import { useContent, useT } from '@/libraries/contexts/i18n-context';
import { sampleForLevel } from '@/libraries/utilities/levels';

import styles from './emoji-cinema.module.scss';

const ROUNDS = 6;

function EmojiCinema({ difficulty, onFinish }: LevelGameProps) {
  const { t } = useT();
  const { emojiCinema } = useContent();
  const items = useMemo<TypedItem[]>(
    () =>
      sampleForLevel(emojiCinema.titles, ROUNDS, difficulty, {
        keyOf: (title) => title.title,
        scope: 'emoji-cinema',
      }).map((title) => ({
        aliases: title.aliases,
        answer: title.title,
        id: title.title,
        prompt: (
          <>
            <p className={styles.kind}>
              {title.kind === 'film' ? t('play.emojiCinema.film') : t('play.emojiCinema.show')}
            </p>
            <p aria-label={t('play.emojiCinema.emojiLabel')} className={styles.emoji} role="img">
              {title.emoji}
            </p>
          </>
        ),
      })),
    [emojiCinema.titles, difficulty, t]
  );
  return (
    <TypedRace cpuDelayScale={2.5} difficulty={difficulty} items={items} onFinish={onFinish} />
  );
}

EmojiCinema.displayName = 'EmojiCinema';

export default EmojiCinema;
