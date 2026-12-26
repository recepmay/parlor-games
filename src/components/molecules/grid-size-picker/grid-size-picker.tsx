import SegmentedControl from '@/components/atoms/segmented-control/segmented-control';
import SettingsSlot from '@/components/atoms/settings-slot/settings-slot';
import { useT } from '@/libraries/contexts/i18n-context';

export interface GridSizePickerProps<Size extends number> {
  onChange: (size: Size) => void;
  size: Size;
  sizes: readonly Size[];
}

/** Lets the player choose how big a square puzzle is. It sits with the other settings of the game. */
function GridSizePicker<Size extends number>({ onChange, size, sizes }: GridSizePickerProps<Size>) {
  const { t } = useT();

  const changeSize = (value: string) => {
    const chosenSize = sizes.find((option) => String(option) === value);
    if (chosenSize !== undefined) onChange(chosenSize);
  };

  return (
    <SettingsSlot>
      <SegmentedControl
        label={t('play.gridSize.label')}
        onChange={changeSize}
        options={sizes.map((option) => ({
          label: t('play.gridSize.option', { size: option }),
          value: String(option),
        }))}
        value={String(size)}
      />
    </SettingsSlot>
  );
}

GridSizePicker.displayName = 'GridSizePicker';

export default GridSizePicker;
