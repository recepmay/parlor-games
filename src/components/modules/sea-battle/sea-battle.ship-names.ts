import type { ShipId } from './sea-battle.logic';

/** The translation key of each ship's name. */
export const SHIP_NAME_KEYS = {
  ferry: 'play.seaBattle.shipFerry',
  freighter: 'play.seaBattle.shipFreighter',
  tanker: 'play.seaBattle.shipTanker',
  trawler: 'play.seaBattle.shipTrawler',
  tug: 'play.seaBattle.shipTug',
} as const satisfies Record<ShipId, string>;
