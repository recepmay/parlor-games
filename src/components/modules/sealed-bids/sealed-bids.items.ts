/**
 * Lots are grouped into tiers. The tier sets how high you can bid for the item,
 * so a dirty sock never offers a 150-coin bid slider and a treasure chest never stops at 10.
 */
export type Tier = 'fine' | 'junk' | 'rare' | 'small';

/** Highest bid allowed per tier. Always above the dearest possible value in the tier. */
export const BID_CAP: Record<Tier, number> = { fine: 90, junk: 10, rare: 200, small: 30 };

export const ITEM_IDS = [
  'dirty-sock',
  'old-boot',
  'rubber-duck',
  'teddy-bear',
  'brass-lantern',
  'pocket-watch',
  'pearl-necklace',
  'ancient-vase',
  'diamond-ring',
  'diamond',
  'golden-crown',
  'treasure-chest',
] as const;

export interface ItemDef {
  /** An emoji, or `chest` for the drawn treasure chest. */
  art: string;
  /** Typical value in coins. Each copy on the table is worth somewhere within ±20% of this. */
  base: number;
  id: ItemId;
  tier: Tier;
}

export type ItemId = (typeof ITEM_IDS)[number];

export const ITEMS: readonly ItemDef[] = [
  { art: '🧦', base: 2, id: 'dirty-sock', tier: 'junk' },
  { art: '🥾', base: 4, id: 'old-boot', tier: 'junk' },
  { art: '🦆', base: 8, id: 'rubber-duck', tier: 'small' },
  { art: '🧸', base: 14, id: 'teddy-bear', tier: 'small' },
  { art: '🏮', base: 20, id: 'brass-lantern', tier: 'small' },
  { art: '⌚', base: 30, id: 'pocket-watch', tier: 'fine' },
  { art: '📿', base: 45, id: 'pearl-necklace', tier: 'fine' },
  { art: '🏺', base: 55, id: 'ancient-vase', tier: 'fine' },
  { art: '💍', base: 70, id: 'diamond-ring', tier: 'fine' },
  { art: '💎', base: 110, id: 'diamond', tier: 'rare' },
  { art: '👑', base: 130, id: 'golden-crown', tier: 'rare' },
  { art: 'chest', base: 150, id: 'treasure-chest', tier: 'rare' },
];

/** The largest share by which a copy's value can stray from `base`. */
export const VALUE_SPREAD = 0.2;
