'use client';

import classNames from 'classnames';
import { useEffect, useMemo, useRef, useState } from 'react';

import type { GameProps } from '@/types/game';

import ScoreBoard from '@/components/atoms/score-board/score-board';
import StatusLine from '@/components/atoms/status-line/status-line';
import Button from '@/components/molecules/button/button';
import PlayingCard from '@/components/molecules/playing-card/playing-card';
import { useT } from '@/libraries/contexts/i18n-context';
import { useLater } from '@/libraries/hooks/browser/use-later';
import { rankLabel } from '@/libraries/utilities/game/cards';
import { type Card, compareCards } from '@/libraries/utilities/game/cards';
import { compareScores } from '@/libraries/utilities/game/outcome';
import layout from '@/styles/layout.module.scss';

import { chooseCpuCard, deal, HAND_SIZE, sortHand } from './high-card.logic';
import styles from './high-card.module.scss';

interface Played {
  theirs: Card;
  winner: 'cpu' | 'tie' | 'you';
  yours: Card;
}

function HighCard({ difficulty, onFinish }: GameProps) {
  const { t } = useT();
  const later = useLater();
  const initial = useMemo(() => deal(), []);
  const [yourHand, setYourHand] = useState(() => sortHand(initial.you));
  const [cpuHand, setCpuHand] = useState(initial.cpu);
  const [played, setPlayed] = useState<null | Played>(null);
  const [scores, setScores] = useState({ cpu: 0, you: 0 });
  const [round, setRound] = useState(1);
  const nextRef = useRef<HTMLButtonElement>(null);

  const finished = yourHand.length === 0 && played !== null;

  const play = (card: Card) => {
    if (played) return;
    const cpuCard = chooseCpuCard(cpuHand, yourHand, difficulty);
    const result = compareCards(card, cpuCard);
    const winner = result === 'first' ? 'you' : result === 'second' ? 'cpu' : 'tie';
    setPlayed({ theirs: cpuCard, winner, yours: card });
    // Two very quick taps can both arrive before the first card is gone: then the last one counts.
    setYourHand(yourHand.filter((otherCard) => otherCard.id !== card.id));
    setCpuHand(cpuHand.filter((otherCard) => otherCard.id !== cpuCard.id));
    setScores({
      cpu: scores.cpu + (winner === 'cpu' ? 1 : 0),
      you: scores.you + (winner === 'you' ? 1 : 0),
    });
  };

  useEffect(() => {
    if (played) nextRef.current?.focus();
  }, [played]);

  useEffect(() => {
    if (!finished) return;

    return later(() => {
      const outcome = compareScores(scores.you, scores.cpu);
      onFinish({ outcome, summary: t('race.summary', { cpu: scores.cpu, you: scores.you }) });
    }, 1300);
  }, [finished, scores, later, onFinish, t]);

  const next = () => {
    setPlayed(null);
    setRound((previousRound) => previousRound + 1);
  };

  const status = !played
    ? { text: t('play.highCard.choose'), tone: 'neutral' as const }
    : played.winner === 'you'
      ? {
          text: t('play.highCard.youWin', {
            theirs: rankLabel(played.theirs.rank),
            yours: rankLabel(played.yours.rank),
          }),
          tone: 'you' as const,
        }
      : played.winner === 'cpu'
        ? {
            text: t('play.highCard.cpuWins', {
              theirs: rankLabel(played.theirs.rank),
              yours: rankLabel(played.yours.rank),
            }),
            tone: 'cpu' as const,
          }
        : {
            text: t('play.highCard.tie', { rank: rankLabel(played.yours.rank) }),
            tone: 'neutral' as const,
          };

  const describe = (card: Card) =>
    t('play.highCard.cardLabel', {
      rank: rankLabel(card.rank),
      suit: t(`play.highCard.suit.${card.suit}`),
    });

  return (
    <div className={layout.stack}>
      <ScoreBoard
        cpu={{ label: t('common.cpu'), score: scores.cpu }}
        middle={t('race.round', { current: Math.min(round, HAND_SIZE), total: HAND_SIZE })}
        you={{ label: t('common.you'), score: scores.you }}
      />

      <div
        aria-label={t('play.highCard.cpuHand', { count: cpuHand.length })}
        className={styles.cpuHand}
        role="group"
      >
        {cpuHand.map((card) => (
          <PlayingCard className={styles.fan} key={card.id} label={t('play.highCard.faceDown')} />
        ))}
      </div>

      <div aria-live="polite" className={styles.table}>
        <div className={styles.slot}>
          {played ? (
            <PlayingCard
              card={played.theirs}
              className={classNames(styles.dealt, played.winner === 'cpu' && styles.winner)}
              label={describe(played.theirs)}
              size="lg"
            />
          ) : (
            <span className={styles.empty} />
          )}

          <span className={styles.slotLabel}>{t('common.cpu')}</span>
        </div>

        <div className={styles.slot}>
          {played ? (
            <PlayingCard
              card={played.yours}
              className={classNames(styles.dealt, played.winner === 'you' && styles.winner)}
              label={describe(played.yours)}
              size="lg"
            />
          ) : (
            <span className={styles.empty} />
          )}

          <span className={styles.slotLabel}>{t('common.you')}</span>
        </div>
      </div>

      <StatusLine tone={status.tone}>{status.text}</StatusLine>

      <div className={layout.actionSlot}>
        {played && !finished && (
          <Button icon="next" iconAfter onClick={next} ref={nextRef} variant="accent">
            {t('play.highCard.nextRound')}
          </Button>
        )}
      </div>

      <div aria-label={t('play.highCard.yourHand')} className={styles.yourHand} role="group">
        {yourHand.map((card) => (
          <button
            aria-label={t('play.highCard.playLabel', { card: describe(card) })}
            className={styles.pick}
            disabled={Boolean(played)}
            key={card.id}
            onClick={() => play(card)}
            type="button"
          >
            <PlayingCard card={card} label={describe(card)} />
          </button>
        ))}
      </div>
    </div>
  );
}

HighCard.displayName = 'HighCard';

export default HighCard;
