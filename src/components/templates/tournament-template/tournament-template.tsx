'use client';

import classNames from 'classnames';
import { useState } from 'react';

import type { GameResult } from '@/types/game';

import Confetti from '@/components/atoms/confetti/confetti';
import Heading from '@/components/atoms/heading/heading';
import Icon from '@/components/atoms/icon/icon';
import Text from '@/components/atoms/text/text';
import Button from '@/components/molecules/button/button';
import GameTemplate from '@/components/templates/game-template/game-template';
import { useT } from '@/libraries/contexts/i18n-context';
import { useIsInBrowser } from '@/libraries/hooks/browser/use-browser-value';
import {
  championOf,
  keepTournament,
  nextMatch,
  readTournament,
  type Tournament,
  winMatch,
} from '@/libraries/utilities/game/tournament';

import Bracket from './components/bracket';
import TournamentSetup from './components/tournament-setup';
import styles from './tournament-template.module.scss';

interface TournamentMatchProps {
  names: readonly [string, string];
  onDone: () => void;
  onWinner: (name: string) => void;
  slug: Tournament['slug'];
}

function RunningTournament({ onEnd, start }: { onEnd: () => void; start: Tournament }) {
  const { t } = useT();
  const [tournament, setTournament] = useState(start);

  // The match on screen stays there after it was decided, until somebody goes on.
  const [shown, setShown] = useState<null | {
    names: readonly [string, string];
    place: NonNullable<ReturnType<typeof nextMatch>>;
  }>(null);

  const place = nextMatch(tournament);
  const upcoming = place && tournament.rounds[place.round]?.[place.match];
  const champion = championOf(tournament);

  if (shown) {
    return (
      <TournamentMatch
        names={shown.names}
        onDone={() => {
          setShown(null);
          window.scrollTo({ top: 0 });
        }}
        onWinner={(name) => {
          const next = winMatch(tournament, shown.place, name);
          setTournament(next);
          keepTournament(next);
        }}
        slug={tournament.slug}
      />
    );
  }

  const play = () => {
    if (!place || !upcoming?.first || !upcoming.second) return;
    setShown({ names: [upcoming.first, upcoming.second], place });
    window.scrollTo({ top: 0 });
  };

  return (
    <div className={styles.root}>
      <header className={styles.intro}>
        <Heading as="h1" size="xl">
          {t('tournament.title')}
        </Heading>

        <Text tone="muted">{t(`games.${tournament.slug}.title`)}</Text>
      </header>

      <div className={styles.banner}>
        {champion ? (
          <>
            <p className={styles.bannerText}>
              <Icon className={styles.trophy} name="trophy" size={28} />

              {t('tournament.champion', { name: champion })}
            </p>

            <Button icon="restart" onClick={onEnd} variant="restart">
              {t('tournament.again')}
            </Button>
          </>
        ) : (
          <>
            <p className={styles.bannerText}>
              {t('tournament.nextMatch', {
                first: upcoming?.first ?? '',
                second: upcoming?.second ?? '',
              })}
            </p>

            <Button icon="play" onClick={play} variant="start">
              {t('tournament.play')}
            </Button>
          </>
        )}
      </div>

      <Bracket next={place} rounds={tournament.rounds} />

      {!champion && (
        <Button className={styles.stop} onClick={onEnd} size="sm" variant="ghost">
          {t('tournament.stop')}
        </Button>
      )}

      {champion && <Confetti />}
    </div>
  );
}

/** One match. A draw does not decide anything, so then it is played again. */
function TournamentMatch({ names, onDone, onWinner, slug }: TournamentMatchProps) {
  const { t } = useT();
  const [winner, setWinner] = useState<null | string>(null);
  const [first, second] = names;

  const winnerOf = ({ outcome }: GameResult) =>
    outcome === 'draw' ? null : outcome === 'win' ? first : second;

  return (
    <GameTemplate
      fixedRun={{
        back: { href: '/tournament/', label: t('tournament.title'), onLeave: onDone },
        difficulty: 'medium',
        isCounted: false,
        isOnce: winner !== null,
        judge: (result) => {
          const name = winnerOf(result);

          return {
            ...result,
            headline: name ? t('tournament.matchWon', { name }) : t('tournament.matchDrawn'),
          };
        },
        match: {
          roster: [
            { id: 'seat-1', kind: 'human', name: first, tone: 'you' },
            { id: 'seat-2', kind: 'human', name: second, tone: 'cpu' },
          ],
        },
        moreActions: winner
          ? [{ icon: 'next', label: t('tournament.toBracket'), onClick: onDone }]
          : [],
        onFinish: (result) => {
          const name = winnerOf(result);
          setWinner(name);
          if (name) onWinner(name);
        },
      }}
      slug={slug}
    />
  );
}

function TournamentPage() {
  const [tournament, setTournament] = useState(readTournament);

  const change = (next: null | Tournament) => {
    keepTournament(next);
    setTournament(next);
  };

  return tournament ? (
    <RunningTournament onEnd={() => change(null)} start={tournament} />
  ) : (
    <TournamentSetup onStart={change} />
  );
}

/** A knock-out tournament for three to eight people who share one device. */
function TournamentTemplate() {
  const { t } = useT();
  const canReadTournament = useIsInBrowser();
  if (canReadTournament) return <TournamentPage />;

  return (
    <div className={classNames(styles.setup, styles.space)}>
      <header className={styles.intro}>
        <Heading as="h1" size="xl">
          {t('tournament.title')}
        </Heading>

        <Text tone="muted">{t('tournament.lead')}</Text>
      </header>
    </div>
  );
}

TournamentTemplate.displayName = 'TournamentTemplate';

export default TournamentTemplate;
