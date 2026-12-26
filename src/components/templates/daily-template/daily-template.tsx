'use client';

import { useMemo, useState } from 'react';

import type { ResultAction } from '@/components/molecules/result-panel/result-panel';
import type { DailyKind } from '@/libraries/utilities/progress/daily-challenge';
import type { GameResult, RunProgress } from '@/types/game';

import Heading from '@/components/atoms/heading/heading';
import Text from '@/components/atoms/text/text';
import DailyToday from '@/components/organisms/daily-today/daily-today';
import GameTemplate from '@/components/templates/game-template/game-template';
import { useT } from '@/libraries/contexts/i18n-context';
import { useBrowserValue, useIsInBrowser } from '@/libraries/hooks/browser/use-browser-value';
import { useStoredText } from '@/libraries/hooks/browser/use-stored-text';
import { useToday } from '@/libraries/hooks/browser/use-today';
import { useDailyResults } from '@/libraries/hooks/progress/use-daily-results';
import { useDailyShare } from '@/libraries/hooks/progress/use-daily-share';
import { readStoredText, writeStoredText } from '@/libraries/utilities/browser/stored-text';
import {
  DAILY_ARCHIVE_KEY,
  isArchiveDay,
  parseDailyArchive,
  saveArchiveResult,
} from '@/libraries/utilities/progress/daily-archive';
import {
  challengeFor,
  DAILY_KINDS,
  dayKeyOf,
} from '@/libraries/utilities/progress/daily-challenge';
import { formatDay } from '@/libraries/utilities/text/dates';

import styles from './daily-template.module.scss';

export interface DailyTemplateProps {
  kind: DailyKind;
}

const PROGRESS_KEYS = {
  puzzle: 'bentolino:daily-puzzle-progress',
  word: 'bentolino:daily-progress',
} as const;

/** Keeps the steps of a daily game with their day, so that those of yesterday are not used today. */
const progressOf = (key: string, dayKey: string): RunProgress => ({
  read: () => {
    const [keptDayKey, ...steps] = readStoredText(key).split(' ');

    return keptDayKey === dayKey ? steps.join(' ') : '';
  },
  write: (steps) => writeStoredText(key, `${dayKey} ${steps}`),
});

function DailyGame({ kind }: DailyTemplateProps) {
  const { t } = useT();
  const today = useToday();
  const { seed, slug } = challengeFor(today, kind);
  const { challenges, results, saveDone, saveScore } = useDailyResults(today);
  const { isCopied, share } = useDailyShare(today);

  const progress = useMemo(
    () => (kind === 'score' ? undefined : progressOf(PROGRESS_KEYS[kind], today)),
    [kind, today]
  );

  const [doneBefore] = useState(() => DAILY_KINDS.filter((other) => results[other]));
  // A score can be improved all day. The word and the puzzle are known once they are solved.
  const isOnce = kind !== 'score';
  const wasDone = isOnce && doneBefore.includes(kind);

  const next = challenges.find((other) => other.kind !== kind && !results[other.kind]);

  const shareAction: ResultAction = {
    icon: 'share',
    label: isCopied ? t('daily.shared') : t('daily.share'),
    onClick: share,
  };

  const nextAction: null | ResultAction = next
    ? {
        href: `/daily/${next.kind}/`,
        icon: 'daily',
        label: t('daily.nextGame', { kind: t(`daily.kinds.${next.kind}`) }),
      }
    : null;

  const moreAction: ResultAction = {
    href: `/games/${slug}/`,
    icon: 'restart',
    label: t('daily.playMore'),
  };

  return (
    <GameTemplate
      fixedRun={{
        back: { href: '/daily/', label: t('daily.title') },
        difficulty: 'medium',
        isCelebrated: !next && doneBefore.length < DAILY_KINDS.length,
        isCounted: !wasDone,
        isDaily: !results[kind],
        isOnce,
        isQuiet: wasDone,
        moreActions: isOnce ? [shareAction, nextAction ?? moreAction] : [nextAction ?? shareAction],
        onFinish: ({ outcome, score, shareGrid, shortResult }: GameResult) => {
          if (kind === 'score') saveScore(score ?? 0);
          else
            saveDone(kind, {
              label: shortResult ?? '',
              ...(shareGrid && { share: shareGrid }),
              won: outcome === 'win',
            });
        },
        panel: <DailyToday current={kind} />,
        progress,
        seed,
      }}
      slug={slug}
    />
  );
}

/** The day in the address, for a game of an earlier day. */
const readChosenDay = () => new URLSearchParams(window.location.search).get('day') ?? '';

/** A daily game of an earlier day. It adds no day in a row, and it is not shared as the one of today. */
function ArchiveGame({ dayKey, kind }: DailyTemplateProps & { dayKey: string }) {
  const { t } = useT();
  const { seed, slug } = challengeFor(dayKey, kind);
  const { results } = useDailyResults(dayKey);
  const archive = parseDailyArchive(useStoredText(DAILY_ARCHIVE_KEY));

  const [wasDone] = useState(
    () => kind !== 'score' && (results[kind] ?? archive[dayKey]?.[kind]) !== undefined
  );

  const progress = useMemo(
    () => (kind === 'score' ? undefined : progressOf(`${PROGRESS_KEYS[kind]}-archive`, dayKey)),
    [dayKey, kind]
  );

  return (
    <GameTemplate
      fixedRun={{
        back: { href: '/daily/', label: formatDay(dayKey) },
        difficulty: 'medium',
        isCounted: !wasDone,
        isOnce: kind !== 'score',
        isQuiet: wasDone,
        moreActions: [{ href: '/daily/', icon: 'daily', label: t('daily.otherDay') }],
        onFinish: ({ outcome, score, shareGrid, shortResult }: GameResult) =>
          saveArchiveResult(dayKey, kind, {
            label: kind === 'score' ? String(score ?? 0) : (shortResult ?? ''),
            ...(shareGrid && { share: shareGrid }),
            won: kind === 'score' || outcome === 'win',
          }),
        progress,
        seed,
      }}
      slug={slug}
    />
  );
}

/** One of the three games of the day: the same for everybody, with nothing to choose. */
function DailyTemplate({ kind }: DailyTemplateProps) {
  const { t } = useT();
  const canTellTheDay = useIsInBrowser();
  const chosenDay = useBrowserValue(readChosenDay, '');

  if (!canTellTheDay) {
    return (
      <div className={styles.loading}>
        <Heading as="h1" size="xl">
          {t(`daily.titles.${kind}`)}
        </Heading>

        <Text tone="muted">{t('daily.loading')}</Text>
      </div>
    );
  }

  // Anything else in the address leads to the game of today.
  return isArchiveDay(chosenDay, dayKeyOf(new Date())) ? (
    <ArchiveGame dayKey={chosenDay} kind={kind} />
  ) : (
    <DailyGame kind={kind} />
  );
}

DailyTemplate.displayName = 'DailyTemplate';

export default DailyTemplate;
