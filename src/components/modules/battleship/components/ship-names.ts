import type { ShipId } from '../battleship.logic';

/** The translation key of each ship's name. */
export const SHIP_NAME_KEYS = {
  battleship: 'play.battleship.shipBattleship',
  carrier: 'play.battleship.shipCarrier',
  cruiser: 'play.battleship.shipCruiser',
  destroyer: 'play.battleship.shipDestroyer',
  submarine: 'play.battleship.shipSubmarine',
} as const satisfies Record<ShipId, string>;
