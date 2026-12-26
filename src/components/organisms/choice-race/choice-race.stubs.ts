import type { ChoiceRaceProps } from './choice-race';

export const CHOICE_RACE_STUB: ChoiceRaceProps = {
  difficulty: 'easy',
  onFinish: () => undefined,
  questions: [
    {
      correctId: 'paris',
      id: 'france',
      options: [
        { id: 'paris', label: 'Paris' },
        { id: 'rome', label: 'Rome' },
      ],
      prompt: 'Capital of France?',
    },
  ],
};
