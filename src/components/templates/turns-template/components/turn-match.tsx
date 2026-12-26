'use client';

import { useState } from 'react';

import type { Roster } from '@/types/players';

import Button from '@/components/molecules/button/button';
import GameTemplate from '@/components/templates/game-template/game-template';
import { addressOf } from '@/libraries/constants/site-address';
import { useT } from '@/libraries/contexts/i18n-context';
import { TurnListenerContext } from '@/libraries/contexts/turn-listener-context';
import { useShareText } from '@/libraries/hooks/browser/use-share-text';
import { useLinkMatch } from '@/libraries/hooks/online/use-link-match';
import {
  hasMoveToSend,
  linkMatchPath,
  type OwnLinkMatch,
  type SeatNumber,
} from '@/libraries/utilities/online/link-match';

import styles from '../turns-template.module.scss';

/** The match itself, with the link to send below the board. */
function TurnMatch({ onLeave, opened }: { onLeave: () => void; opened: OwnLinkMatch }) {
  const { t } = useT();
  const { isCopied, share } = useShareText();
  const { finish, match, online, setTurn } = useLinkMatch(opened);
  const { hasTurn, isOver, moves, names, seat, slug } = match;
  const otherSeat = seat === 1 ? 2 : 1;

  const nameOf = (someSeat: SeatNumber) =>
    names[someSeat - 1] || (someSeat === seat ? t('common.you') : t('turns.friend'));

  const otherName = nameOf(otherSeat);
  const hasMoved = hasMoveToSend(match);
  const canSend = hasMoved && !hasTurn;

  const [roster] = useState<Roster>(() => [
    { id: 'seat-1', kind: 'human', name: nameOf(1), tone: 'you' },
    { id: 'seat-2', kind: 'human', name: nameOf(2), tone: 'cpu' },
  ]);

  const send = () => {
    const text = t(isOver ? 'turns.shareOver' : 'turns.shareText', {
      game: t(`games.${slug}.title`),
    });

    void share(text, addressOf(linkMatchPath(match, otherSeat)));
  };

  const hint = (() => {
    if (isOver) return t(hasMoved ? 'turns.overSendHint' : 'turns.overHint');
    if (moves.length === 0) return t('turns.firstHint');
    if (hasTurn) return t('turns.playHint', { name: otherName });
    if (!hasMoved) return t('turns.goesOnHint', { name: otherName });

    return names[otherSeat - 1]
      ? t('turns.sendHint', { name: otherName })
      : t('turns.sendHintFriend');
  })();

  const sendLabel = isCopied ? t('turns.copied') : t('turns.send');

  return (
    <TurnListenerContext value={setTurn}>
      <GameTemplate
        fixedRun={{
          back: { href: '/turns/', label: t('turns.title'), onLeave },
          difficulty: 'medium',
          isCounted: false,
          isOnce: true,
          match: { online, roster },
          moreActions: canSend ? [{ icon: 'send', label: sendLabel, onClick: send }] : [],
          onFinish: finish,
          underBoard: (
            <div className={styles.sendRow}>
              <p role="status">{hint}</p>

              {isOver && !hasMoved ? (
                <Button onClick={onLeave} variant="secondary">
                  {t('turns.newMatch')}
                </Button>
              ) : (
                <Button disabled={!canSend} icon="send" onClick={send} variant="primary">
                  {sendLabel}
                </Button>
              )}
            </div>
          ),
        }}
        slug={slug}
      />
    </TurnListenerContext>
  );
}

TurnMatch.displayName = 'TurnMatch';

export default TurnMatch;
