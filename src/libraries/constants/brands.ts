import type { Difficulty } from '@/types/game';

export interface Brand {
  clue: string;
  level: Difficulty;
  name: string;
  sector: BrandSector;
}

export type BrandSector = 'drink' | 'fashion' | 'food' | 'retail' | 'tech' | 'transport';

/**
 * Brands are described, never pictured: a clue names what the company is known for without its name.
 * Distractors come from the same sector so the round is about knowledge, not elimination.
 */
export const BRANDS: readonly Brand[] = [
  {
    clue: 'A red can of fizzy cola first sold in Atlanta in 1886.',
    level: 'easy',
    name: 'Coca-Cola',
    sector: 'drink',
  },
  {
    clue: 'The cola that has long been the main rival of the red can.',
    level: 'easy',
    name: 'Pepsi',
    sector: 'drink',
  },
  {
    clue: 'A green mermaid-style logo marks this coffee chain.',
    level: 'easy',
    name: 'Starbucks',
    sector: 'drink',
  },
  {
    clue: 'Energy drink whose slogan says it gives you wings.',
    level: 'easy',
    name: 'Red Bull',
    sector: 'drink',
  },
  {
    clue: 'Lemon-lime soda with a green bottle, and a rival of 7 Up.',
    level: 'medium',
    name: 'Sprite',
    sector: 'drink',
  },
  {
    clue: 'Orange soda sold in a bottle with a wide mouth.',
    level: 'medium',
    name: 'Fanta',
    sector: 'drink',
  },
  {
    clue: 'A Swiss company behind the instant coffee in a red mug.',
    level: 'medium',
    name: 'Nescafé',
    sector: 'drink',
  },
  {
    clue: 'Italian coffee maker famous for stovetop moka pots, with a moustached man on the logo.',
    level: 'hard',
    name: 'Bialetti',
    sector: 'drink',
  },
  {
    clue: 'Two golden arches over a fast-food counter.',
    level: 'easy',
    name: "McDonald's",
    sector: 'food',
  },
  {
    clue: 'A fast-food chain whose founder is a colonel with white hair.',
    level: 'easy',
    name: 'KFC',
    sector: 'food',
  },
  {
    clue: 'Sub sandwiches made fresh while you choose the fillings.',
    level: 'easy',
    name: 'Subway',
    sector: 'food',
  },
  {
    clue: 'Chocolate spread in a jar, made in Alba, Italy.',
    level: 'easy',
    name: 'Nutella',
    sector: 'food',
  },
  {
    clue: 'A Swiss chocolate bar shaped like mountain peaks.',
    level: 'medium',
    name: 'Toblerone',
    sector: 'food',
  },
  {
    clue: 'Chocolate-covered wafer fingers you can break in two.',
    level: 'medium',
    name: 'KitKat',
    sector: 'food',
  },
  {
    clue: 'Colourful candies that melt in your mouth, not in your hand.',
    level: 'medium',
    name: "M&M's",
    sector: 'food',
  },
  {
    clue: 'Pizza chain started in Michigan, known for delivery in 30 minutes.',
    level: 'medium',
    name: "Domino's",
    sector: 'food',
  },
  {
    clue: 'A Belgian chocolatier known for pralines, sold in gold boxes.',
    level: 'hard',
    name: 'Godiva',
    sector: 'food',
  },
  {
    clue: 'Danish brand of butter cookies in a blue tin that often holds sewing supplies.',
    level: 'hard',
    name: 'Royal Dansk',
    sector: 'food',
  },
  {
    clue: 'Fast-food chain from Quebec that serves poutine.',
    level: 'hard',
    name: 'Harvey’s',
    sector: 'food',
  },
  {
    clue: 'A swoosh on trainers and the slogan "Just do it".',
    level: 'easy',
    name: 'Nike',
    sector: 'fashion',
  },
  {
    clue: 'Three stripes run down the side of these sports shoes.',
    level: 'easy',
    name: 'Adidas',
    sector: 'fashion',
  },
  {
    clue: 'A Spanish fast-fashion giant founded in A Coruña.',
    level: 'medium',
    name: 'Zara',
    sector: 'fashion',
  },
  {
    clue: 'A Swedish chain known for affordable fashion and its red logo.',
    level: 'medium',
    name: 'H&M',
    sector: 'fashion',
  },
  {
    clue: 'Italian luxury house with interlocking double G logo.',
    level: 'medium',
    name: 'Gucci',
    sector: 'fashion',
  },
  {
    clue: 'A leaping cat sits on the shoes of this German sportswear brand.',
    level: 'medium',
    name: 'Puma',
    sector: 'fashion',
  },
  {
    clue: 'Japanese casual wear brand that sells basic, affordable clothing in red-and-white stores.',
    level: 'hard',
    name: 'Uniqlo',
    sector: 'fashion',
  },
  {
    clue: 'A British trench coat with a check lining, worn by soldiers and models.',
    level: 'hard',
    name: 'Burberry',
    sector: 'fashion',
  },
  {
    clue: 'A small crocodile is stitched onto the polo shirts of this French brand.',
    level: 'hard',
    name: 'Lacoste',
    sector: 'fashion',
  },
  {
    clue: 'A bitten fruit is the mark of this phone and computer maker.',
    level: 'easy',
    name: 'Apple',
    sector: 'tech',
  },
  { clue: 'A search engine that became a verb.', level: 'easy', name: 'Google', sector: 'tech' },
  {
    clue: 'A Korean maker of Galaxy phones and televisions.',
    level: 'easy',
    name: 'Samsung',
    sector: 'tech',
  },
  {
    clue: 'A streaming service that began by mailing DVDs.',
    level: 'easy',
    name: 'Netflix',
    sector: 'tech',
  },
  {
    clue: 'Japanese company that made the PlayStation.',
    level: 'medium',
    name: 'Sony',
    sector: 'tech',
  },
  {
    clue: 'Four coloured squares form the logo of this software company.',
    level: 'medium',
    name: 'Microsoft',
    sector: 'tech',
  },
  {
    clue: 'A Swedish music streaming service in green and black.',
    level: 'medium',
    name: 'Spotify',
    sector: 'tech',
  },
  {
    clue: 'A Chinese company whose Mi brand makes phones and gadgets.',
    level: 'hard',
    name: 'Xiaomi',
    sector: 'tech',
  },
  {
    clue: 'A Finnish company that once led the mobile phone market with its Snake game.',
    level: 'hard',
    name: 'Nokia',
    sector: 'tech',
  },
  {
    clue: 'A Swedish furniture retailer that sells flat-pack with Allen keys.',
    level: 'easy',
    name: 'IKEA',
    sector: 'retail',
  },
  {
    clue: 'An online store that began by selling books and now ships everything.',
    level: 'easy',
    name: 'Amazon',
    sector: 'retail',
  },
  {
    clue: 'Danish toy brand famous for interlocking plastic bricks.',
    level: 'easy',
    name: 'LEGO',
    sector: 'retail',
  },
  {
    clue: 'German discount supermarket chain with a blue-and-yellow logo.',
    level: 'medium',
    name: 'Lidl',
    sector: 'retail',
  },
  {
    clue: 'A big-box retailer with a red bullseye logo.',
    level: 'medium',
    name: 'Target',
    sector: 'retail',
  },
  {
    clue: 'A Danish variety store known for cheap, quirky gadgets and stationery.',
    level: 'hard',
    name: 'Flying Tiger',
    sector: 'retail',
  },
  {
    clue: 'Japanese chain whose name means "no brand quality goods".',
    level: 'hard',
    name: 'Muji',
    sector: 'retail',
  },
  {
    clue: 'An American discount chain with a blue sign and yellow spark.',
    level: 'hard',
    name: 'Walmart',
    sector: 'retail',
  },
  {
    clue: 'A ride-hailing app that began in San Francisco with a black logo.',
    level: 'easy',
    name: 'Uber',
    sector: 'transport',
  },
  {
    clue: 'A Japanese car maker whose name is spelled with three overlapping ovals.',
    level: 'easy',
    name: 'Toyota',
    sector: 'transport',
  },
  {
    clue: 'German luxury cars with a three-pointed star on the grille.',
    level: 'easy',
    name: 'Mercedes-Benz',
    sector: 'transport',
  },
  {
    clue: 'An electric car maker founded by an entrepreneur with a Roadster in space.',
    level: 'medium',
    name: 'Tesla',
    sector: 'transport',
  },
  {
    clue: 'Italian sports cars with a prancing horse on a yellow shield.',
    level: 'medium',
    name: 'Ferrari',
    sector: 'transport',
  },
  {
    clue: 'A Swedish carmaker known for safety, with a diagonal bar across its round logo.',
    level: 'medium',
    name: 'Volvo',
    sector: 'transport',
  },
  {
    clue: 'A British motorbike maker once ridden by Steve McQueen.',
    level: 'hard',
    name: 'Triumph',
    sector: 'transport',
  },
  {
    clue: 'A Czech carmaker with a winged arrow badge.',
    level: 'hard',
    name: 'Škoda',
    sector: 'transport',
  },
  {
    clue: 'A Dutch airline with a crown in its logo.',
    level: 'hard',
    name: 'KLM',
    sector: 'transport',
  },
  {
    clue: 'A bottled water brand named after a French spring, sold in a clear bottle.',
    level: 'medium',
    name: 'Evian',
    sector: 'drink',
  },
  {
    clue: 'A Dutch-born lager whose green bottles are sold across the world.',
    level: 'medium',
    name: 'Heineken',
    sector: 'drink',
  },
  {
    clue: 'A golden-arched chain that sells burgers and fries in almost every country.',
    level: 'easy',
    name: "McDonald's",
    sector: 'food',
  },
  {
    clue: 'A Swiss chocolate-and-snacks company that also makes instant coffee and baby food.',
    level: 'medium',
    name: 'Nestlé',
    sector: 'food',
  },
];
