import type { Difficulty } from '@/types/game';

import { drawIntegerFromSeed } from '@/libraries/utilities/game/seeded-random';

import { type Card, commonSymbol, createDeck, type Deck } from './symbol-snap.deck';

export type GameMode = 'classic' | 'emptyHand' | 'passItOn' | 'pile' | 'unwantedCard';

export const GAME_MODES: readonly GameMode[] = [
  'classic',
  'emptyHand',
  'pile',
  'passItOn',
  'unwantedCard',
];

/** The card in the middle, or the top card of one player's stack (counted from 0). */
export type Owner = 'centre' | number;

export interface Settings {
  /** Symbols on each card are `order + 1`. */
  order: number;
  /** Seconds for a whole game of solo play. */
  soloSeconds: number;
  /** Cards each player starts with in Empty Hand and Pile Up. */
  stackSize: number;
  /** Seconds a player has to make a pick in turn-based play. */
  turnSeconds: number;
}

export const SETTINGS: Record<Difficulty, Settings> = {
  easy: { order: 3, soloSeconds: 90, stackSize: 4, turnSeconds: 20 },
  hard: { order: 7, soloSeconds: 60, stackSize: 6, turnSeconds: 10 },
  medium: { order: 5, soloSeconds: 75, stackSize: 5, turnSeconds: 15 },
};

export const CLASSIC_TURNS_PER_PLAYER = 8;
export const PASS_IT_ON_START_CARDS = 3;
export const PASS_IT_ON_TURNS_PER_PLAYER = 6;
export const UNWANTED_CARD_START_CARDS = 2;
export const UNWANTED_CARD_TURNS_PER_PLAYER = 6;

/** The points that win a Classic Match played alone. */
export const SOLO_CLASSIC_GOAL = 10;
export const SOLO_MISS_PENALTY_SECONDS = 5;
const SOLO_STACK_EXTRA_SECONDS = 30;

/** How many players each mode allows. Pass It On and Unwanted Card need someone to give cards to. */
export const PLAYER_LIMITS: Record<GameMode, { maximum: number; minimum: number }> = {
  classic: { maximum: 2, minimum: 1 },
  emptyHand: { maximum: 2, minimum: 1 },
  passItOn: { maximum: 2, minimum: 2 },
  pile: { maximum: 2, minimum: 1 },
  unwantedCard: { maximum: 4, minimum: 2 },
};

/** What was on the table when a turn was played, so that the result can be shown on those cards. */
export interface Feedback {
  centre: null | number;
  /** The symbol that matched. It is highlighted on both cards of the pair. */
  correctSymbol: number;
  outcome: TurnOutcome;
  pair: readonly [Owner, Owner];
  pickedOwner: null | Owner;
  pickedSymbol: null | number;
  player: number;
  tops: readonly (null | number)[];
}

export interface GameConfig {
  difficulty: Difficulty;
  mode: GameMode;
  playerCount: number;
  seed: number;
}

export type Phase = 'feedback' | 'finished' | 'playing';

export interface PlayerState {
  bestStreak: number;
  correct: number;
  score: number;
  /** Card numbers. The last one is the top card, the one in play. */
  stack: readonly number[];
  streak: number;
  wrong: number;
}

export interface SymbolSnapState {
  centre: null | number;
  current: number;
  deck: Deck;
  difficulty: Difficulty;
  feedback: Feedback | null;
  /** Fixed for the whole game, so that a card always has the same symbols in the same places. */
  layoutSeed: number;
  mode: GameMode;
  pendingFinish: boolean;
  phase: Phase;
  players: readonly PlayerState[];
  secondsLeft: number;
  seed: number;
  /** Turns left before the game ends, or -1 when the game ends in another way. */
  turnsLeft: number;
  /** Everyone who won. More than one means a tie. */
  winners: readonly number[];
}

export type TurnOutcome = 'match' | 'miss' | 'timeout';

const isSoloGame = (state: Pick<SymbolSnapState, 'players'>): boolean => state.players.length === 1;

const emptyPlayer = (stack: readonly number[]): PlayerState => ({
  bestStreak: 0,
  correct: 0,
  score: 0,
  stack,
  streak: 0,
  wrong: 0,
});

export const topOf = (player: PlayerState): null | number => player.stack.at(-1) ?? null;

/** Every card that is somewhere on the table. */
export const cardsInPlay = (state: Pick<SymbolSnapState, 'centre' | 'players'>): number[] => [
  ...(state.centre === null ? [] : [state.centre]),
  ...state.players.flatMap((player) => player.stack),
];

/** The card number shown for an owner right now. */
export function cardOf(state: SymbolSnapState, owner: Owner): null | number {
  return owner === 'centre' ? state.centre : topOf(state.players[owner] as PlayerState);
}

/** The next player in turn order. */
const playerAfter = (state: Pick<SymbolSnapState, 'current' | 'players'>): number =>
  (state.current + 1) % state.players.length;

/** Deals a new game. A mode's player count is kept inside what the mode allows. */
export function createGame(config: GameConfig): SymbolSnapState {
  const limits = PLAYER_LIMITS[config.mode];
  const playerCount = Math.min(limits.maximum, Math.max(limits.minimum, config.playerCount));
  const settings = SETTINGS[config.difficulty];
  let state: SymbolSnapState = {
    centre: null,
    current: 0,
    deck: createDeck(settings.order),
    difficulty: config.difficulty,
    feedback: null,
    layoutSeed: config.seed,
    mode: config.mode,
    pendingFinish: false,
    phase: 'playing',
    players: Array.from({ length: playerCount }, () => emptyPlayer([])),
    secondsLeft:
      playerCount === 1 ? soloSecondsFor(config.mode, config.difficulty) : settings.turnSeconds,
    seed: config.seed,
    turnsLeft: -1,
    winners: [],
  };

  const startCards = (() => {
    switch (config.mode) {
      case 'classic':
        return 1;
      case 'passItOn':
        return PASS_IT_ON_START_CARDS;
      case 'unwantedCard':
        return UNWANTED_CARD_START_CARDS;
      default:
        return settings.stackSize;
    }
  })();

  // Every card dealt is a different one.
  const stacks: number[][] = state.players.map(() => []);

  for (let round = 0; round < startCards; round++) {
    for (const stack of stacks) {
      const drawn = drawFresh({
        ...state,
        players: state.players.map((player, index) => ({
          ...player,
          stack: stacks[index] as number[],
        })),
      });

      stack.push(drawn.card);
      state = { ...state, seed: drawn.seed };
    }
  }

  state = {
    ...state,
    players: state.players.map((player, index) => ({
      ...player,
      stack: stacks[index] as number[],
    })),
  };

  if (config.mode !== 'passItOn') {
    const centre = drawFresh(state);
    state = { ...state, centre: centre.card, seed: centre.seed };
  }

  if (playerCount > 1) {
    const turns = (() => {
      switch (config.mode) {
        case 'classic':
          return CLASSIC_TURNS_PER_PLAYER;
        case 'passItOn':
          return PASS_IT_ON_TURNS_PER_PLAYER;
        case 'unwantedCard':
          return UNWANTED_CARD_TURNS_PER_PLAYER;
        default:
          return -1;
      }
    })();

    state = { ...state, turnsLeft: turns < 0 ? -1 : turns * playerCount };
  }

  return state;
}

/** The cards that can be tapped on this turn. */
export function interactiveOwners(state: SymbolSnapState): Owner[] {
  if (state.phase !== 'playing') return [];
  const others = state.players.map((_, index) => index).filter((index) => index !== state.current);

  switch (state.mode) {
    case 'passItOn':
      return [state.current, ...others];
    case 'unwantedCard':
      return others;
    default:
      return ['centre', state.current];
  }
}

export function soloSecondsFor(mode: GameMode, difficulty: Difficulty): number {
  const base = SETTINGS[difficulty].soloSeconds;

  return mode === 'emptyHand' || mode === 'pile' ? base + SOLO_STACK_EXTRA_SECONDS : base;
}

function drawFresh(
  state: Pick<SymbolSnapState, 'centre' | 'deck' | 'players' | 'seed'>,
  alsoExcluded: readonly number[] = []
): { card: number; seed: number } {
  const inPlay = [...cardsInPlay(state), ...alsoExcluded];
  let free = state.deck.cards.map((_, card) => card).filter((card) => !inPlay.includes(card));

  if (free.length === 0) {
    // The deck is small and the table is full, so only the cards in sight have to be different.
    const visible = [state.centre, ...state.players.map(topOf), ...alsoExcluded];
    free = state.deck.cards.map((_, card) => card).filter((card) => !visible.includes(card));
  }

  const draw = drawIntegerFromSeed(state.seed, 0, free.length);

  return { card: free[draw.value] as number, seed: draw.nextSeed };
}

/** The two cards a pick is judged on, for a tap on a card of this owner. Null if the tap does not count. */
function pairFor(state: SymbolSnapState, owner: Owner): null | readonly [Owner, Owner] {
  if (!interactiveOwners(state).includes(owner)) return null;

  switch (state.mode) {
    case 'passItOn': {
      const other = state.players.findIndex((_, index) => index !== state.current);

      return [state.current, other];
    }

    case 'unwantedCard':
      return ['centre', owner];
    default:
      return ['centre', state.current];
  }
}

const cardAt = (state: SymbolSnapState, owner: Owner): Card =>
  state.deck.cards[cardOf(state, owner) as number] as Card;

/** The symbol that two owners' cards share. */
export const matchingSymbol = (state: SymbolSnapState, pair: readonly [Owner, Owner]): number =>
  commonSymbol(cardAt(state, pair[0]), cardAt(state, pair[1]));

/**
 * A player taps a symbol on a card. If it is the symbol the two cards share, that is a match. Taps
 * on cards that do not count in this mode are ignored.
 */
export function pickSymbol(state: SymbolSnapState, owner: Owner, symbol: number): SymbolSnapState {
  if (state.phase !== 'playing') return state;
  const pair = pairFor(state, owner);
  if (!pair) return state;
  if (!cardAt(state, owner).includes(symbol)) return state;
  const correctSymbol = matchingSymbol(state, pair);
  const outcome: TurnOutcome = symbol === correctSymbol ? 'match' : 'miss';

  return resolveTurn(state, outcome, pair, owner, symbol, correctSymbol);
}

function resolveTurn(
  state: SymbolSnapState,
  outcome: TurnOutcome,
  pair: readonly [Owner, Owner],
  pickedOwner: null | Owner,
  pickedSymbol: null | number,
  correctSymbol: number
): SymbolSnapState {
  const feedback: Feedback = {
    ...snapshotOf(state),
    correctSymbol,
    outcome,
    pair,
    pickedOwner,
    pickedSymbol,
    player: state.current,
  };

  const hit = outcome === 'match';
  const players = state.players.map((player) => ({ ...player }));
  const activePlayer = players[state.current] as PlayerState;

  if (hit) {
    activePlayer.correct += 1;
    activePlayer.streak += 1;
    activePlayer.bestStreak = Math.max(activePlayer.bestStreak, activePlayer.streak);
  } else {
    activePlayer.wrong += 1;
    activePlayer.streak = 0;
  }

  let next: SymbolSnapState = { ...state, feedback, players };

  switch (state.mode) {
    case 'classic':
      next = playClassic(next, hit);
      break;
    case 'emptyHand':
    case 'pile':
      next = playStack(next, hit);
      break;
    case 'passItOn':
      next = playPassItOn(next, hit);
      break;
    case 'unwantedCard':
      next = playUnwantedCard(next, hit, pair[1] as number);
      break;
  }

  return finishTurn(next);
}

function snapshotOf(state: SymbolSnapState): Pick<Feedback, 'centre' | 'tops'> {
  return { centre: state.centre, tops: state.players.map(topOf) };
}

const withStack = (
  state: SymbolSnapState,
  player: number,
  stack: readonly number[]
): SymbolSnapState => ({
  ...state,
  players: state.players.map((entry, index) => (index === player ? { ...entry, stack } : entry)),
});

/** Hits as a share of all picks, from 0 to 100. Nobody has been wrong or right yet: 0. */
export function accuracyOf(player: PlayerState): number {
  const total = player.correct + player.wrong;

  return total === 0 ? 0 : Math.round((player.correct / total) * 100);
}

/** Once the result of a turn has been shown, play carries on, or the game ends. */
export function acknowledge(state: SymbolSnapState): SymbolSnapState {
  if (state.phase !== 'feedback') return state;

  return { ...state, feedback: null, phase: state.pendingFinish ? 'finished' : 'playing' };
}

/** One second passes. In turn-based play, running out of time counts as a wrong turn. */
export function tick(state: SymbolSnapState): SymbolSnapState {
  if (state.phase !== 'playing') return state;
  const secondsLeft = state.secondsLeft - 1;
  if (secondsLeft > 0) return { ...state, secondsLeft };

  if (isSoloGame(state)) {
    return {
      ...state,
      phase: 'finished',
      secondsLeft: 0,
      winners: decideWinners({ ...state, secondsLeft: 0 }),
    };
  }

  const owners = interactiveOwners(state);
  const pair = pairFor(state, owners[0] as Owner) as readonly [Owner, Owner];

  return resolveTurn(
    { ...state, secondsLeft: 0 },
    'timeout',
    pair,
    null,
    null,
    matchingSymbol(state, pair)
  );
}

/** Who has won, once the game has run out of turns or time. */
function decideWinners(state: SymbolSnapState): number[] {
  if (state.mode === 'classic') {
    const best = Math.max(...state.players.map((player) => player.score));

    return state.players.flatMap((player, index) => (player.score === best ? [index] : []));
  }

  if (isSoloGame(state)) {
    // Out of time in Empty Hand or Pile Up with cards left: no winner.
    return state.players[0]?.stack.length === 0 ? [0] : [];
  }

  const fewest = Math.min(...state.players.map((player) => player.stack.length));

  return state.players.flatMap((player, index) => (player.stack.length === fewest ? [index] : []));
}

/**
 * Two cards on the table are never the same card, so a pair always has exactly one symbol in
 * common. If a small deck ever made two the same, the card in the middle is dealt again.
 */
function ensureDistinctTable(state: SymbolSnapState): SymbolSnapState {
  const tops = state.players.map(topOf).filter((top): top is number => top !== null);
  if (state.centre === null || !tops.includes(state.centre)) return state;
  const drawn = drawFresh({ ...state, centre: null }, tops);

  return { ...state, centre: drawn.card, seed: drawn.seed };
}

/** After a turn: count it, pass the turn on, and end the game if it is over. */
function finishTurn(state: SymbolSnapState): SymbolSnapState {
  let next = state;
  const isTurnBased = !isSoloGame(state);

  if (isTurnBased) {
    const turnsLeft = state.turnsLeft < 0 ? -1 : state.turnsLeft - 1;
    const turnPasses = state.mode !== 'classic';
    next = {
      ...state,
      current: turnPasses ? playerAfter(state) : state.current,
      secondsLeft: SETTINGS[state.difficulty].turnSeconds,
      turnsLeft,
    };
    if (state.mode === 'unwantedCard' && !state.pendingFinish)
      next = replaceCentre({ ...next, centre: null });

    if (turnsLeft === 0 && !state.pendingFinish) {
      next = { ...next, pendingFinish: true, winners: decideWinners(next) };
    }
  } else if (next.secondsLeft <= 0 && !next.pendingFinish) {
    next = { ...next, pendingFinish: true, winners: decideWinners(next) };
  }

  return { ...ensureDistinctTable(next), phase: 'feedback' };
}

function playClassic(state: SymbolSnapState, hit: boolean): SymbolSnapState {
  const players = state.players.map((player) => ({ ...player }));
  const activePlayer = players[state.current] as PlayerState;
  activePlayer.score = hit ? activePlayer.score + 1 : Math.max(0, activePlayer.score - 1);
  let next: SymbolSnapState = { ...state, players };

  if (isSoloGame(state) && !hit) {
    next = { ...next, secondsLeft: Math.max(0, state.secondsLeft - SOLO_MISS_PENALTY_SECONDS) };
  }

  // A new pair of cards for whoever plays next.
  const emptied = next.players.map((player) => ({ ...player, stack: [] as number[] }));
  next = { ...next, centre: null, players: emptied };
  const centre = drawFresh(next);
  next = { ...next, centre: centre.card, seed: centre.seed };
  const hand = drawFresh(next);
  next = { ...next, seed: hand.seed };
  const nextPlayer = isSoloGame(state) ? 0 : playerAfter(state);

  return { ...withStack(next, nextPlayer, [hand.card]), current: nextPlayer };
}

/** Pass It On: pass your card to the opponent, if you can find what it shares with theirs. */
function playPassItOn(state: SymbolSnapState, hit: boolean): SymbolSnapState {
  const activePlayer = state.players[state.current] as PlayerState;
  const opponentIndex = state.players.findIndex((_, index) => index !== state.current);
  const opponent = state.players[opponentIndex] as PlayerState;

  if (!hit) {
    const penalty = drawFresh(state);

    return withStack({ ...state, seed: penalty.seed }, state.current, [
      ...activePlayer.stack,
      penalty.card,
    ]);
  }

  const passed = activePlayer.stack.at(-1) as number;
  const remaining = activePlayer.stack.slice(0, -1);

  const next = withStack(withStack(state, state.current, remaining), opponentIndex, [
    ...opponent.stack,
    passed,
  ]);

  return remaining.length === 0 ? { ...next, pendingFinish: true, winners: [state.current] } : next;
}

/** Empty Hand and Pile Up: get rid of your cards. A wrong match gives you another one. */
function playStack(state: SymbolSnapState, hit: boolean): SymbolSnapState {
  const activePlayer = state.players[state.current] as PlayerState;

  if (!hit) {
    const penalty = drawFresh(state);

    return withStack({ ...state, seed: penalty.seed }, state.current, [
      ...activePlayer.stack,
      penalty.card,
    ]);
  }

  const played = activePlayer.stack.at(-1) as number;
  const remaining = activePlayer.stack.slice(0, -1);
  let next = withStack(state, state.current, remaining);
  next = state.mode === 'pile' ? replaceCentre(next, played) : replaceCentre(next);
  if (remaining.length === 0) return { ...next, pendingFinish: true, winners: [state.current] };

  return next;
}

/** Unwanted Card: the card in the middle goes to the player you find it matches, or to you. */
function playUnwantedCard(state: SymbolSnapState, hit: boolean, target: number): SymbolSnapState {
  const receiver = hit ? target : state.current;
  const unwanted = state.centre as number;
  const receiverStack = (state.players[receiver] as PlayerState).stack;

  return withStack({ ...state, centre: null }, receiver, [...receiverStack, unwanted]);
}

/** A new card for the middle, never one that is already on the table. */
function replaceCentre(state: SymbolSnapState, card?: number): SymbolSnapState {
  if (card !== undefined) return { ...state, centre: card };
  const drawn = drawFresh({ ...state, centre: null }, state.centre === null ? [] : [state.centre]);

  return { ...state, centre: drawn.card, seed: drawn.seed };
}
