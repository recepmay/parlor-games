import type { Leveled } from '@/libraries/utilities/levels';

export interface TypingPhrase extends Leveled {
  text: string;
}

/** Plain lowercase-and-punctuation sentences; harder levels are longer and use less common letters. */
export const TYPING_PHRASES: readonly TypingPhrase[] = [
  { level: 'easy', text: 'the cat sat on the warm mat' },
  { level: 'easy', text: 'we play games after school' },
  { level: 'easy', text: 'a red kite flew over the hill' },
  { level: 'easy', text: 'she can run very fast' },
  { level: 'easy', text: 'my dog likes to dig holes' },
  { level: 'easy', text: 'open the door and come in' },
  { level: 'easy', text: 'the sun is out today' },
  { level: 'easy', text: 'we ate soup and bread' },
  { level: 'medium', text: 'a quick brown fox jumps over the lazy dog' },
  { level: 'medium', text: 'the train to the coast leaves at nine' },
  { level: 'medium', text: 'she packed her bag and walked to the station' },
  { level: 'medium', text: 'good friends make a long road feel short' },
  { level: 'medium', text: 'we watched the storm roll over the lake' },
  { level: 'medium', text: 'he kept a small notebook in his coat pocket' },
  { level: 'medium', text: 'the bakery on the corner opens before dawn' },
  { level: 'medium', text: 'every morning the harbour fills with fishing boats' },
  { level: 'hard', text: 'jackdaws love my big sphinx of quartz, said the gardener, quizzically.' },
  { level: 'hard', text: 'the committee postponed its decision until the following wednesday.' },
  { level: 'hard', text: 'an extraordinary silence settled over the crowded, rain-soaked square.' },
  { level: 'hard', text: 'she rehearsed the complicated speech twelve times before breakfast.' },
  { level: 'hard', text: 'experienced mountaineers rarely underestimate unpredictable weather.' },
  { level: 'hard', text: 'quietly, the librarian rearranged seventy-three dusty encyclopaedias.' },
  { level: 'hard', text: 'a thoughtful reply, however brief, is worth more than a hasty one.' },
  { level: 'hard', text: 'the lighthouse keeper recorded every passing vessel in his logbook.' },
];
