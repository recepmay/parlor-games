'use client';

import { useId, useState } from 'react';

import Heading from '@/components/atoms/heading/heading';
import Icon from '@/components/atoms/icon/icon';
import Select, { type SelectOption } from '@/components/atoms/select/select';
import TextField from '@/components/atoms/text-field/text-field';
import Text from '@/components/atoms/text/text';
import Button from '@/components/molecules/button/button';
import { useT } from '@/libraries/contexts/i18n-context';
import { parseRoomCode } from '@/libraries/utilities/room-code';
import { MAX_NAME_LENGTH } from '@/libraries/utilities/room-protocol';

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
 * Where online play starts. Three ways in, each its own card: find an opponent now, make a room
 * for friends, or enter a friend's code. Somebody who arrives by an invite link sees only the
 * invitation, with the other ways below it.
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
  const codeHintId = useId();
  const [typedCode, setTypedCode] = useState('');
  const [chosenGame, setChosenGame] = useState(preferredGame);
  const parsedCode = parseRoomCode(typedCode);
  const hasTypedInvalidCode = typedCode.length > 0 && parsedCode === null;

  const nameField = (
    <TextField
      autoComplete="nickname"
      label={t('room.nameLabel')}
      maxLength={MAX_NAME_LENGTH}
      onChange={onNameChange}
      placeholder={t('room.namePlaceholder')}
      value={name}
      width="fill"
    />
  );

  const invitation = inviteCode && (
    <section aria-labelledby="room-invited" className={styles.invitation}>
      <Heading as="h2" id="room-invited" size="lg">
        {t('room.invitedTitle')}
      </Heading>
      <p
        aria-label={`${t('room.codeLabel')}: ${[...inviteCode].join(' ')}`}
        className={styles.invitedCode}
      >
        {inviteCode}
      </p>
      <Button fullWidth icon="next" iconAfter onClick={() => onJoin(inviteCode)} variant="start">
        {t('room.joinInvited')}
      </Button>
    </section>
  );

  return (
    <div className={styles.root}>
      <header className={styles.header}>
        <Heading as="h1" size="xl">
          {t('room.title')}
        </Heading>
        <Text size="lg" tone="muted">
          {t('room.lead')}
        </Text>
      </header>
      {nameField}
      {invitation}
      <section aria-labelledby="room-quick" className={styles.hero}>
        <div className={styles.optionHeading}>
          <Icon name="shuffle" size={28} />
          <Heading as="h2" id="room-quick" size="lg">
            {t('room.quickTitle')}
          </Heading>
        </div>
        <Text tone="muted">{t('room.quickText')}</Text>
        <Select
          label={t('room.quickGame')}
          onChange={setChosenGame}
          options={gameOptions}
          value={chosenGame}
        />
        <Button
          fullWidth
          icon="mode-online"
          onClick={() => onFindOpponent(chosenGame === ANY_GAME_VALUE ? null : chosenGame)}
          variant="start"
        >
          {t('room.quickAction')}
        </Button>
      </section>
      <div className={styles.tiles}>
        <section aria-labelledby="room-create" className={styles.option}>
          <div className={styles.optionHeading}>
            <Icon name="copy" size={24} />
            <Heading as="h2" id="room-create" size="md">
              {t('room.createTitle')}
            </Heading>
          </div>
          <Text tone="muted">{t('room.createText')}</Text>
          <Button fullWidth icon="mode-online" onClick={onCreate} variant="accent">
            {t('room.create')}
          </Button>
        </section>
        <section aria-labelledby="room-join" className={styles.option}>
          <div className={styles.optionHeading}>
            <Icon name="next" size={24} />
            <Heading as="h2" id="room-join" size="md">
              {t('room.joinTitle')}
            </Heading>
          </div>
          <form
            className={styles.joinRow}
            onSubmit={(event) => {
              event.preventDefault();
              if (parsedCode) onJoin(parsedCode);
            }}
          >
            <TextField
              aria-describedby={codeHintId}
              autoCapitalize="characters"
              autoComplete="off"
              invalid={hasTypedInvalidCode}
              label={t('room.codeField')}
              maxLength={MAX_NAME_LENGTH}
              onChange={setTypedCode}
              placeholder={t('room.codePlaceholder')}
              size="large"
              spellCheck={false}
              value={typedCode}
              width="fill"
            />
            <Button
              disabled={parsedCode === null}
              icon="next"
              iconAfter
              type="submit"
              variant="secondary"
            >
              {t('room.join')}
            </Button>
          </form>
          <p className={styles.codeHint} id={codeHintId}>
            {hasTypedInvalidCode ? t('room.codeInvalid') : t('room.codeHint')}
          </p>
        </section>
      </div>
    </div>
  );
}

RoomEntry.displayName = 'RoomEntry';

export default RoomEntry;
