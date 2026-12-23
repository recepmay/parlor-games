// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import ChatPanel from './chat-panel';
import { CHAT_PANEL_STUB } from './chat-panel.stubs';

describe('ChatPanel', () => {
  it('shows who said what', () => {
    render(<ChatPanel {...CHAT_PANEL_STUB} />);

    expect(screen.getByRole('log')).toHaveTextContent('AdaReady?');
    expect(screen.getByRole('log')).toHaveTextContent('BorisAlways.');
  });

  it('says so when nobody has written yet', () => {
    render(<ChatPanel {...CHAT_PANEL_STUB} lines={[]} />);

    expect(screen.getByText('No messages yet.')).toBeInTheDocument();
  });

  it('sends a message and clears the box', () => {
    const onSend = vi.fn().mockReturnValue(true);
    render(<ChatPanel {...CHAT_PANEL_STUB} onSend={onSend} />);
    const input = screen.getByLabelText('Message');

    fireEvent.change(input, { target: { value: 'Good game' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send message' }));

    expect(onSend).toHaveBeenCalledWith('Good game');
    expect(input).toHaveValue('');
  });

  it('keeps the draft and says so when the line was refused', () => {
    render(<ChatPanel {...CHAT_PANEL_STUB} onSend={() => false} />);
    const input = screen.getByLabelText('Message');

    fireEvent.change(input, { target: { value: 'spam' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send message' }));

    expect(input).toHaveValue('spam');
    expect(screen.getByRole('status')).toHaveTextContent('Slow down a little.');
  });

  it('does not send an empty message', () => {
    render(<ChatPanel {...CHAT_PANEL_STUB} />);

    expect(screen.getByRole('button', { name: 'Send message' })).toBeDisabled();
  });

  it('sends a quick reaction with one tap', () => {
    const onSend = vi.fn().mockReturnValue(true);
    render(<ChatPanel {...CHAT_PANEL_STUB} onSend={onSend} />);

    fireEvent.click(screen.getByRole('button', { name: 'Thumbs up' }));

    expect(onSend).toHaveBeenCalledWith('👍');
  });

  it('counts lines from others that arrive while it is folded away', () => {
    const { rerender } = render(<ChatPanel {...CHAT_PANEL_STUB} isOpenAtStart />);
    fireEvent.click(screen.getByRole('button', { name: /^Chat/ }));

    rerender(
      <ChatPanel
        {...CHAT_PANEL_STUB}
        isOpenAtStart
        lines={[
          ...CHAT_PANEL_STUB.lines,
          { authorName: 'Boris', authorTone: 'cpu', id: 3, isOwn: false, text: 'Hello?' },
          { authorName: 'Ada', authorTone: 'you', id: 4, isOwn: true, text: 'Mine' },
        ]}
      />
    );

    expect(screen.getByRole('button', { name: /^Chat/ })).toHaveTextContent('1 new');
    fireEvent.click(screen.getByRole('button', { name: /^Chat/ }));
    expect(screen.getByRole('button', { name: /^Chat/ })).not.toHaveTextContent('new');
  });

  it('has no accessibility violations', async () => {
    const { container } = render(<ChatPanel {...CHAT_PANEL_STUB} />);

    expect(await axe(container)).toHaveNoViolations();
  });
});
