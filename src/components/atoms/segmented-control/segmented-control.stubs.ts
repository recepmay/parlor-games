import type { SegmentedControlProps } from './segmented-control';

export const SEGMENTED_CONTROL_STUB: SegmentedControlProps<'easy' | 'hard' | 'medium'> = {
  label: 'Difficulty',
  onChange: () => undefined,
  options: [
    { label: 'Easy', value: 'easy' },
    { label: 'Medium', value: 'medium' },
    { label: 'Hard', value: 'hard' },
  ],
  value: 'easy',
};
