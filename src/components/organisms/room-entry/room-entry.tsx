'use client';

import { type FormEvent, useId, useState } from 'react';

import Heading from '@/components/atoms/heading/heading';
import Select, { type SelectOption } from '@/components/atoms/select/select';
import TextField from '@/components/atoms/text-field/text-field';
import Text from '@/components/atoms/text/text';
import ButtonLink from '@/components/molecules/button-link/button-link';
import Button from '@/components/molecules/button/button';
import { useT } from '@/libraries/contexts/i18n-context';
import { parseInvite } from '@/libraries/utilities/online/room-link';
import { MAX_NAME_LENGTH } from '@/libraries/utilities/online/room-protocol';

import styles from './room-entry.module.scss';

/** The value of the quick match choice that means "any game". */
export const ANY_GAME_VALUE = 'any';

export interface RoomEntryProps {
  /** The games a quick match can look for. The first is "any game". */
  gameOptions: readonly SelectOption<string>[];
  /** A code taken from the address the person arrived by, offered ready to join. */
  inviteCode: null | string;
  name: string;
  onCreate: () => void;
  onFindOpponent: (gameSlug: null | string) => void;
  onJoin: (code: string) => void;
  onNameChange: (name: string) => void;
  /** The game to look for first, when the person came from a game's page. */
  preferredGame: string;
}

/**
 * Where online play starts: find somebody now, or play with friends. Somebody who arrives by an
 * invite link sees only the invitation, because joining it is what they came to do.
 */
function RoomEntry({
  gameOptions,
  inviteCode,
  name,
  onCreate,
  onFindOpponent,
  onJoin,
  onNameChange,
  preferredGame,
}: RoomEntryProps) {
  const { t } = useT();
  const codeErrorId = useId();
  const [typedCode, setTypedCode] = useState('');
  const [isCodeRefused, setIsCodeRefused] = useState(false);
  const [chosenGame, setChosenGame] = useState(preferredGame);
  const [isInviteDeclined, setIsInviteDeclined] = useState(false);

  // The code is judged when it is sent, so nobody is told off halfway through typing it.
  const submitCode = (event: FormEvent) => {
    event.preventDefault();
    const code = parseInvite(typedCode);
    setIsCodeRefused(code === null);
    if (code) onJoin(code);
  };

  const nameField = (
    <TextField
      autoComplete="nickname"
      label={t('room.nameLabel')}
      maxLength={MAX_NAME_LENGTH}
      onChange={onNameChange}
      placeholder={t('room.namePlaceholder')}
      value={name}
    />
  );

  if (inviteCode && !isInviteDeclined) {
    return (
      <div className={styles.invitation}>
        <Heading as="h1" size="xl">
          {t('room.invitedTitle')}
        </Heading>

        <p
          aria-label={`${t('room.codeLabel')}: ${[...inviteCode].join(' ')}`}
          className={styles.invitedCode}
        >
          {inviteCode}
        </p>

        {nameField}

        <Button fullWidth onClick={() => onJoin(inviteCode)} size="lg" variant="start">
          {t('room.joinInvited')}
        </Button>

        <Button onClick={() => setIsInviteDeclined(true)} size="sm" variant="ghost">
          {t('room.otherWays')}
        </Button>
      </div>
    );
  }

  return (
    <div className={styles.root}>
      <header className={styles.header}>
        <div className={styles.intro}>
          <Heading as="h1" size="xl">
            {t('room.title')}
          </Heading>

          <Text tone="muted">{t('room.entryText')}</Text>
        </div>

        {nameField}
      </header>

      <div className={styles.cards}>
        <section aria-labelledby="room-quick" className={styles.card}>
          <div className={styles.cardText}>
            <Heading as="h2" id="room-quick" size="lg">
              {t('room.quickTitle')}
            </Heading>

            <Text tone="muted">{t('room.quickText')}</Text>
          </div>

          <Select
            label={t('room.quickGame')}
            labelHidden
            onChange={setChosenGame}
            options={gameOptions}
            value={chosenGame}
          />

          <Button
            fullWidth
            onClick={() => onFindOpponent(chosenGame === ANY_GAME_VALUE ? null : chosenGame)}
            variant="start"
          >
            {t('room.quickAction')}
          </Button>
        </section>

        <section aria-labelledby="room-friends" className={styles.card}>
          <div className={styles.cardText}>
            <Heading as="h2" id="room-friends" size="lg">
              {t('room.friendsTitle')}
            </Heading>

            <Text tone="muted">{t('room.friendsText')}</Text>
          </div>

          <form className={styles.joinRow} noValidate onSubmit={submitCode}>
            <TextField
              aria-describedby={isCodeRefused ? codeErrorId : undefined}
              autoCapitalize="characters"
              autoComplete="off"
              hideLabel
              invalid={isCodeRefused}
              label={t('room.codeField')}
              onChange={(code) => {
                setTypedCode(code);
                setIsCodeRefused(false);
              }}
              placeholder={t('room.codePlaceholder')}
              spellCheck={false}
              value={typedCode}
            />

            <Button type="submit" variant="secondary">
              {t('room.join')}
            </Button>
          </form>

          {isCodeRefused && (
            <p className={styles.codeError} id={codeErrorId} role="alert">
              {t('room.codeInvalid')}
            </p>
          )}

          <Button fullWidth onClick={onCreate} variant="primary">
            {t('room.create')}
          </Button>
        </section>
      </div>

      <div className={styles.cards}>
        <section aria-labelledby="room-turns" className={styles.card}>
          <div className={styles.cardText}>
            <Heading as="h2" id="room-turns" size="lg">
              {t('turns.title')}
            </Heading>

            <Text tone="muted">{t('turns.lead')}</Text>
          </div>

          <ButtonLink fullWidth href="/turns/" variant="secondary">
            {t('turns.open')}
          </ButtonLink>
        </section>

        <section aria-labelledby="room-tournament" className={styles.card}>
          <div className={styles.cardText}>
            <Heading as="h2" id="room-tournament" size="lg">
              {t('tournament.title')}
            </Heading>

            <Text tone="muted">{t('tournament.lead')}</Text>
          </div>

          <ButtonLink fullWidth href="/tournament/" variant="secondary">
            {t('tournament.setUp')}
          </ButtonLink>
        </section>
      </div>
    </div>
  );
}

RoomEntry.displayName = 'RoomEntry';

export default RoomEntry;
