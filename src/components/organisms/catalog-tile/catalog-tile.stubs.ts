import { type GameMeta, getGame } from '@/libraries/constants/games';

import type { CatalogTileProps } from './catalog-tile';

export const CATALOG_TILE_STUB: CatalogTileProps = { game: getGame('tic-tac-toe') as GameMeta };
