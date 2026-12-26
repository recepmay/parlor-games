import { describe, expect, it } from 'vitest';

import { commonSymbol } from './symbol-snap.deck';
import {
  accuracyOf,
  acknowledge,
  cardOf,
  cardsInPlay,
  CLASSIC_TURNS_PER_PLAYER,
  createGame,
  GAME_MODES,
  interactiveOwners,
  matchingSymbol,
  type Owner,
  PASS_IT_ON_START_CARDS,
  PASS_IT_ON_TURNS_PER_PLAYER,
  pickSymbol,
  PLAYER_LIMITS,
  SETTINGS,
  SOLO_MISS_PENALTY_SECONDS,
  soloSecondsFor,
  type SymbolSnapState,
  tick,
  topOf,
  UNWANTED_CARD_START_CARDS,
  UNWANTED_CARD_TURNS_PER_PLAYER,
} from './symbol-snap.logic';

const DIFFICULTIES = ['easy', 'medium', 'hard'] as const;

const create = (
  mode: Parameters<typeof createGame>[0]['mode'],
  playerCount: number,
  difficulty: 'easy' | 'hard' | 'medium' = 'easy',
  seed = 11
) => createGame({ difficulty, mode, playerCount, seed });

/** The symbol a player would tap to win the turn: on the first card that can be tapped. */
function rightPick(state: SymbolSnapState): { owner: Owner; symbol: number } {
  const owner = interactiveOwners(state)[0] as Owner;

  const pair = ((): readonly [Owner, Owner] => {
    if (state.mode === 'passItOn') return [state.current, 1 - state.current];
    if (state.mode === 'unwantedCard') return ['centre', owner];

    return ['centre', state.current];
  })();

  return { owner, symbol: matchingSymbol(state, pair) };
}

/** A symbol on the first tappable card that is not the match. */
function wrongPick(state: SymbolSnapState): { owner: Owner; symbol: number } {
  const right = rightPick(state);
  const card = state.deck.cards[cardOf(state, right.owner) as number] ?? [];

  return { owner: right.owner, symbol: card.find((symbol) => symbol !== right.symbol) as number };
}

const play = (state: SymbolSnapState, pick: { owner: Owner; symbol: number }) =>
  acknowledge(pickSymbol(state, pick.owner, pick.symbol));

/** Checks that no pair of cards on the table could be an invalid one. */
function expectValidTable(state: SymbolSnapState) {
  const visible = [state.centre, ...state.players.map(topOf)].filter(
    (card): card is number => card !== null
  );

  for (let first = 0; first < visible.length; first++) {
    for (let second = first + 1; second < visible.length; second++) {
      expect(visible[first]).not.toBe(visible[second]);
      expect(() =>
        commonSymbol(
          state.deck.cards[visible[first] as number] ?? [],
          state.deck.cards[visible[second] as number] ?? []
        )
      ).not.toThrow();
    }
  }
}

describe('setting up a game', () => {
  it('builds the deck for the difficulty, with 4, 6 and 8 symbols on a card', () => {
    expect(create('classic', 1, 'easy').deck.cards[0]).toHaveLength(4);
    expect(create('classic', 1, 'medium').deck.cards[0]).toHaveLength(6);
    expect(create('classic', 1, 'hard').deck.cards[0]).toHaveLength(8);
  });

  it('never deals the same card twice, in any mode', () => {
    for (const mode of GAME_MODES) {
      for (const difficulty of DIFFICULTIES) {
        const state = create(mode, 2, difficulty, 5);
        const cards = cardsInPlay(state);

        expect(new Set(cards).size).toBe(cards.length);
        expectValidTable(state);
      }
    }
  });

  it('keeps the number of players inside what each mode allows', () => {
    expect(create('passItOn', 1).players).toHaveLength(2);
    expect(create('unwantedCard', 1).players).toHaveLength(2);
    expect(create('unwantedCard', 9).players).toHaveLength(4);
    expect(create('classic', 4).players).toHaveLength(2);
    expect(PLAYER_LIMITS.emptyHand.minimum).toBe(1);
  });

  it('deals the cards each mode needs', () => {
    expect(create('emptyHand', 2, 'medium').players[0]?.stack).toHaveLength(
      SETTINGS.medium.stackSize
    );
    expect(create('passItOn', 2).players[1]?.stack).toHaveLength(PASS_IT_ON_START_CARDS);
    expect(create('unwantedCard', 3).players[2]?.stack).toHaveLength(UNWANTED_CARD_START_CARDS);
    expect(create('passItOn', 2).centre).toBeNull();
    expect(create('pile', 2).centre).not.toBeNull();
  });

  it('gives solo play a clock for the whole game and two players a clock for each turn', () => {
    expect(create('classic', 1).secondsLeft).toBe(SETTINGS.easy.soloSeconds);
    expect(create('classic', 2).secondsLeft).toBe(SETTINGS.easy.turnSeconds);
    expect(soloSecondsFor('emptyHand', 'easy')).toBeGreaterThan(soloSecondsFor('classic', 'easy'));
    expect(SETTINGS.easy.turnSeconds).toBeGreaterThan(SETTINGS.hard.turnSeconds);
  });
});

describe('which cards can be tapped', () => {
  it('is the middle card and your own card in Classic, Empty Hand and Pile Up', () => {
    for (const mode of ['classic', 'emptyHand', 'pile'] as const) {
      expect(interactiveOwners(create(mode, 2))).toEqual(['centre', 0]);
    }
  });

  it('is both players cards in Pass It On', () => {
    expect(interactiveOwners(create('passItOn', 2))).toEqual([0, 1]);
  });

  it('is the opponents cards in Unwanted Card', () => {
    expect(interactiveOwners(create('unwantedCard', 4))).toEqual([1, 2, 3]);
  });

  it('ignores a tap on a card that does not count, or on a symbol that is not on the card', () => {
    const state = create('classic', 2);

    expect(pickSymbol(state, 1, 0)).toBe(state);
    const card = state.deck.cards[state.centre as number] ?? [];
    const absent = state.deck.symbolCount;
    expect(card).not.toContain(absent);
    expect(pickSymbol(state, 'centre', absent)).toBe(state);
  });
});

describe('Classic Match, alone', () => {
  it('scores a match, counts the streak and shows the right symbol as feedback', () => {
    let state = create('classic', 1);
    const pick = rightPick(state);
    state = pickSymbol(state, pick.owner, pick.symbol);

    expect(state.phase).toBe('feedback');
    expect(state.feedback?.outcome).toBe('match');
    expect(state.feedback?.correctSymbol).toBe(pick.symbol);
    expect(state.players[0]).toMatchObject({ bestStreak: 1, correct: 1, score: 1, streak: 1 });
  });

  it('takes a point and time for a wrong answer, and ends the streak', () => {
    let state = create('classic', 1);
    state = play(state, rightPick(state));
    state = play(state, rightPick(state));
    const before = state.secondsLeft;
    state = play(state, wrongPick(state));

    expect(state.players[0]).toMatchObject({ bestStreak: 2, score: 1, streak: 0, wrong: 1 });
    expect(state.secondsLeft).toBe(before - SOLO_MISS_PENALTY_SECONDS);
  });

  it('never goes below zero points', () => {
    const state = play(create('classic', 1), wrongPick(create('classic', 1)));

    expect(state.players[0]?.score).toBe(0);
  });

  it('deals two new different cards after every turn', () => {
    let state = create('classic', 1, 'medium');

    for (let turn = 0; turn < 20; turn++) {
      state = play(state, rightPick(state));
      expectValidTable(state);
    }

    expect(state.players[0]?.score).toBe(20);
  });

  it('ends when the clock runs out, and reports accuracy', () => {
    let state = create('classic', 1);
    state = play(state, rightPick(state));
    state = play(state, wrongPick(state));
    for (let second = 0; second < SETTINGS.easy.soloSeconds; second++) state = tick(state);

    expect(state.phase).toBe('finished');
    expect(accuracyOf(state.players[0] as SymbolSnapState['players'][number])).toBe(50);
  });

  it('ends at once if a penalty takes the last seconds', () => {
    let state = { ...create('classic', 1), secondsLeft: 3 };
    state = pickSymbol(state, wrongPick(state).owner, wrongPick(state).symbol);

    expect(state.pendingFinish).toBe(true);
    expect(acknowledge(state).phase).toBe('finished');
  });
});

describe('Classic Match, two players', () => {
  it('lets the players take turns, and ends after eight turns each, with the higher score winning', () => {
    let state = create('classic', 2);

    for (let turn = 0; turn < CLASSIC_TURNS_PER_PLAYER * 2; turn++) {
      expect(state.current).toBe(turn % 2);
      const pick = turn % 2 === 0 ? rightPick(state) : wrongPick(state);
      state = play(state, pick);
    }

    expect(state.phase).toBe('finished');
    expect(state.winners).toEqual([0]);
    expect(state.players[0]?.score).toBe(CLASSIC_TURNS_PER_PLAYER);
    expect(state.players[1]?.score).toBe(0);
  });

  it('calls it a tie when the scores are equal', () => {
    let state = create('classic', 2);
    for (let turn = 0; turn < CLASSIC_TURNS_PER_PLAYER * 2; turn++)
      state = play(state, rightPick(state));

    expect(state.winners).toEqual([0, 1]);
  });

  it('counts a turn that runs out of time as wrong and passes the turn on', () => {
    let state = create('classic', 2);
    for (let second = 0; second < SETTINGS.easy.turnSeconds; second++) state = tick(state);

    expect(state.phase).toBe('feedback');
    expect(state.feedback?.outcome).toBe('timeout');
    state = acknowledge(state);
    expect(state.current).toBe(1);
    expect(state.players[0]?.wrong).toBe(1);
    expect(state.secondsLeft).toBe(SETTINGS.easy.turnSeconds);
  });

  it('stops the clock while the result is on show', () => {
    const state = pickSymbol(
      create('classic', 2),
      'centre',
      rightPick(create('classic', 2)).symbol
    );

    expect(tick(state)).toBe(state);
  });
});

describe('Empty Hand and Pile Up', () => {
  it('Empty Hand: a match puts your card away and turns up a new card in the middle', () => {
    let state = create('emptyHand', 2);
    const before = state.players[0]?.stack.length as number;
    const oldCentre = state.centre;
    state = play(state, rightPick(state));

    expect(state.players[0]?.stack).toHaveLength(before - 1);
    expect(state.centre).not.toBe(oldCentre);
    expect(state.current).toBe(1);
    expectValidTable(state);
  });

  it('Pile Up: a match puts your card in the middle, where the next player has to match it', () => {
    let state = create('pile', 2);
    const played = topOf(state.players[0] as SymbolSnapState['players'][number]);
    state = play(state, rightPick(state));

    expect(state.centre).toBe(played);
    expectValidTable(state);
  });

  it('a wrong match gives the player another card, and passes the turn', () => {
    for (const mode of ['emptyHand', 'pile'] as const) {
      let state = create(mode, 2);
      const before = state.players[0]?.stack.length as number;
      state = play(state, wrongPick(state));

      expect(state.players[0]?.stack).toHaveLength(before + 1);
      expect(state.current).toBe(1);
      expectValidTable(state);
    }
  });

  it('the first player to get rid of every card wins', () => {
    for (const mode of ['emptyHand', 'pile'] as const) {
      let state = create(mode, 2);

      for (let turn = 0; turn < 200 && state.phase !== 'finished'; turn++) {
        // Player 1 always misses, player 2 always matches.
        state = play(state, state.current === 0 ? rightPick(state) : wrongPick(state));
        expectValidTable(state);
      }

      expect(state.phase).toBe('finished');
      expect(state.winners).toEqual([0]);
      expect(state.players[0]?.stack).toHaveLength(0);
    }
  });

  it('solo: winning by emptying the stack, losing if time runs out first', () => {
    let state = create('emptyHand', 1);
    for (let turn = 0; turn < SETTINGS.easy.stackSize; turn++)
      state = play(state, rightPick(state));
    expect(state.phase).toBe('finished');
    expect(state.winners).toEqual([0]);

    let slow = create('pile', 1);
    for (let second = 0; second < soloSecondsFor('pile', 'easy'); second++) slow = tick(slow);
    expect(slow.phase).toBe('finished');
    expect(slow.winners).toEqual([]);
  });
});

describe('Pass It On', () => {
  it('a match passes your top card to the opponent', () => {
    let state = create('passItOn', 2);
    const passed = topOf(state.players[0] as SymbolSnapState['players'][number]);
    state = play(state, rightPick(state));

    expect(state.players[0]?.stack).toHaveLength(PASS_IT_ON_START_CARDS - 1);
    expect(state.players[1]?.stack).toHaveLength(PASS_IT_ON_START_CARDS + 1);
    expect(topOf(state.players[1] as SymbolSnapState['players'][number])).toBe(passed);
    expect(state.current).toBe(1);
    expectValidTable(state);
  });

  it('a wrong pick gives you an extra card', () => {
    const state = play(create('passItOn', 2), wrongPick(create('passItOn', 2)));

    expect(state.players[0]?.stack).toHaveLength(PASS_IT_ON_START_CARDS + 1);
  });

  it('can be answered by tapping either of the two cards', () => {
    const state = create('passItOn', 2);
    const symbol = rightPick(state).symbol;

    expect(pickSymbol(state, 0, symbol).feedback?.outcome).toBe('match');
    expect(pickSymbol(state, 1, symbol).feedback?.outcome).toBe('match');
  });

  it('ends after six turns each, and the player with the fewest cards wins', () => {
    let state = create('passItOn', 2);

    for (
      let turn = 0;
      turn < PASS_IT_ON_TURNS_PER_PLAYER * 2 && state.phase !== 'finished';
      turn++
    ) {
      state = play(state, state.current === 0 ? wrongPick(state) : rightPick(state));
      expectValidTable(state);
    }

    expect(state.phase).toBe('finished');
    expect(state.winners).toEqual([1]);
  });

  it('is won at once by a player who passes their last card', () => {
    let state = create('passItOn', 2);

    for (let turn = 0; turn < 40 && state.phase !== 'finished'; turn++) {
      state = play(state, state.current === 0 ? rightPick(state) : wrongPick(state));
    }

    expect(state.phase).toBe('finished');
    expect(state.winners[0]).toBeDefined();
  });
});

describe('Unwanted Card', () => {
  it('gives the middle card to the opponent whose card it matches', () => {
    let state = create('unwantedCard', 3);
    const unwanted = state.centre;
    state = play(state, rightPick(state));

    expect(state.players[1]?.stack).toHaveLength(UNWANTED_CARD_START_CARDS + 1);
    expect(topOf(state.players[1] as SymbolSnapState['players'][number])).toBe(unwanted);
    expect(state.players[0]?.stack).toHaveLength(UNWANTED_CARD_START_CARDS);
    expect(state.current).toBe(1);
    expect(state.centre).not.toBe(unwanted);
    expectValidTable(state);
  });

  it('keeps the unwanted card if the player picks the wrong symbol', () => {
    let state = create('unwantedCard', 3);
    const unwanted = state.centre;
    state = play(state, wrongPick(state));

    expect(topOf(state.players[0] as SymbolSnapState['players'][number])).toBe(unwanted);
    expect(state.players[0]?.stack).toHaveLength(UNWANTED_CARD_START_CARDS + 1);
  });

  it('lets a player choose which opponent to give to, by tapping that opponents card', () => {
    const state = create('unwantedCard', 4);
    const target = 2;
    const symbol = matchingSymbol(state, ['centre', target]);
    const after = acknowledge(pickSymbol(state, target, symbol));

    expect(after.players[target]?.stack).toHaveLength(UNWANTED_CARD_START_CARDS + 1);
  });

  it('ends after six turns each, and the players with the fewest cards win', () => {
    let state = create('unwantedCard', 3);

    for (let turn = 0; turn < UNWANTED_CARD_TURNS_PER_PLAYER * 3; turn++) {
      expect(state.phase).toBe('playing');
      state = play(state, rightPick(state));
      expectValidTable(state);
    }

    const sizes = state.players.map((player) => player.stack.length);

    expect(state.phase).toBe('finished');
    expect(sizes.reduce((sum, size) => sum + size, 0)).toBe(
      UNWANTED_CARD_START_CARDS * 3 + UNWANTED_CARD_TURNS_PER_PLAYER * 3
    );
    expect(state.winners.every((winner) => sizes[winner] === Math.min(...sizes))).toBe(true);
  });

  it('counts a turn that runs out of time as a wrong pick, which keeps the unwanted card', () => {
    let state = create('unwantedCard', 2);
    for (let second = 0; second < SETTINGS.easy.turnSeconds; second++) state = tick(state);
    state = acknowledge(state);

    expect(state.players[0]?.stack).toHaveLength(UNWANTED_CARD_START_CARDS + 1);
    expect(state.current).toBe(1);
  });
});

describe('long games stay valid', () => {
  it('never shows a pair that does not share exactly one symbol, however the game goes', () => {
    for (const mode of GAME_MODES) {
      for (const difficulty of DIFFICULTIES) {
        let state = create(mode, 2, difficulty, 99);

        for (let turn = 0; turn < 120 && state.phase !== 'finished'; turn++) {
          expectValidTable(state);
          state = play(state, turn % 3 === 0 ? wrongPick(state) : rightPick(state));
        }
      }
    }
  });
});

describe('the look of the cards', () => {
  it('keeps the layout seed fixed through picks and new cards, so a card never changes how it looks', () => {
    for (const mode of GAME_MODES) {
      let state = create(mode, mode === 'unwantedCard' ? 3 : 2);
      const layoutSeed = state.layoutSeed;

      for (let turn = 0; turn < 6 && state.phase !== 'finished'; turn++) {
        const picked = pickSymbol(state, rightPick(state).owner, rightPick(state).symbol);
        expect(picked.layoutSeed).toBe(layoutSeed);
        state = acknowledge(picked);
        expect(state.layoutSeed).toBe(layoutSeed);
      }
    }
  });
});
