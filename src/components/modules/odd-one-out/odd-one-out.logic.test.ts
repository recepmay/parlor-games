import { describe, expect, it } from 'vitest';

import type { Difficulty } from '@/types/game';

import {
  advance,
  answerQuestion,
  averageResponseSeconds,
  BASE_POINTS,
  buildQuestions,
  createNumberQuestion,
  createRun,
  createVisualQuestion,
  createWordQuestion,
  isolatedIndexes,
  numberFits,
  type NumberRule,
  type OddQuestion,
  OPTIONS_BY_DIFFICULTY,
  parseGroups,
  QUESTIONS_PER_RUN,
  type WordGroup,
} from './odd-one-out.logic';

const DIFFICULTIES: readonly Difficulty[] = ['easy', 'medium', 'hard'];

const GROUPS: WordGroup[] = [
  {
    id: 'fruits',
    items: 'apple banana cherry grape lemon mango peach pear'.split(' '),
    name: 'fruits',
    neighbour: 'vegetables',
  },
  {
    id: 'vegetables',
    items: 'carrot potato onion cabbage broccoli spinach radish celery'.split(' '),
    name: 'vegetables',
    neighbour: 'fruits',
  },
  {
    id: 'tools',
    items: 'hammer saw drill wrench pliers axe chisel spanner'.split(' '),
    name: 'tools',
  },
  {
    id: 'planets',
    items: 'mercury venus earth mars jupiter saturn uranus neptune'.split(' '),
    name: 'planets',
  },
];

const question = (oddIndex: number): OddQuestion => ({
  kind: 'word',
  oddIndex,
  options: [{ label: 'a' }, { label: 'b' }, { label: 'c' }, { label: 'd' }],
  reason: { groupName: 'letters', kind: 'word', oddGroupName: 'others' },
});

describe('word questions', () => {
  it('has exactly one word from another group, and the rest from one group', () => {
    for (const difficulty of DIFFICULTIES) {
      for (let round = 0; round < 100; round++) {
        const { oddIndex, options, reason } = createWordQuestion(GROUPS, difficulty);
        if (reason.kind !== 'word') throw new Error('expected a word reason');
        const group = GROUPS.find((candidate) => candidate.name === reason.groupName);
        const oddGroup = GROUPS.find((candidate) => candidate.name === reason.oddGroupName);

        expect(options).toHaveLength(OPTIONS_BY_DIFFICULTY[difficulty]);
        options.forEach((option, index) => {
          const owner = index === oddIndex ? oddGroup : group;
          expect(owner?.items).toContain(option.label);
        });
        expect(group?.id).not.toBe(oddGroup?.id);
      }
    }
  });

  it('draws the odd word from a similar group on hard', () => {
    for (let round = 0; round < 50; round++) {
      const { reason } = createWordQuestion(GROUPS, 'hard');
      if (reason.kind !== 'word') throw new Error('expected a word reason');

      const pairs = [
        ['fruits', 'vegetables'],
        ['vegetables', 'fruits'],
      ];

      if (reason.groupName === 'fruits' || reason.groupName === 'vegetables') {
        expect(pairs).toContainEqual([reason.groupName, reason.oddGroupName]);
      }
    }
  });

  it('never shows the same word twice', () => {
    for (let round = 0; round < 100; round++) {
      const labels = createWordQuestion(GROUPS, 'medium').options.map((option) => option.label);

      expect(new Set(labels).size).toBe(labels.length);
    }
  });
});

describe('number questions', () => {
  it('has exactly one number that breaks the rule the others follow', () => {
    for (const difficulty of DIFFICULTIES) {
      for (let round = 0; round < 100; round++) {
        const { oddIndex, options, reason } = createNumberQuestion(difficulty);
        if (reason.kind !== 'number') throw new Error('expected a number reason');
        const values = options.map((option) => Number(option.label));

        expect(options).toHaveLength(OPTIONS_BY_DIFFICULTY[difficulty]);
        values.forEach((value, index) => {
          expect(numberFits(reason.rule, value)).toBe(index !== oddIndex);
        });
        expect(new Set(values).size).toBe(values.length);
      }
    }
  });

  it('is never ambiguous: no other rule singles out a different number', () => {
    for (const difficulty of DIFFICULTIES) {
      for (let round = 0; round < 100; round++) {
        const { oddIndex, options } = createNumberQuestion(difficulty);

        expect([...isolatedIndexes(options.map((option) => Number(option.label)))]).toEqual([
          oddIndex,
        ]);
      }
    }
  });

  it('knows its rules', () => {
    const cases: [NumberRule, number, boolean][] = [
      ['even', 8, true],
      ['odd', 8, false],
      ['prime', 13, true],
      ['prime', 15, false],
      ['prime', 1, false],
      ['square', 49, true],
      ['square', 50, false],
      ['palindrome', 121, true],
      ['palindrome', 123, false],
      ['multipleOfSeven', 63, true],
      ['multipleOfThree', 10, false],
    ];

    for (const [rule, value, expected] of cases) expect(numberFits(rule, value)).toBe(expected);
  });

  it('finds every number that some rule singles out', () => {
    // 9 is the only odd number, and 14 is the only one that is not a multiple of three.
    expect([...isolatedIndexes([6, 12, 18, 9, 14])].sort()).toEqual([3, 4]);
    expect(isolatedIndexes([12, 24, 18, 48]).size).toBe(0);
  });
});

describe('visual questions', () => {
  it('has one shape that differs from the rest in exactly the way that is announced', () => {
    for (const difficulty of DIFFICULTIES) {
      for (let round = 0; round < 100; round++) {
        const { oddIndex, options, reason } = createVisualQuestion(difficulty);
        if (reason.kind !== 'visual') throw new Error('expected a visual reason');
        const visuals = options.map((option) => option.visual);
        const odd = visuals[oddIndex];
        const others = visuals.filter((_, index) => index !== oddIndex);

        expect(options).toHaveLength(OPTIONS_BY_DIFFICULTY[difficulty]);
        expect(new Set(others.map((visual) => JSON.stringify(visual))).size).toBe(1);
        expect(odd?.[reason.difference]).not.toBe(others[0]?.[reason.difference]);

        const unchanged = (['colour', 'shape', 'size'] as const).filter(
          (key) => key !== reason.difference
        );

        for (const key of unchanged) expect(odd?.[key]).toBe(others[0]?.[key]);
      }
    }
  });

  it('gets harder: shape on easy, colour on medium, size on hard', () => {
    expect(createVisualQuestion('easy').reason).toEqual({ difference: 'shape', kind: 'visual' });
    expect(createVisualQuestion('medium').reason).toEqual({ difference: 'colour', kind: 'visual' });
    expect(createVisualQuestion('hard').reason).toEqual({ difference: 'size', kind: 'visual' });
  });
});

describe('buildQuestions', () => {
  it('builds a run that mixes word, number and visual challenges', () => {
    const questions = buildQuestions(GROUPS, 'medium');
    const kinds = questions.map((entry) => entry.kind);

    expect(questions).toHaveLength(QUESTIONS_PER_RUN);

    for (const kind of ['word', 'number', 'visual']) {
      expect(kinds.filter((entry) => entry === kind).length).toBeGreaterThanOrEqual(3);
    }
  });

  it('puts the challenges in a different order each time', () => {
    const orders = new Set<string>();

    for (let round = 0; round < 12; round++) {
      orders.add(
        buildQuestions(GROUPS, 'easy')
          .map((entry) => entry.kind)
          .join()
      );
    }

    expect(orders.size).toBeGreaterThan(1);
  });
});

describe('playing a run', () => {
  const run = () => createRun([question(1), question(2)]);

  it('scores a right answer with a bonus for the seconds left', () => {
    const next = answerQuestion(run(), 1, 7, 10);

    expect(next.lastAnswer).toEqual({
      isCorrect: true,
      points: BASE_POINTS + 7,
      responseSeconds: 3,
      selectedIndex: 1,
    });
    expect(next.score).toBe(BASE_POINTS + 7);
    expect(next.correctCount).toBe(1);
  });

  it('scores nothing for a wrong answer, and counts a timeout as the full time', () => {
    const wrong = answerQuestion(run(), 0, 4, 10);
    const late = answerQuestion(run(), null, 0, 10);

    expect(wrong.score).toBe(0);
    expect(wrong.lastAnswer?.responseSeconds).toBe(6);
    expect(late.lastAnswer).toEqual({
      isCorrect: false,
      points: 0,
      responseSeconds: 10,
      selectedIndex: null,
    });
  });

  it('tracks the average response time', () => {
    let state = run();
    expect(averageResponseSeconds(state)).toBe(0);

    state = advance(answerQuestion(state, 1, 7, 10));
    state = answerQuestion(state, 0, 4, 10);

    expect(averageResponseSeconds(state)).toBe(4.5);
  });

  it('accepts only one answer per question and finishes after the last', () => {
    let state = answerQuestion(run(), 1, 5, 10);
    expect(answerQuestion(state, 1, 5, 10)).toBe(state);

    state = advance(state);
    state = advance(answerQuestion(state, 2, 5, 10));

    expect(state.phase).toBe('finished');
  });

  it('does not move on before the question is answered', () => {
    const state = run();

    expect(advance(state)).toBe(state);
  });
});

describe('parseGroups', () => {
  it('drops groups that are too small to build a question from', () => {
    const tiny: WordGroup = { id: 'tiny', items: ['one', 'two'], name: 'tiny' };

    expect(parseGroups([...GROUPS, tiny])).toHaveLength(GROUPS.length);
  });
});

describe('groups that overlap', () => {
  const dogs: WordGroup = {
    id: 'dogs',
    items: ['poodle', 'beagle', 'boxer', 'collie', 'husky', 'pug'],
    name: 'dog breeds',
  };

  const mammals: WordGroup = {
    id: 'mammals',
    items: ['horse', 'cow', 'sheep', 'lion', 'tiger', 'bear'],
    name: 'mammals',
    overlaps: ['dogs'],
  };

  const tools: WordGroup = {
    id: 'tools',
    items: ['saw', 'drill', 'wrench', 'pliers', 'axe', 'chisel'],
    name: 'tools',
  };

  it('are never mixed, because the odd word would belong to both', () => {
    for (let round = 0; round < 200; round++) {
      const { reason } = createWordQuestion([dogs, mammals, tools], 'easy');
      const names = reason.kind === 'word' ? [reason.groupName, reason.oddGroupName] : [];

      expect(names).toContain('tools');
    }
  });
});
