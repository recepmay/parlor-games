'use client';

import classNames from 'classnames';
import { type CSSProperties, useMemo } from 'react';

import { useT } from '@/libraries/contexts/i18n-context';

import type { Deck } from '../symbol-snap.deck';

import { layoutCard } from '../symbol-snap.layout';
import { SYMBOL_COLOURS, symbolFor } from '../symbol-snap.symbols';
import styles from './spot-card.module.scss';

export interface SpotCardProps {
  /** Which card of the deck to show. */
  card: number;
  /** Which of the symbols is shown as the right one. */
  correctSymbol?: null | number;
  deck: Deck;
  /** Hides the symbols from view, for a paused game. */
  hidden?: boolean;
  label: string;
  /** Called with a symbol number when the player picks a symbol on this card. Without it the card is only shown. */
  onPick?: (symbol: number) => void;
  /** Gives each game its own arrangement of the same cards. */
  seed: number;
  size?: 'large' | 'small';
  /** The symbol the player picked, when that was a mistake. */
  wrongSymbol?: null | number;
}

const PERCENT = 100;
const TURNS_PER_CIRCLE = 360;

/** Cards are laid out once for the largest card. The unit is the radius of the card. */
const HALF = 0.5;

/** A round playing card. Symbols are tapped to pick them. */
function SpotCard({
  card,
  correctSymbol = null,
  deck,
  hidden = false,
  label,
  onPick,
  seed,
  size = 'large',
  wrongSymbol = null,
}: SpotCardProps) {
  const { t } = useT();

  const placements = useMemo(
    () => layoutCard(deck.cards[card] ?? [], seed + card * 7919),
    [card, deck, seed]
  );

  const isPlayable = onPick !== undefined && !hidden;
  const names = placements.map((placement) => t(symbolFor(placement.symbol).nameKey));

  return (
    <div
      aria-label={
        isPlayable
          ? label
          : t('play.symbolSnap.cardDescription', { label, symbols: names.join(', ') })
      }
      className={classNames(styles.card, size === 'small' && styles.small, hidden && styles.hidden)}
      role={isPlayable ? 'group' : 'img'}
    >
      {hidden
        ? null
        : placements.map((placement, index) => {
            const Icon = symbolFor(placement.symbol).icon;

            const state =
              placement.symbol === correctSymbol
                ? styles.correct
                : placement.symbol === wrongSymbol
                  ? styles.wrong
                  : undefined;

            const placementStyle = {
              '--symbol-size': `${placement.radius * PERCENT}%`,
              left: `${(HALF + placement.x * HALF) * PERCENT}%`,
              top: `${(HALF + placement.y * HALF) * PERCENT}%`,
            } as CSSProperties;

            const picture = (
              <Icon
                aria-hidden
                className={classNames(
                  styles.icon,
                  styles[`colour${placement.symbol % SYMBOL_COLOURS}`]
                )}
                style={{ transform: `rotate(${placement.rotation % TURNS_PER_CIRCLE}deg)` }}
              />
            );

            return isPlayable ? (
              <button
                aria-label={names[index]}
                className={classNames(styles.symbol, state)}
                key={placement.symbol}
                onClick={() => onPick(placement.symbol)}
                style={placementStyle}
                type="button"
              >
                {picture}
              </button>
            ) : (
              <span
                aria-hidden
                className={classNames(styles.symbol, styles.still, state)}
                key={placement.symbol}
                style={placementStyle}
              >
                {picture}
              </span>
            );
          })}
    </div>
  );
}

SpotCard.displayName = 'SpotCard';

export default SpotCard;
