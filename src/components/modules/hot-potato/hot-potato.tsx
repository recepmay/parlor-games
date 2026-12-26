'use client';

import classNames from 'classnames';
import { useMemo, useState } from 'react';

import type { GameProps, GameResult } from '@/types/game';

import ScoreBoard from '@/components/atoms/score-board/score-board';
import StatusLine from '@/components/atoms/status-line/status-line';
import Button from '@/components/molecules/button/button';
import { useT } from '@/libraries/contexts/i18n-context';
import { useWindowKey } from '@/libraries/hooks/browser/use-window-key';
import { useGameLoop } from '@/libraries/hooks/game/use-game-loop';
import { useMatchResult } from '@/libraries/hooks/game/use-match-result';
import { useSideNames } from '@/libraries/hooks/game/use-side-names';
import { focusOnMount } from '@/libraries/utilities/browser/focus';
import { outcomeOf, type Player, PLAYERS } from '@/libraries/utilities/game/two-player';
import layout from '@/styles/layout.module.scss';

import {
  advance,
  burnedShare,
  createMatch,
  nextRound,
  pass,
  type PotatoState,
  ROUNDS,
  roundsWon,
  startRound,
  winnerOf,
} from './hot-potato.logic';
import styles from './hot-potato.module.scss';

const PASS_KEYS: Record<string, Player> = { a: 1, A: 1, l: 2, L: 2 };
const SLOWEST_TICK_SECONDS = 1.1;
const FASTEST_TICK_SECONDS = 0.18;

function HotPotato({ onFinish, players }: GameProps) {
  const { t } = useT();
  const [match, setMatch] = useState<PotatoState>(createMatch);
  const names = useSideNames({ isAgainstCpu: false, players });
  const isRunning = match.phase === 'running';

  useGameLoop((deltaMs) => setMatch((current) => advance(current, deltaMs)), isRunning);

  useWindowKey(
    'keydown',
    (event) => {
      const player = PASS_KEYS[event.key];
      if (player === undefined || event.repeat) return;
      event.preventDefault();
      setMatch((current) => pass(current, player));
    },
    { enabled: isRunning }
  );

  const result = useMemo<GameResult | null>(() => {
    if (match.phase !== 'finished') return null;
    const winner = winnerOf(match);

    return {
      headline: winner ? t('play.hotPotato.winnerHeadline', { name: names[winner] }) : undefined,
      outcome: outcomeOf(winner),
      summary: t('play.hotPotato.finalScore', {
        first: roundsWon(match, 1),
        second: roundsWon(match, 2),
      }),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the names of this moment, also when they change later
  }, [match, t]);

  useMatchResult(result, onFinish);

  // The potato ticks faster as the fuse burns down. The pulse is the only hint of how long is left.
  const tickSeconds =
    SLOWEST_TICK_SECONDS - (SLOWEST_TICK_SECONDS - FASTEST_TICK_SECONDS) * burnedShare(match);

  const lastLoser = match.losers.at(-1);

  const status = (() => {
    if (match.phase === 'ready') {
      return {
        text: t('play.hotPotato.statusReady', { name: names[match.round % 2 === 1 ? 1 : 2] }),
        tone: 'neutral' as const,
      };
    }

    if (match.phase === 'running') {
      return {
        text: t('play.hotPotato.statusRunning', { name: names[match.holder] }),
        tone: match.holder === 1 ? ('you' as const) : ('cpu' as const),
      };
    }

    if (match.phase === 'boom' && lastLoser) {
      return {
        text: t('play.hotPotato.statusBoom', { name: names[lastLoser] }),
        tone: 'danger' as const,
      };
    }

    const winner = winnerOf(match);

    return {
      text: winner
        ? t('play.hotPotato.statusWinner', { name: names[winner] })
        : t('play.hotPotato.statusDraw'),
      tone: 'success' as const,
    };
  })();

  const potatoLabel =
    match.phase === 'boom'
      ? t('play.hotPotato.potatoBoom')
      : t('play.hotPotato.potatoHeldBy', { name: names[match.holder] });

  return (
    <div className={layout.stack}>
      <ScoreBoard
        cpu={{
          active: isRunning && match.holder === 2,
          label: names[2],
          score: roundsWon(match, 2),
        }}
        middle={t('play.hotPotato.roundOf', {
          round: Math.min(match.round, ROUNDS),
          total: ROUNDS,
        })}
        you={{
          active: isRunning && match.holder === 1,
          label: names[1],
          score: roundsWon(match, 1),
        }}
      />

      <div
        aria-label={potatoLabel}
        className={classNames(
          styles.stage,
          isRunning && styles.ticking,
          match.phase === 'boom' && styles.boom,
          match.holder === 1 ? styles.holderFirst : styles.holderSecond
        )}
        role="group"
        style={{ '--tick-seconds': `${tickSeconds}s` } as React.CSSProperties}
      >
        <span aria-hidden="true" className={styles.potato}>
          {match.phase === 'boom' ? '💥' : '🥔'}
        </span>

        <span className={styles.holder}>
          {match.phase === 'ready' ? t('play.hotPotato.ready') : potatoLabel}
        </span>
      </div>

      <StatusLine tone={status.tone}>{status.text}</StatusLine>

      <div className={layout.actionSlot}>
        {match.phase === 'ready' && (
          <Button
            icon="play"
            onClick={() => setMatch((current) => startRound(current, Math.random()))}
            ref={focusOnMount}
            size="lg"
            variant="start"
          >
            {t('play.hotPotato.startRound', { round: match.round })}
          </Button>
        )}

        {match.phase === 'boom' && (
          <Button
            icon="next"
            onClick={() => setMatch((current) => nextRound(current))}
            ref={focusOnMount}
            variant="accent"
          >
            {match.round >= ROUNDS ? t('play.hotPotato.seeResult') : t('play.hotPotato.nextRound')}
          </Button>
        )}
      </div>

      <div className={styles.passButtons}>
        {PLAYERS.map((player) => (
          <Button
            className={player === 1 ? styles.passFirst : styles.passSecond}
            disabled={!isRunning || match.holder !== player}
            key={player}
            onClick={() => setMatch((current) => pass(current, player))}
            size="lg"
            variant={player === 1 ? 'primary' : 'secondary'}
          >
            {t('play.hotPotato.pass', { key: player === 1 ? 'A' : 'L', name: names[player] })}
          </Button>
        ))}
      </div>
    </div>
  );
}

HotPotato.displayName = 'HotPotato';

export default HotPotato;
