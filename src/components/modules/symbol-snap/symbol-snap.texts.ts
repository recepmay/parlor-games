import type { useT } from '@/libraries/contexts/i18n-context';
import type { GameResult } from '@/types/game';

import {
  accuracyOf,
  type GameMode,
  SOLO_CLASSIC_GOAL,
  type SymbolSnapState,
} from './symbol-snap.logic';

type Translate = ReturnType<typeof useT>['t'];

/** What a way of playing is called. */
export function modeName(mode: GameMode, t: Translate): string {
  switch (mode) {
    case 'classic':
      return t('play.symbolSnap.classicName');
    case 'emptyHand':
      return t('play.symbolSnap.emptyHandName');
    case 'passItOn':
      return t('play.symbolSnap.passItOnName');
    case 'pile':
      return t('play.symbolSnap.pileName');
    case 'unwantedCard':
      return t('play.symbolSnap.unwantedCardName');
  }
}

/** The rules of a way of playing in one sentence. */
export function modeRules(mode: GameMode, t: Translate): string {
  switch (mode) {
    case 'classic':
      return t('play.symbolSnap.classicRules');
    case 'emptyHand':
      return t('play.symbolSnap.emptyHandRules');
    case 'passItOn':
      return t('play.symbolSnap.passItOnRules');
    case 'pile':
      return t('play.symbolSnap.pileRules');
    case 'unwantedCard':
      return t('play.symbolSnap.unwantedCardRules');
  }
}

/** What just happened, or what the player should do now. */
export function statusFor(
  game: SymbolSnapState,
  t: Translate,
  playerName: (index: number) => string
) {
  const feedback = game.feedback;

  if (feedback) {
    const name = playerName(feedback.player);
    if (feedback.outcome === 'match')
      return { text: t('play.symbolSnap.matched', { name }), tone: 'success' as const };
    if (feedback.outcome === 'timeout')
      return { text: t('play.symbolSnap.timedOut', { name }), tone: 'danger' as const };

    return { text: t('play.symbolSnap.missed', { name }), tone: 'danger' as const };
  }

  switch (game.mode) {
    case 'classic':
      return {
        text: t('play.symbolSnap.promptClassic', { name: playerName(game.current) }),
        tone: 'neutral' as const,
      };
    case 'passItOn':
      return {
        text: t('play.symbolSnap.promptPassItOn', { name: playerName(game.current) }),
        tone: 'neutral' as const,
      };
    case 'unwantedCard':
      return {
        text: t('play.symbolSnap.promptUnwantedCard', { name: playerName(game.current) }),
        tone: 'neutral' as const,
      };
    default:
      return {
        text: t('play.symbolSnap.promptStack', { name: playerName(game.current) }),
        tone: 'neutral' as const,
      };
  }
}

/** The result of a finished game, for one person alone or for several around one device. */
export function summarise(
  game: SymbolSnapState,
  t: Translate,
  playerName: (index: number) => string
): GameResult {
  if (game.players.length === 1) {
    const player = game.players[0] as SymbolSnapState['players'][number];

    if (game.mode === 'classic') {
      return {
        headline: t('play.symbolSnap.soloClassicHeadline'),
        outcome: player.score >= SOLO_CLASSIC_GOAL ? 'win' : 'lose',
        summary: t('play.symbolSnap.soloClassicSummary', {
          accuracy: accuracyOf(player),
          score: player.score,
          streak: player.bestStreak,
        }),
      };
    }

    const cleared = game.winners.length > 0;

    return {
      headline: cleared
        ? t('play.symbolSnap.soloClearedHeadline')
        : t('play.symbolSnap.soloTimeUpHeadline'),
      outcome: cleared ? 'win' : 'lose',
      summary: t('play.symbolSnap.soloStackSummary', { cards: player.stack.length }),
    };
  }

  const detail = game.players.map((player, index) =>
    game.mode === 'classic'
      ? `${playerName(index)} ${player.score}`
      : `${playerName(index)} ${player.stack.length}`
  );

  const summary = t(
    game.mode === 'classic' ? 'play.symbolSnap.pointsSummary' : 'play.symbolSnap.cardsSummary',
    {
      scores: detail.join(', '),
    }
  );

  if (game.winners.length === 1) {
    const winner = game.winners[0] as number;

    return {
      headline: t('play.symbolSnap.winnerHeadline', { name: playerName(winner) }),
      outcome: winner === 0 ? 'win' : 'lose',
      summary,
      winnerPosition: winner,
    };
  }

  return {
    headline:
      game.winners.length === game.players.length || game.winners.length === 0
        ? t('play.symbolSnap.tieHeadline')
        : t('play.symbolSnap.sharedWinHeadline', {
            names: game.winners.map(playerName).join(', '),
          }),
    outcome: 'draw',
    summary,
    winnerPosition: null,
  };
}
