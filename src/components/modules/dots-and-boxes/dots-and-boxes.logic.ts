import type { Difficulty } from '@/types/game';

import { chance, pick } from '@/libraries/utilities/random';

/** Dots per side. The board has (DOTS − 1)² boxes. */
export const DOTS = 5;
export const BOXES = DOTS - 1;

const HORIZONTAL_COUNT = DOTS * BOXES;
export const EDGE_COUNT = HORIZONTAL_COUNT * 2;

/** Who drew each edge (0 = not drawn) and who owns each box. */
export interface Game {
  boxes: readonly Owner[];
  edges: readonly Owner[];
}

export interface Move {
  claimed: number[];
  game: Game;
}
export type Owner = 0 | Player;

export type Player = 1 | 2;

/** How likely the easy CPU is to take a box that is on offer. */
const EASY_TAKE_CHANCE = 0.6;

export function availableEdges(game: Game): number[] {
  const open: number[] = [];
  game.edges.forEach((owner, edge) => {
    if (owner === 0) open.push(edge);
  });
  return open;
}

/** The (one or two) boxes an edge borders. */
export function boxesOfEdge(edge: number): number[] {
  if (edge < HORIZONTAL_COUNT) {
    const row = Math.floor(edge / BOXES);
    const column = edge % BOXES;
    return [row - 1, row]
      .filter((boxRow) => boxRow >= 0 && boxRow < BOXES)
      .map((boxRow) => boxRow * BOXES + column);
  }
  const local = edge - HORIZONTAL_COUNT;
  const row = Math.floor(local / DOTS);
  const column = local % DOTS;
  return [column - 1, column]
    .filter((boxColumn) => boxColumn >= 0 && boxColumn < BOXES)
    .map((boxColumn) => row * BOXES + boxColumn);
}

export function chooseCpuEdge(game: Game, difficulty: Difficulty): number {
  const open = availableEdges(game);
  if (open.length === 0) throw new Error('There is no edge left to draw');
  const scoring = open.filter((edge) => claimedBy(game, edge) > 0);
  if (scoring.length > 0 && (difficulty !== 'easy' || chance(EASY_TAKE_CHANCE))) {
    return pick(scoring);
  }
  if (difficulty === 'easy') return pick(open);
  // Avoid drawing a third side of a box, which hands the opponent a box.
  const safe = open.filter((edge) => !givesAwayBox(game, edge));
  if (safe.length > 0) return pick(safe);
  if (difficulty === 'medium') return pick(open);
  // Every move gives something away: give away as little as possible.
  let fewest = Infinity;
  let cheapest: number[] = [];
  for (const edge of open) {
    const cost = greedyCapture(drawEdge(game, edge, 1).game);
    if (cost < fewest) {
      fewest = cost;
      cheapest = [edge];
    } else if (cost === fewest) cheapest.push(edge);
  }
  return pick(cheapest);
}

/** Draw an edge for `player` and claim every box it completes. */
export function drawEdge(game: Game, edge: number, player: Player): Move {
  if (edge < 0 || edge >= EDGE_COUNT) throw new Error(`Edge ${edge} is not on the board`);
  if (game.edges[edge] !== 0) throw new Error(`Edge ${edge} is already drawn`);
  const edges = game.edges.map((owner, index) => (index === edge ? player : owner));
  const boxes = [...game.boxes];
  const claimed: number[] = [];
  for (const box of boxesOfEdge(edge)) {
    if (boxes[box] === 0 && edgesOfBox(box).every((boxEdge) => edges[boxEdge] !== 0)) {
      boxes[box] = player;
      claimed.push(box);
    }
  }
  return { claimed, game: { boxes, edges } };
}

/** The four edges around a box: top, bottom, left, right. */
export function edgesOfBox(box: number): number[] {
  const row = Math.floor(box / BOXES);
  const column = box % BOXES;
  return [
    horizontalEdge(row, column),
    horizontalEdge(row + 1, column),
    verticalEdge(row, column),
    verticalEdge(row, column + 1),
  ];
}

export function emptyGame(): Game {
  return {
    boxes: Array<Owner>(BOXES * BOXES).fill(0),
    edges: Array<Owner>(EDGE_COUNT).fill(0),
  };
}

export function horizontalEdge(row: number, column: number): number {
  return row * BOXES + column;
}

export function isOver(game: Game): boolean {
  return game.boxes.every((owner) => owner !== 0);
}

export function other(player: Player): Player {
  return player === 1 ? 2 : 1;
}

export function scores(game: Game): Record<Player, number> {
  return {
    1: game.boxes.filter((owner) => owner === 1).length,
    2: game.boxes.filter((owner) => owner === 2).length,
  };
}

export function verticalEdge(row: number, column: number): number {
  return HORIZONTAL_COUNT + row * DOTS + column;
}

/** How many boxes drawing this edge would complete. */
function claimedBy(game: Game, edge: number): number {
  return drawEdge(game, edge, 1).claimed.length;
}

/** Would drawing this edge leave a neighbouring box with three sides? */
function givesAwayBox(game: Game, edge: number): boolean {
  return boxesOfEdge(edge).some((box) => {
    if (game.boxes[box] !== 0) return false;
    const drawn = edgesOfBox(box).filter((boxEdge) => game.edges[boxEdge] !== 0).length;
    return drawn === 2;
  });
}

/** How many boxes an opponent could take in a row from this position. */
function greedyCapture(game: Game): number {
  let current = game;
  let taken = 0;
  for (;;) {
    const scoring = availableEdges(current).find((edge) => claimedBy(current, edge) > 0);
    if (scoring === undefined) return taken;
    const move = drawEdge(current, scoring, 2);
    taken += move.claimed.length;
    current = move.game;
  }
}
