import type { SelectProps } from './select';

export const SELECT_STUB: SelectProps<'history' | 'science' | 'sport'> = {
  label: 'Topic',
  onChange: () => undefined,
  options: [
    { label: 'Science', value: 'science' },
    { label: 'History', value: 'history' },
    { label: 'Sport', value: 'sport' },
  ],
  value: 'science',
};
