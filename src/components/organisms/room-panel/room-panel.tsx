'use client';

import type { Room } from '@/types/room';

import ControlField from '@/components/atoms/control-field/control-field';
import Button from '@/components/molecules/button/button';
import SeatList from '@/components/molecules/seat-list/seat-list';
import SettingsFold from '@/components/molecules/settings-fold/settings-fold';
import { useT } from '@/libraries/contexts/i18n-context';

import styles from './room-panel.module.scss';

export interface RoomPanelProps {
  localSeatId: string;
  onLeave: () => void;
  room: Room;
  /** Receives the place where a game draws its own settings. */
  slotRef: (element: HTMLElement | null) => void;
}

/** Beside an online match: who is in the room, and the way out. */
function RoomPanel({ localSeatId, onLeave, room, slotRef }: RoomPanelProps) {
  const { t } = useT();

  return (
    <SettingsFold
      summary={room.seats.map((seat) => seat.name).join(', ')}
      title={t('room.playersShort')}
    >
      <ControlField label={t('room.players')} labelId="room-players-label">
        <SeatList
          awayLabel={t('room.away')}
          hostLabel={t('room.host')}
          hostSeatId={room.hostSeatId}
          label={t('room.players')}
          leftLabel={t('room.left')}
          localSeatId={localSeatId}
          seats={room.seats}
          watchingLabel={t('room.watchingTag')}
          youLabel={t('room.you')}
        />
      </ControlField>

      <div className={styles.slot} ref={slotRef} />

      <Button fullWidth icon="leave" onClick={onLeave} variant="secondary">
        {t('room.leave')}
      </Button>
    </SettingsFold>
  );
}

RoomPanel.displayName = 'RoomPanel';

export default RoomPanel;
