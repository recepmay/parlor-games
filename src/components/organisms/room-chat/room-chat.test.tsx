// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';

import RoomChat, { type RoomChatProps } from './room-chat';
import { ROOM_CHAT_STUB } from './room-chat.stubs';

const setup = (props: Partial<RoomChatProps> = {}) =>
  render(
    <I18nProvider>
      <RoomChat {...ROOM_CHAT_STUB} {...props} />
    </I18nProvider>
  );

describe('RoomChat', () => {
  it('has no accessibility violations', async () => {
    const { container } = setup();

    expect(await axe(container)).toHaveNoViolations();
  });

  it('sends a reaction with one press', () => {
    const onSend = vi.fn(() => true);
    setup({ onSend });

    fireEvent.click(screen.getByRole('button', { expanded: false }));
    fireEvent.click(screen.getByRole('button', { name: 'Thumbs up' }));

    expect(onSend).toHaveBeenCalledExactlyOnceWith('👍');
  });
});
