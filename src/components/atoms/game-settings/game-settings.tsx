import { type ReactNode, useContext } from 'react';
import { createPortal } from 'react-dom';

import { SettingsPanelContext } from '@/libraries/contexts/settings-panel-context';

export interface GameSettingsProps {
  children: ReactNode;
}

/** Marks a game's own settings. In the two-column layout they move to the left column, next to the other settings. */
function GameSettings({ children }: GameSettingsProps) {
  const panel = useContext(SettingsPanelContext);

  return panel ? createPortal(children, panel) : children;
}

GameSettings.displayName = 'GameSettings';

export default GameSettings;
