'use client';

import classNames from 'classnames';
import { type DragEvent, useMemo, useRef, useState } from 'react';

import type { GameProps } from '@/types/game';

import Icon from '@/components/atoms/icon/icon';
import ScoreBoard from '@/components/atoms/score-board/score-board';
import StatusLine from '@/components/atoms/status-line/status-line';
import Button from '@/components/molecules/button/button';
import { useLocalized, useT } from '@/libraries/contexts/i18n-context';
import { focusOnMount } from '@/libraries/utilities/focus';
import { shuffle } from '@/libraries/utilities/random';
import englishContent from '@/locales/en/content/line-up.json';
import layout from '@/styles/layout.module.scss';

import {
  buildChallenges,
  type Challenge,
  correctOrder,
  cpuOrder,
  type Item,
  judge,
  moveItem,
  ROUND_COUNT,
  scoreOrder,
} from './line-up.logic';
import styles from './line-up.module.scss';

/** One entry for every language. Only this game downloads it. */
const CONTENT = { en: englishContent };

interface Played {
  cpu: number;
  you: number;
}

function LineUp({ difficulty, onFinish }: GameProps) {
  const { locale, t } = useT();
  const lineUp = useLocalized(CONTENT);
  const challenges = useMemo(() => buildChallenges(lineUp.sets), [lineUp.sets]);
  const [index, setIndex] = useState(0);
  const [order, setOrder] = useState<string[]>(() =>
    shuffle((challenges[0] as Challenge).items.map((item) => item.id))
  );
  const [played, setPlayed] = useState<null | Played>(null);
  const [totals, setTotals] = useState({ cpu: 0, you: 0 });
  const [dragFrom, setDragFrom] = useState<null | number>(null);
  const [liveMessage, setLiveMessage] = useState('');
  const listRef = useRef<HTMLOListElement>(null);

  const challenge = challenges[index] as Challenge;
  const byId = useMemo(() => new Map(challenge.items.map((item) => [item.id, item])), [challenge]);
  const correct = useMemo(() => correctOrder(challenge), [challenge]);
  const locked = played !== null;

  const prompt = (() => {
    if (challenge.kind === 'westEast') return t('play.lineUp.westEast');
    if (challenge.kind === 'area')
      return challenge.direction === 'asc' ? t('play.lineUp.areaAsc') : t('play.lineUp.areaDesc');
    const set = challenge.set as NonNullable<Challenge['set']>;
    const isYear = set.measure === 'year';
    const dir = isYear
      ? challenge.direction === 'asc'
        ? t('play.lineUp.dir.earliest')
        : t('play.lineUp.dir.latest')
      : challenge.direction === 'asc'
        ? t('play.lineUp.dir.smallest')
        : t('play.lineUp.dir.largest');
    return t('play.lineUp.setPrompt', { dir, set: set.title.toLowerCase() });
  })();

  const valueText = (item: Item): string => {
    if (challenge.kind === 'westEast')
      return item.value < 0
        ? t('play.lineUp.degWest', { deg: Math.abs(Math.round(item.value)) })
        : t('play.lineUp.degEast', { deg: Math.round(item.value) });
    if (challenge.kind === 'area')
      return t('play.lineUp.areaValue', { value: Math.round(item.value).toLocaleString(locale) });
    const set = challenge.set as NonNullable<Challenge['set']>;
    return set.unit === ''
      ? String(item.value)
      : `${item.value.toLocaleString(locale)} ${set.unit}`;
  };

  const move = (from: number, to: number) => {
    if (locked || to < 0 || to >= order.length) return;
    const label = (byId.get(order[from] as string) as Item).label;
    setOrder((previousOrder) => moveItem(previousOrder, from, to));
    setLiveMessage(t('play.lineUp.moved', { item: label, position: to + 1 }));
    // Keep keyboard focus on the moved item's button after React re-renders.
    requestAnimationFrame(() => {
      listRef.current
        ?.querySelectorAll<HTMLElement>('[data-row]')
        [to]?.querySelector<HTMLButtonElement>('button:not(:disabled)')
        ?.focus();
    });
  };

  const check = () => {
    const you = scoreOrder(order, correct);
    const cpu = scoreOrder(cpuOrder(correct, difficulty), correct);
    setPlayed({ cpu, you });
    setTotals((previousTotals) => ({
      cpu: previousTotals.cpu + cpu,
      you: previousTotals.you + you,
    }));
  };

  const next = () => {
    if (index + 1 >= ROUND_COUNT) {
      onFinish({
        outcome: judge(totals.you, totals.cpu),
        summary: t('race.summary', { cpu: totals.cpu, you: totals.you }),
      });
      return;
    }
    const upcoming = challenges[index + 1] as Challenge;
    setIndex(index + 1);
    setOrder(shuffle(upcoming.items.map((item) => item.id)));
    setPlayed(null);
  };

  const onDrop = (event: DragEvent<HTMLLIElement>, to: number) => {
    event.preventDefault();
    if (dragFrom !== null) move(dragFrom, to);
    setDragFrom(null);
  };

  const status = played
    ? {
        text: t('play.lineUp.result', { cpu: played.cpu, total: order.length, you: played.you }),
        tone: (played.you > played.cpu ? 'you' : played.you < played.cpu ? 'cpu' : 'neutral') as
          'cpu' | 'neutral' | 'you',
      }
    : { text: t('play.lineUp.help'), tone: 'neutral' as const };

  return (
    <div className={layout.stack}>
      <ScoreBoard
        cpu={{ label: t('common.cpu'), score: totals.cpu }}
        middle={t('race.round', { current: index + 1, total: ROUND_COUNT })}
        you={{ label: t('common.you'), score: totals.you }}
      />

      <div className={layout.prompt}>
        <h3 className={layout.promptTitle}>{prompt}</h3>
        {challenge.kind === 'westEast' && (
          <div aria-hidden="true" className={styles.compass}>
            <span>{t('play.lineUp.west')}</span>
            <span className={styles.compassLine} />
            <span>{t('play.lineUp.east')}</span>
          </div>
        )}
      </div>

      <ol aria-label={t('play.lineUp.listLabel')} className={styles.list} ref={listRef}>
        {order.map((id, position) => {
          const item = byId.get(id) as Item;
          const right = locked && correct[position] === id;
          const wrong = locked && !right;
          return (
            // Dragging is an extra for pointer users. The move buttons in each row are the keyboard path.
            // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
            <li
              className={classNames(
                styles.row,
                right && styles.right,
                wrong && styles.wrong,
                dragFrom === position && styles.dragging
              )}
              data-row
              draggable={!locked}
              key={id}
              onDragEnd={() => setDragFrom(null)}
              onDragOver={(event) => !locked && event.preventDefault()}
              onDragStart={() => setDragFrom(position)}
              onDrop={(event) => onDrop(event, position)}
            >
              <span aria-hidden="true" className={styles.grip}>
                <Icon name="shuffle" size={18} />
              </span>
              <span className={styles.label}>{item.label}</span>
              {locked && <span className={styles.value}>{valueText(item)}</span>}
              {!locked && (
                <span className={styles.buttons}>
                  <button
                    aria-label={t('play.lineUp.moveUp', { item: item.label })}
                    className={styles.move}
                    disabled={position === 0}
                    onClick={() => move(position, position - 1)}
                    type="button"
                  >
                    <Icon name="up" size={18} />
                  </button>
                  <button
                    aria-label={t('play.lineUp.moveDown', { item: item.label })}
                    className={styles.move}
                    disabled={position === order.length - 1}
                    onClick={() => move(position, position + 1)}
                    type="button"
                  >
                    <Icon name="down" size={18} />
                  </button>
                </span>
              )}
            </li>
          );
        })}
      </ol>
      <p aria-live="polite" className={styles.srOnly}>
        {liveMessage}
      </p>

      <StatusLine tone={status.tone}>{status.text}</StatusLine>

      <div className={layout.actionSlot}>
        {!played ? (
          <Button icon="check" onClick={check} variant="accent">
            {t('play.lineUp.check')}
          </Button>
        ) : (
          <Button icon="next" iconAfter onClick={next} ref={focusOnMount} variant="accent">
            {index + 1 >= ROUND_COUNT ? t('race.seeResult') : t('race.next')}
          </Button>
        )}
      </div>

      {/* Last, so that the button above it stays where it was. */}
      {played && (
        <div className={styles.answer}>
          <p className={styles.answerTitle}>{t('play.lineUp.correctOrder')}</p>
          <ol className={styles.answerList}>
            {correct.map((id) => (
              <li key={id}>{(byId.get(id) as Item).label}</li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}

LineUp.displayName = 'LineUp';

export default LineUp;
