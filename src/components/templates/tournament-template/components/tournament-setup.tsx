'use client';

import { type FormEvent, useState } from 'react';

import Heading from '@/components/atoms/heading/heading';
import Select from '@/components/atoms/select/select';
import Text from '@/components/atoms/text/text';
import Button from '@/components/molecules/button/button';
import RosterSettings from '@/components/molecules/roster-settings/roster-settings';
import { useT } from '@/libraries/contexts/i18n-context';
import { PLAYER_NAME_MAX_LENGTH } from '@/libraries/hooks/progress/use-player-names';
import {
  createTournament,
  MAX_TOURNAMENT_PLAYERS,
  MIN_TOURNAMENT_PLAYERS,
  type Tournament,
  TOURNAMENT_GAME_SLUGS,
  type TournamentGameSlug,
} from '@/libraries/utilities/game/tournament';

import styles from '../tournament-template.module.scss';

export interface TournamentSetupProps {
  onStart: (tournament: Tournament) => void;
}

/** Two people with one name could not be told apart, so the later one gets a number. */
function makeUnique(names: readonly string[]): readonly string[] {
  return names.reduce<readonly string[]>((taken, name) => {
    let candidate = name;
    for (let number = 2; taken.includes(candidate); number += 1) candidate = `${name} ${number}`;

    return [...taken, candidate];
  }, []);
}

/** Who takes part, and in which game. */
function TournamentSetup({ onStart }: TournamentSetupProps) {
  const { t } = useT();
  const [count, setCount] = useState(4);
  const [names, setNames] = useState<readonly string[]>([]);
  const [slug, setSlug] = useState<TournamentGameSlug>(TOURNAMENT_GAME_SLUGS[0]);
  const defaultName = (position: number) => t('players.defaultName', { number: position + 1 });

  const rename = (position: number, name: string) =>
    setNames(
      Array.from({ length: MAX_TOURNAMENT_PLAYERS }, (_, index) =>
        index === position ? name.slice(0, PLAYER_NAME_MAX_LENGTH) : (names[index] ?? '')
      )
    );

  const start = (event: FormEvent) => {
    event.preventDefault();

    const typed = Array.from(
      { length: count },
      (_, position) => names[position]?.trim() || defaultName(position)
    );

    onStart(createTournament(slug, makeUnique(typed)));
  };

  return (
    <form className={styles.setup} onSubmit={start}>
      <header className={styles.intro}>
        <Heading as="h1" size="xl">
          {t('tournament.title')}
        </Heading>

        <Text tone="muted">{t('tournament.lead')}</Text>
      </header>

      <Select
        label={t('tournament.gameLabel')}
        onChange={setSlug}
        options={TOURNAMENT_GAME_SLUGS.map((value) => ({
          label: t(`games.${value}.title`),
          value,
        }))}
        value={slug}
      />

      <RosterSettings
        count={count}
        countLabel={t('players.count')}
        isCountEditable
        maximum={MAX_TOURNAMENT_PLAYERS}
        minimum={MIN_TOURNAMENT_PLAYERS}
        nameFieldLabel={(position) => t('players.nameField', { number: position + 1 })}
        nameFor={defaultName}
        names={names}
        namesLabel={t('players.names')}
        onCountChange={setCount}
        onNameChange={rename}
      />

      <Button fullWidth icon="play" size="lg" type="submit" variant="start">
        {t('tournament.start')}
      </Button>
    </form>
  );
}

TournamentSetup.displayName = 'TournamentSetup';

export default TournamentSetup;
