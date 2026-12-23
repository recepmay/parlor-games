import type { useT } from '@/libraries/contexts/i18n-context';
import type { GameResult } from '@/types/game';

import { accuracyOf, type GameMode, SOLO_CLASSIC_GOAL, type SpotItState } from './spot-it.logic';

type Translate = ReturnType<typeof useT>['t'];

/** What a way of playing is called. */
export function modeName(mode: GameMode, t: Translate): string {
  switch (mode) {
    case 'classic':
      return t('play.spotIt.classicName');
    case 'hotPotato':
      return t('play.spotIt.hotPotatoName');
    case 'poisonedGift':
      return t('play.spotIt.poisonedGiftName');
    case 'tower':
      return t('play.spotIt.towerName');
    case 'well':
      return t('play.spotIt.wellName');
  }
}

/** The rules of a way of playing in one sentence. */
export function modeRules(mode: GameMode, t: Translate): string {
  switch (mode) {
    case 'classic':
      return t('play.spotIt.classicRules');
    case 'hotPotato':
      return t('play.spotIt.hotPotatoRules');
    case 'poisonedGift':
      return t('play.spotIt.poisonedGiftRules');
    case 'tower':
      return t('play.spotIt.towerRules');
    case 'well':
      return t('play.spotIt.wellRules');
  }
}

/** What just happened, or what the player should do now. */
export function statusFor(game: SpotItState, t: Translate, playerName: (index: number) => string) {
  const feedback = game.feedback;
  if (feedback) {
    const name = playerName(feedback.player);
    if (feedback.outcome === 'match')
      return { text: t('play.spotIt.matched', { name }), tone: 'success' as const };
    if (feedback.outcome === 'timeout')
      return { text: t('play.spotIt.timedOut', { name }), tone: 'danger' as const };
    return { text: t('play.spotIt.missed', { name }), tone: 'danger' as const };
  }
  switch (game.mode) {
    case 'classic':
      return {
        text: t('play.spotIt.promptClassic', { name: playerName(game.current) }),
        tone: 'neutral' as const,
      };
    case 'hotPotato':
      return {
        text: t('play.spotIt.promptHotPotato', { name: playerName(game.current) }),
        tone: 'neutral' as const,
      };
    case 'poisonedGift':
      return {
        text: t('play.spotIt.promptGift', { name: playerName(game.current) }),
        tone: 'neutral' as const,
      };
    default:
      return {
        text: t('play.spotIt.promptStack', { name: playerName(game.current) }),
        tone: 'neutral' as const,
      };
  }
}

/** The result of a finished game, for one person alone or for several around one device. */
export function summarise(
  game: SpotItState,
  t: Translate,
  playerName: (index: number) => string
): GameResult {
  if (game.players.length === 1) {
    const player = game.players[0] as SpotItState['players'][number];
    if (game.mode === 'classic') {
      return {
        headline: t('play.spotIt.soloClassicHeadline'),
        outcome: player.score >= SOLO_CLASSIC_GOAL ? 'win' : 'lose',
        summary: t('play.spotIt.soloClassicSummary', {
          accuracy: accuracyOf(player),
          score: player.score,
          streak: player.bestStreak,
        }),
      };
    }
    const cleared = game.winners.length > 0;
    return {
      headline: cleared
        ? t('play.spotIt.soloClearedHeadline')
        : t('play.spotIt.soloTimeUpHeadline'),
      outcome: cleared ? 'win' : 'lose',
      summary: t('play.spotIt.soloStackSummary', { cards: player.stack.length }),
    };
  }
  const detail = game.players.map((player, index) =>
    game.mode === 'classic'
      ? `${playerName(index)} ${player.score}`
      : `${playerName(index)} ${player.stack.length}`
  );
  const summary = t(
    game.mode === 'classic' ? 'play.spotIt.pointsSummary' : 'play.spotIt.cardsSummary',
    {
      scores: detail.join(', '),
    }
  );
  if (game.winners.length === 1) {
    const winner = game.winners[0] as number;
    return {
      headline: t('play.spotIt.winnerHeadline', { name: playerName(winner) }),
      outcome: winner === 0 ? 'win' : 'lose',
      summary,
    };
  }
  return {
    headline:
      game.winners.length === game.players.length || game.winners.length === 0
        ? t('play.spotIt.tieHeadline')
        : t('play.spotIt.sharedWinHeadline', { names: game.winners.map(playerName).join(', ') }),
    outcome: 'draw',
    summary,
  };
}
