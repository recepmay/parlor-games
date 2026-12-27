'use client';

import classNames from 'classnames';
import { useEffect, useState } from 'react';

import type { GameProps } from '@/types/game';

import ScoreBoard from '@/components/atoms/score-board/score-board';
import StatusLine from '@/components/atoms/status-line/status-line';
import { useT } from '@/libraries/contexts/i18n-context';
import { useLater } from '@/libraries/hooks/browser/use-later';
import { useStopwatch } from '@/libraries/hooks/game/use-stopwatch';
import { formatClock } from '@/libraries/utilities/game/clock';
import layout from '@/styles/layout.module.scss';

import {
  allMatched,
  type Card,
  createDeck,
  pendingCards,
  resolvePair,
  revealCard,
  scoreFor,
  SETUPS,
} from './find-the-pairs.logic';
import styles from './find-the-pairs.module.scss';

const MISMATCH_DELAY_MS = 900;
const FINISH_DELAY_MS = 700;

function FindThePairs({ difficulty, onFinish }: GameProps) {
  const { t } = useT();
  const later = useLater();
  const setup = SETUPS[difficulty];
  const [cards, setCards] = useState<Card[]>(() => createDeck(setup));
  const [moves, setMoves] = useState(0);
  const [mismatches, setMismatches] = useState(0);
  const [started, setStarted] = useState(false);
  const [lastWasMatch, setLastWasMatch] = useState<boolean | null>(null);

  const matches = cards.filter((card) => card.matched).length / 2;
  const finished = allMatched(cards);
  // The clock starts with the first flip and stops when the last pair is found.
  const seconds = useStopwatch(started && !finished);
  const locked = pendingCards(cards).length >= 2;
  const score = scoreFor(matches, mismatches);

  // A revealed pair is judged after a short pause so the player can see both cards.
  useEffect(() => {
    if (!locked) return;

    return later(() => {
      const resolved = resolvePair(cards);
      setCards(resolved.cards);
      setLastWasMatch(resolved.matched);
      if (!resolved.matched) setMismatches((current) => current + 1);
    }, MISMATCH_DELAY_MS);
  }, [cards, locked, later]);

  useEffect(() => {
    if (!finished) return;

    return later(
      () =>
        onFinish({
          outcome: 'win',
          seconds,
          summary: t('play.findThePairs.summary', {
            moves,
            score,
            time: formatClock(seconds),
          }),
        }),
      FINISH_DELAY_MS
    );
  }, [finished, moves, score, seconds, onFinish, later, t]);

  const flip = (id: number) => {
    if (locked || finished) return;
    const next = revealCard(cards, id);
    if (next.every((card, index) => card === cards[index])) return;
    setStarted(true);
    setCards(next);
    setLastWasMatch(null);
    if (pendingCards(next).length === 2) setMoves((current) => current + 1);
  };

  const status = finished
    ? { text: t('play.findThePairs.done', { moves }), tone: 'you' as const }
    : lastWasMatch === true
      ? { text: t('play.findThePairs.match'), tone: 'you' as const }
      : lastWasMatch === false
        ? { text: t('play.findThePairs.noMatch'), tone: 'cpu' as const }
        : { text: t('play.findThePairs.hint', { count: setup.pairs }), tone: 'neutral' as const };

  return (
    <div className={layout.stack}>
      <ScoreBoard
        cpu={{ label: t('play.findThePairs.moves'), neutral: true, score: moves }}
        middle={t('play.findThePairs.time', { time: formatClock(seconds) })}
        you={{ label: t('play.findThePairs.score'), score }}
      />

      <div
        aria-label={t('play.findThePairs.boardLabel')}
        className={styles.board}
        role="group"
        style={{ '--columns': setup.columns } as React.CSSProperties}
      >
        {cards.map((card, index) => {
          const faceUp = card.revealed || card.matched;

          return (
            <button
              aria-label={
                faceUp
                  ? t('play.findThePairs.cardUp', { index: index + 1, symbol: card.symbol })
                  : t('play.findThePairs.cardDown', { index: index + 1 })
              }
              className={classNames(
                styles.card,
                faceUp && styles.faceUp,
                card.matched && styles.matched
              )}
              disabled={card.matched || card.revealed || locked || finished}
              key={card.id}
              onClick={() => flip(card.id)}
              type="button"
            >
              <span aria-hidden="true" className={styles.face}>
                {faceUp ? card.symbol : ''}
              </span>
            </button>
          );
        })}
      </div>

      <StatusLine tone={status.tone}>{status.text}</StatusLine>
    </div>
  );
}

FindThePairs.displayName = 'FindThePairs';

export default FindThePairs;
