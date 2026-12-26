import type { GridSizePickerProps } from './grid-size-picker';

export const GRID_SIZE_PICKER_STUB: GridSizePickerProps<6 | 8 | 10> = {
  onChange: () => undefined,
  size: 6,
  sizes: [6, 8, 10],
};
