import { COUNTRIES, type Country } from '@/libraries/constants/game-data/countries';
import { buildOptions } from '@/libraries/utilities/game/choices';
import { drawFresh } from '@/libraries/utilities/game/fresh-picks';
import { chance } from '@/libraries/utilities/game/random';

export const ROUND_COUNT = 10;

export interface CapitalQuestion {
  country: Country;
  /** capitalOf: "What is the capital of X?" · countryOf: "Y is the capital of which country?" */
  direction: Direction;
  options: Country[];
}

export type Direction = 'capitalOf' | 'countryOf';

/** Capitals that appear for more than one country would make an answer ambiguous. */
const AMBIGUOUS = new Set(
  COUNTRIES.map((country) => country.capital).filter(
    (capital, _, all) => all.filter((otherCapital) => otherCapital === capital).length > 1
  )
);

export function buildQuestions(
  count = ROUND_COUNT,
  pool: readonly Country[] = COUNTRIES
): CapitalQuestion[] {
  const usable = pool.filter((country) => !AMBIGUOUS.has(country.capital));

  return drawFresh({ keyOf: (country) => country.code, scope: 'capitals' }, usable, count).map(
    (country) => {
      const direction: Direction = chance(0.5) ? 'capitalOf' : 'countryOf';

      const label = (otherCountry: Country) =>
        direction === 'capitalOf' ? otherCountry.capital : otherCountry.name;

      return {
        country,
        direction,
        options: buildOptions(
          country,
          usable,
          label,
          4,
          (otherCountry) => otherCountry.region === country.region
        ),
      };
    }
  );
}
