import { isObject, isText } from '@/libraries/utilities/data/type-guards';
import { ACTIVITY_KEY } from '@/libraries/utilities/progress/activity';
import { BEST_TIME_PREFIX } from '@/libraries/utilities/progress/best-times';
import { DAILY_ARCHIVE_KEY } from '@/libraries/utilities/progress/daily-archive';
import { DAILY_DONE_KEY, DAILY_SCORES_KEY } from '@/libraries/utilities/progress/daily-challenge';
import { FAVOURITES_KEY } from '@/libraries/utilities/progress/favourite-games';
import { POINTS_KEY } from '@/libraries/utilities/progress/points';
import { FRIENDS_KEY, PLAYER_ID_KEY } from '@/libraries/utilities/progress/scorecard';
import { STARS_KEY } from '@/libraries/utilities/progress/stars';

/**
 * Brings the results of a device and of an account together. Both are compared with what they last
 * agreed on, the base: what only one side changed is taken over, and what both changed is joined by
 * the rule of its key. So nothing is lost, and nothing is counted twice.
 */
const RECORD_PREFIX = 'bentolino:record:';
const BEST_SCORE_PREFIX = 'bentolino:best:';

/** As many as `activity.ts` and `scorecard.ts` keep. */
const MOST_LATEST = 20;
const MOST_FRIENDS = 30;

/** Texts by storage key. */
export type Entries = Readonly<Record<string, string>>;

type Fields = Readonly<Record<string, unknown>>;

interface Rule {
  /** Whether it also applies when one side did not change, because the other may only go one way. */
  isOneWay?: boolean;
  /** `base` is undefined when a device meets an account for the first time. */
  join: (mine: unknown, theirs: unknown, base: unknown) => unknown;
}

const fieldsOf = (value: unknown): Fields => (isObject(value) ? value : {});
const listOf = (value: unknown): readonly unknown[] => (Array.isArray(value) ? value : []);

const countOf = (value: unknown): number =>
  typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : 0;

/** Joins two sets of fields, one field at a time. */
function joinFields(
  mine: unknown,
  theirs: unknown,
  joinField: (mine: unknown, theirs: unknown, name: string) => unknown
): Fields {
  const [own, other] = [fieldsOf(mine), fieldsOf(theirs)];

  return Object.fromEntries(
    [...new Set([...Object.keys(other), ...Object.keys(own)])]
      .toSorted()
      .map((name) => [name, joinField(own[name], other[name], name)])
  );
}

/** Both sides counted on from the base. Without one the larger count is taken: they may be the same games. */
const joinCount: Rule['join'] = (mine, theirs, base) =>
  base === undefined
    ? Math.max(countOf(mine), countOf(theirs))
    : Math.max(0, countOf(mine) + countOf(theirs) - countOf(base));

/** A field of the base. It counts as nothing when the base is there without the field. */
const baseField = (base: unknown, name: string): unknown =>
  base === undefined ? undefined : (fieldsOf(base)[name] ?? null);

const joinCounts: Rule['join'] = (mine, theirs, base) =>
  joinFields(mine, theirs, (own, other, name) => joinCount(own, other, baseField(base, name)));

const joinHighest = (mine: unknown, theirs: unknown) => Math.max(countOf(mine), countOf(theirs));

const joinLowest: Rule['join'] = (mine, theirs) => {
  const times = [countOf(mine), countOf(theirs)].filter((time) => time > 0);

  return times.length > 0 ? Math.min(...times) : 0;
};

/** What somebody did on this device since the base, taken out of a list that may hold equal lines. */
function addedLines(lines: readonly unknown[], known: readonly unknown[]): readonly unknown[] {
  const rest = known.map((line) => JSON.stringify(line));

  return lines.filter((line) => {
    const place = rest.indexOf(JSON.stringify(line));
    if (place === -1) return true;
    rest.splice(place, 1);

    return false;
  });
}

const dayOf = (value: unknown): string => {
  const { dayKey } = fieldsOf(value);

  return isText(dayKey) ? dayKey : '';
};

const joinActivity: Rule['join'] = (mine, theirs, base) => {
  const [own, other] = [fieldsOf(mine), fieldsOf(theirs)];
  const known = listOf(base === undefined ? other.latest : fieldsOf(base).latest);
  const baseRows = base === undefined ? undefined : fieldsOf(fieldsOf(base).winRows);

  return {
    days: joinFields(own.days, other.days, (day, otherDay, dayKey) =>
      joinCounts(
        { played: 0, won: 0, ...fieldsOf(day) },
        { played: 0, won: 0, ...fieldsOf(otherDay) },
        base === undefined ? undefined : fieldsOf(fieldsOf(fieldsOf(base).days)[dayKey])
      )
    ),
    latest: [...addedLines(listOf(own.latest), known), ...listOf(other.latest)]
      .toSorted((first, second) => dayOf(second).localeCompare(dayOf(first)))
      .slice(0, MOST_LATEST),
    winRows: joinFields(own.winRows, other.winRows, (row, otherRow, slug) => {
      const hasNotChanged =
        row === undefined || JSON.stringify(row) === JSON.stringify(baseRows?.[slug]);

      return {
        best: joinHighest(fieldsOf(row).best, fieldsOf(otherRow).best),
        now: countOf(fieldsOf(hasNotChanged ? otherRow : row).now),
      };
    }),
  };
};

const joinPoints: Rule['join'] = (mine, theirs, base) => {
  const byGame = joinCounts(
    fieldsOf(mine).byGame,
    fieldsOf(theirs).byGame,
    base === undefined ? undefined : fieldsOf(fieldsOf(base).byGame)
  );

  // How often a game paid is only kept for one day, so the later day wins.
  if (dayOf(mine) !== dayOf(theirs)) {
    const later = fieldsOf(dayOf(mine) > dayOf(theirs) ? mine : theirs);

    return { byGame, dayKey: dayOf(later), paidToday: fieldsOf(later.paidToday) };
  }

  const isSameDay = dayOf(base) === dayOf(mine);

  return {
    byGame,
    dayKey: dayOf(mine),
    paidToday: joinCounts(
      fieldsOf(mine).paidToday,
      fieldsOf(theirs).paidToday,
      base === undefined ? undefined : isSameDay ? fieldsOf(fieldsOf(base).paidToday) : {}
    ),
  };
};

/** The first result of a day counts, and that is the one in the account. A score may get better. */
const joinDoneDays: Rule['join'] = (mine, theirs) =>
  joinFields(mine, theirs, (day, otherDay) =>
    joinFields(day, otherDay, (own, other, kind) => {
      if (own === undefined || other === undefined) return own ?? other;
      const isBetter = Number(fieldsOf(own).label) > Number(fieldsOf(other).label);

      return kind === 'score' && isBetter ? own : other;
    })
  );

const joinFavourites: Rule['join'] = (mine, theirs, base) => {
  const [own, other, known] = [listOf(mine), listOf(theirs), listOf(base)];
  const kept = other.filter((slug) => own.includes(slug) || !known.includes(slug));

  return [...kept, ...own.filter((slug) => !other.includes(slug) && !known.includes(slug))];
};

const idOf = (value: unknown): unknown => fieldsOf(value).id;

const joinFriends: Rule['join'] = (mine, theirs, base) => {
  const has = (friends: unknown, id: unknown) =>
    listOf(friends).some((entry) => idOf(entry) === id);

  const newestFirst = [...listOf(mine), ...listOf(theirs)].toSorted((first, second) =>
    dayOf(second).localeCompare(dayOf(first))
  );

  return newestFirst
    .filter(
      (friend, place) => newestFirst.findIndex((other) => idOf(other) === idOf(friend)) === place
    )
    .filter((friend) => {
      const isOnBoth = has(mine, idOf(friend)) && has(theirs, idOf(friend));

      // Only on one side although both knew them: the other side removed them.
      return isOnBoth || !has(base, idOf(friend));
    })
    .slice(0, MOST_FRIENDS);
};

const RULES: Readonly<Record<string, Rule>> = {
  [ACTIVITY_KEY]: { join: joinActivity },
  [DAILY_ARCHIVE_KEY]: { join: joinDoneDays },
  [DAILY_DONE_KEY]: { join: joinDoneDays },
  [DAILY_SCORES_KEY]: {
    isOneWay: true,
    join: (mine, theirs) => joinFields(mine, theirs, joinHighest),
  },
  [FAVOURITES_KEY]: { join: joinFavourites },
  [FRIENDS_KEY]: { join: joinFriends },
  [PLAYER_ID_KEY]: { join: (_, theirs) => theirs },
  [POINTS_KEY]: { join: joinPoints },
  [STARS_KEY]: { isOneWay: true, join: (mine, theirs) => joinFields(mine, theirs, joinHighest) },
};

const RULES_BY_PREFIX: readonly (readonly [string, Rule])[] = [
  [
    RECORD_PREFIX,
    {
      join: (mine, theirs, base) =>
        joinCounts({ draw: 0, lose: 0, win: 0, ...fieldsOf(mine) }, theirs, base),
    },
  ],
  [BEST_SCORE_PREFIX, { isOneWay: true, join: joinHighest }],
  [BEST_TIME_PREFIX, { isOneWay: true, join: joinLowest }],
];

const ruleFor = (key: string): Rule | undefined =>
  RULES[key] ?? RULES_BY_PREFIX.find(([prefix]) => key.startsWith(prefix))?.[1];

/**
 * Whether something belongs to the person, so that it follows them. Colours, sound and games that are
 * not finished belong to the device.
 */
export const isSyncedKey = (key: string): boolean => ruleFor(key) !== undefined;

/** The id of a player is a plain text. Everything else is JSON. */
const isPlainText = (key: string): boolean => key === PLAYER_ID_KEY;

/** `base` is null when the device and the account never agreed on anything yet. */
export function mergeEntries(base: Entries | null, mine: Entries, theirs: Entries): Entries {
  const keys = [...new Set([...Object.keys(theirs), ...Object.keys(mine)])];

  return Object.fromEntries(
    keys.flatMap((key) => {
      const [own, other, known] = [mine[key], theirs[key], base?.[key]];
      if (own === undefined && other === undefined) return [];
      if (own === other) return [[key, own]];

      // Deleted on one side. It only comes back when the other side went on with it.
      if (own === undefined) return other === known ? [] : [[key, other]];
      if (other === undefined) return own === known ? [] : [[key, own]];

      if (!ruleFor(key)?.isOneWay) {
        if (own === known) return [[key, other]];
        if (other === known) return [[key, own]];
      }

      return [[key, joinTexts(key, own, other, base)]];
    }) as [string, string][]
  );
}

function joinTexts(key: string, mine: string, theirs: string, base: Entries | null): string {
  const joined = ruleFor(key)?.join(
    readValue(key, mine),
    readValue(key, theirs),
    // Known, but without this key: then both sides began from nothing.
    base === null ? undefined : (readValue(key, base[key]) ?? null)
  );

  return isPlainText(key) ? String(joined) : JSON.stringify(joined);
}

function readValue(key: string, text: string | undefined): unknown {
  if (text === undefined || isPlainText(key)) return text;

  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}
