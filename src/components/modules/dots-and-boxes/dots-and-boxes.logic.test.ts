import { describe, expect, it } from 'vitest';

import {
  availableEdges,
  BOXES,
  boxesOfEdge,
  chooseCpuEdge,
  drawEdge,
  EDGE_COUNT,
  edgesOfBox,
  emptyGame,
  horizontalEdge,
  isOver,
  scores,
  verticalEdge,
} from './dots-and-boxes.logic';

describe('dots and boxes geometry', () => {
  it('has the right number of edges and boxes for a 5 by 5 dot grid', () => {
    expect(EDGE_COUNT).toBe(40);
    expect(emptyGame().boxes).toHaveLength(16);
  });

  it('gives each box four distinct edges and each edge one or two boxes', () => {
    for (let box = 0; box < BOXES * BOXES; box++) {
      expect(new Set(edgesOfBox(box)).size).toBe(4);
    }

    for (let edge = 0; edge < EDGE_COUNT; edge++) {
      const bordering = boxesOfEdge(edge);
      expect(bordering.length).toBeGreaterThanOrEqual(1);
      expect(bordering.length).toBeLessThanOrEqual(2);
      bordering.forEach((box) => expect(edgesOfBox(box)).toContain(edge));
    }
  });

  it('puts border edges on one box and inner edges on two', () => {
    expect(boxesOfEdge(horizontalEdge(0, 0))).toEqual([0]);
    expect(boxesOfEdge(horizontalEdge(1, 0))).toEqual([0, BOXES]);
    expect(boxesOfEdge(verticalEdge(0, 0))).toEqual([0]);
    expect(boxesOfEdge(verticalEdge(0, 1))).toEqual([0, 1]);
  });
});

describe('dots and boxes play', () => {
  it('claims a box when its fourth side is drawn, and only then', () => {
    let game = emptyGame();
    const [top, bottom, left, right] = edgesOfBox(0) as [number, number, number, number];

    for (const edge of [top, bottom, left]) {
      const move = drawEdge(game, edge, 1);
      expect(move.claimed).toEqual([]);
      game = move.game;
    }

    const final = drawEdge(game, right, 2);

    expect(final.claimed).toEqual([0]);
    expect(final.game.boxes[0]).toBe(2);
    expect(scores(final.game)).toEqual({ 1: 0, 2: 1 });
  });

  it('claims two boxes with a single edge when it completes both', () => {
    let game = emptyGame();
    const shared = verticalEdge(0, 1);
    const others = [...edgesOfBox(0), ...edgesOfBox(1)].filter((edge) => edge !== shared);
    for (const edge of others) game = drawEdge(game, edge, 1).game;

    expect(drawEdge(game, shared, 1).claimed).toEqual([0, 1]);
  });

  it('refuses to draw the same edge twice', () => {
    const game = drawEdge(emptyGame(), 3, 1).game;

    expect(() => drawEdge(game, 3, 2)).toThrow();
  });

  it('is over only when every box is claimed', () => {
    let game = emptyGame();
    expect(isOver(game)).toBe(false);
    for (let edge = 0; edge < EDGE_COUNT; edge++) game = drawEdge(game, edge, 1).game;

    expect(isOver(game)).toBe(true);
    expect(scores(game)).toEqual({ 1: 16, 2: 0 });
    expect(availableEdges(game)).toEqual([]);
  });
});

describe('dots and boxes CPU', () => {
  const almostBox = () => {
    let game = emptyGame();
    const [top, bottom, left, right] = edgesOfBox(5) as [number, number, number, number];
    for (const edge of [top, bottom, left]) game = drawEdge(game, edge, 1).game;

    return { game, right };
  };

  it('takes a box that is on offer on medium and hard', () => {
    const { game, right } = almostBox();

    expect(chooseCpuEdge(game, 'medium')).toBe(right);
    expect(chooseCpuEdge(game, 'hard')).toBe(right);
  });

  it('avoids giving the opponent a third side when a safe edge exists', () => {
    let game = emptyGame();
    const [top, bottom] = edgesOfBox(5) as [number, number, number, number];
    game = drawEdge(drawEdge(game, top, 1).game, bottom, 2).game;
    const unsafe = edgesOfBox(5).filter((edge) => game.edges[edge] === 0);

    for (let attempt = 0; attempt < 20; attempt++) {
      expect(unsafe).not.toContain(chooseCpuEdge(game, 'hard'));
    }
  });

  it('always returns an edge that can still be drawn', () => {
    let game = emptyGame();

    for (let turn = 0; turn < 30; turn++) {
      const edge = chooseCpuEdge(game, 'easy');
      expect(availableEdges(game)).toContain(edge);
      game = drawEdge(game, edge, 1).game;
    }
  });
});
