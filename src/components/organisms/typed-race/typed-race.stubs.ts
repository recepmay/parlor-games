import type { TypedRaceProps } from './typed-race';

export const TYPED_RACE_STUB: TypedRaceProps = {
  difficulty: 'easy',
  items: [{ answer: 'Paris', id: 'france', prompt: 'Capital of France?' }],
  onFinish: () => undefined,
};
