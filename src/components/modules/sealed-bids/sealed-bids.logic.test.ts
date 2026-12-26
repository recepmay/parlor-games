import { describe, expect, it } from 'vitest';

import { BID_CAP, ITEM_IDS, ITEMS, VALUE_SPREAD } from './sealed-bids.items';
import {
  buildLots,
  conditionFor,
  cpuBid,
  initialStanding,
  isValidBid,
  judgeMatch,
  type Lot,
  LOT_COUNT,
  maxBid,
  resolveRound,
  STARTING_CHIPS,
  worth,
} from './sealed-bids.logic';

const lot = (value: number, tier: Lot['tier'] = 'fine'): Lot => ({
  art: '📿',
  condition: 'good',
  id: 'pearl-necklace',
  tier,
  value,
});

describe('sealed bids items', () => {
  it('every item can be bid on up to a ceiling above its highest possible value', () => {
    expect(ITEMS.map((itemDef) => itemDef.id).sort()).toEqual([...ITEM_IDS].sort());
    ITEMS.forEach((item) =>
      expect(BID_CAP[item.tier], item.id).toBeGreaterThan(Math.ceil(item.base * (1 + VALUE_SPREAD)))
    );
  });

  it('values sit within the spread and range from a few coins to over a hundred', () => {
    const values = ITEMS.flatMap((item) => Array.from({ length: 100 }, () => item.base));
    expect(Math.min(...values)).toBeLessThanOrEqual(2);
    expect(Math.max(...values)).toBeGreaterThanOrEqual(100);

    for (let index = 0; index < 40; index++) {
      buildLots().forEach((otherLot) => {
        const base = ITEMS.find((item) => item.id === otherLot.id)!.base;
        expect(otherLot.value).toBeGreaterThanOrEqual(
          Math.max(1, Math.floor(base * (1 - VALUE_SPREAD)))
        );
        expect(otherLot.value).toBeLessThanOrEqual(Math.ceil(base * (1 + VALUE_SPREAD)));
        expect(otherLot.value).toBeLessThan(BID_CAP[otherLot.tier]);
      });
    }
  });

  it('deals six different lots covering junk through to a rare treasure', () => {
    for (let index = 0; index < 40; index++) {
      const lots = buildLots();
      expect(lots).toHaveLength(LOT_COUNT);
      expect(new Set(lots.map((otherLot) => otherLot.id)).size).toBe(LOT_COUNT);
      expect(lots.some((otherLot) => otherLot.tier === 'junk')).toBe(true);
      expect(lots.some((otherLot) => otherLot.tier === 'rare')).toBe(true);
    }
  });

  it('labels condition from the value against the usual price', () => {
    expect(conditionFor(36, 45)).toBe('worn');
    expect(conditionFor(45, 45)).toBe('good');
    expect(conditionFor(52, 45)).toBe('pristine');
  });
});

describe('sealed bids rules', () => {
  it('caps the bid by tier and by the chips you hold', () => {
    expect(maxBid(150, 'junk')).toBe(10);
    expect(maxBid(150, 'fine')).toBe(90);
    expect(maxBid(150, 'rare')).toBe(150);
    expect(maxBid(6, 'fine')).toBe(6);
    expect(isValidBid(10, 150, 'junk')).toBe(true);
    expect(isValidBid(11, 150, 'junk')).toBe(false);
    expect(isValidBid(2.5, 150, 'fine')).toBe(false);
    expect(isValidBid(-1, 150, 'fine')).toBe(false);
  });

  it('the higher bid wins the item, pays its bid, and the loser keeps their chips', () => {
    const { result, standing } = resolveRound(initialStanding(), lot(48), 40, 31);
    expect(result.winner).toBe('you');
    expect(standing.youChips).toBe(STARTING_CHIPS - 40);
    expect(standing.youHaul).toBe(48);
    expect(standing.cpuChips).toBe(STARTING_CHIPS);
    expect(worth(standing.youChips, standing.youHaul)).toBe(STARTING_CHIPS + 8);
  });

  it('overpaying loses money: winning a 2-coin sock for 9 costs 7', () => {
    const { standing } = resolveRound(initialStanding(), lot(2, 'junk'), 9, 1);
    expect(worth(standing.youChips, standing.youHaul)).toBe(STARTING_CHIPS - 7);
  });

  it('a tie leaves the item unsold and costs nobody anything', () => {
    const { result, standing } = resolveRound(initialStanding(), lot(48), 20, 20);
    expect(result.winner).toBe('none');
    expect(standing).toEqual(initialStanding());
  });

  it('whoever is worth more at the end wins', () => {
    expect(judgeMatch({ cpuChips: 120, cpuHaul: 20, youChips: 40, youHaul: 130 })).toBe('win');
    expect(judgeMatch({ cpuChips: 90, cpuHaul: 45, youChips: 100, youHaul: 30 })).toBe('lose');
    expect(judgeMatch({ cpuChips: 90, cpuHaul: 40, youChips: 100, youHaul: 30 })).toBe('draw');
  });

  it('the CPU bids within the tier ceiling and its chips, scaled to what the item is worth', () => {
    for (let index = 0; index < 300; index++) {
      const sock = cpuBid(150, lot(2, 'junk'), 'easy');
      expect(sock).toBeGreaterThanOrEqual(0);
      expect(sock).toBeLessThanOrEqual(10);
      expect(cpuBid(7, lot(45), 'easy')).toBeLessThanOrEqual(7);
    }

    const average = (value: number, tier: Lot['tier']) =>
      Array.from({ length: 200 }, () => cpuBid(150, lot(value, tier), 'hard')).reduce(
        (sum, value) => sum + value,
        0
      ) / 200;

    expect(average(2, 'junk')).toBeLessThan(3);
    expect(average(45, 'fine')).toBeGreaterThan(30);
    expect(average(45, 'fine')).toBeLessThan(45);
  });
});
