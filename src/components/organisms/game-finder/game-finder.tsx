'use client';

import dynamic from 'next/dynamic';
import { useRef, useState } from 'react';

import PanelMenu from '@/components/molecules/panel-menu/panel-menu';
import { useT } from '@/libraries/contexts/i18n-context';
import { useWindowKey } from '@/libraries/hooks/browser/use-window-key';

/** Only downloaded by who opens it. */
const FinderPanel = dynamic(() => import('./components/finder-panel'), { ssr: false });

export interface GameFinderProps {
  /** Ctrl or Cmd with K opens it too. For one on a page only. */
  hasShortcut?: boolean;
}

/** The way from any page to any game. */
function GameFinder({ hasShortcut = false }: GameFinderProps) {
  const { t } = useT();
  const panel = useRef<HTMLDivElement>(null);
  const [isOpen, setIsOpen] = useState(false);

  useWindowKey(
    'keydown',
    (event) => {
      if (event.key.toLowerCase() !== 'k' || !(event.ctrlKey || event.metaKey)) return;
      if (event.altKey || event.shiftKey || event.repeat) return;
      event.preventDefault();
      panel.current?.togglePopover();
    },
    { allowInInputs: true, enabled: hasShortcut }
  );

  return (
    <PanelMenu icon="search" onOpenChange={setIsOpen} panelRef={panel} title={t('finder.open')}>
      {isOpen && <FinderPanel onLeave={() => panel.current?.hidePopover()} />}
    </PanelMenu>
  );
}

GameFinder.displayName = 'GameFinder';

export default GameFinder;
