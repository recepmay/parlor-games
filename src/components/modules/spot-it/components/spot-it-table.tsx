'use client';

import { useT } from '@/libraries/contexts/i18n-context';

import SpotCard from '../spot-card';
import { interactiveOwners, type Owner, type SpotItState, topOf } from '../spot-it.logic';
import styles from '../spot-it.module.scss';

export interface SpotItTableProps {
  game: SpotItState;
  /** Hides the cards, so that a pause gives no extra time to look. */
  isPaused: boolean;
  onPick: (owner: Owner, symbol: number) => void;
  playerName: (index: number) => string;
}

/** The cards on the table: the one in the middle, and the top cards of the players. */
function SpotItTable({ game, isPaused, onPick, playerName }: SpotItTableProps) {
  const { t } = useT();
  const seed = game.layoutSeed;
  const feedback = game.feedback;
  const owners = new Set<Owner>(interactiveOwners(game));
  // Cards are shown as they were when the turn was played while the result is on show.
  const shownCentre = feedback ? feedback.centre : game.centre;
  const shownTop = (index: number): null | number =>
    feedback
      ? (feedback.tops[index] ?? null)
      : topOf(game.players[index] as SpotItState['players'][number]);
  // The turn has already passed on while the result of the last one is on show.
  const shownPlayer = feedback?.player ?? game.current;
  const highlight = (owner: Owner) =>
    feedback && feedback.pair.includes(owner) ? feedback.correctSymbol : null;
  const mistake = (owner: Owner) =>
    feedback && feedback.outcome === 'miss' && feedback.pickedOwner === owner
      ? feedback.pickedSymbol
      : null;
  const cardFor = (owner: Owner, card: null | number, label: string, size: 'large' | 'small') =>
    card === null ? null : (
      <div className={styles.seat} key={String(owner)}>
        <SpotCard
          card={card}
          correctSymbol={highlight(owner)}
          deck={game.deck}
          hidden={isPaused}
          label={label}
          onPick={owners.has(owner) ? (symbol) => onPick(owner, symbol) : undefined}
          seed={seed}
          size={size}
          wrongSymbol={mistake(owner)}
        />
      </div>
    );

  return (
    <div className={styles.table}>
      {game.mode === 'hotPotato' ? (
        <div className={styles.row}>
          {game.players.map((_, index) =>
            cardFor(
              index,
              shownTop(index),
              t('play.spotIt.playerCard', { name: playerName(index) }),
              'large'
            )
          )}
        </div>
      ) : null}

      {game.mode === 'classic' || game.mode === 'tower' || game.mode === 'well' ? (
        <>
          {cardFor('centre', shownCentre, t('play.spotIt.centreCard'), 'large')}
          <div className={styles.row}>
            {game.players.map((_, index) =>
              index === shownPlayer || game.mode !== 'classic'
                ? cardFor(
                    index,
                    shownTop(index),
                    t('play.spotIt.playerCard', { name: playerName(index) }),
                    'large'
                  )
                : null
            )}
          </div>
        </>
      ) : null}

      {game.mode === 'poisonedGift' ? (
        <>
          {cardFor('centre', shownCentre, t('play.spotIt.giftCard'), 'large')}
          <div className={styles.row}>
            {game.players.map((_, index) =>
              index === shownPlayer
                ? null
                : cardFor(
                    index,
                    shownTop(index),
                    t('play.spotIt.playerCard', { name: playerName(index) }),
                    'small'
                  )
            )}
          </div>
        </>
      ) : null}
    </div>
  );
}

SpotItTable.displayName = 'SpotItTable';

export default SpotItTable;
