import { type ReactNode, useContext } from 'react';
import { createPortal } from 'react-dom';

import { SettingsPanelContext } from '@/libraries/contexts/settings-panel-context';

export interface SettingsSlotProps {
  children: ReactNode;
}

/** Marks a game's own settings. In the two-column layout they move to the left column, next to the other settings. */
function SettingsSlot({ children }: SettingsSlotProps) {
  const panel = useContext(SettingsPanelContext);

  return panel ? createPortal(children, panel) : children;
}

SettingsSlot.displayName = 'SettingsSlot';

export default SettingsSlot;
