import type { HangmanFigureProps } from './hangman-figure';

export const HANGMAN_FIGURE_STUB: HangmanFigureProps = {
  drawn: ['head', 'body', 'leftArm', 'rightArm', 'leftLeg', 'rightLeg'],
  label: 'The figure so far: 6 of 6 parts',
  look: {
    accentColor: '#e5534b',
    age: 'young',
    bottom: 'trousers',
    bottomColor: '#3f5f95',
    facialHair: 'none',
    gender: 'man',
    glasses: 'round',
    hairColor: '#4a2f20',
    hairstyle: 'short',
    headwear: 'none',
    neckwear: 'scarf',
    shoeColor: '#f5f3ff',
    skinTone: '#f0c08f',
    top: 'tshirt',
    topColor: '#2fbf8f',
  },
  missCount: 2,
  outcome: 'playing',
};
