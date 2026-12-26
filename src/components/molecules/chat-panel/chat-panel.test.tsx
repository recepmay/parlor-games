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
    expect(screen.getByText('Slow down a little.')).toBeInTheDocument();
  });

  it('does not send an empty message', () => {
    render(<ChatPanel {...CHAT_PANEL_STUB} />);

    expect(screen.getByRole('button', { name: 'Send message' })).toBeDisabled();
  });

  it('has no box to write in when only reactions are allowed', () => {
    render(<ChatPanel {...CHAT_PANEL_STUB} isReactionsOnly />);

    expect(screen.queryByLabelText('Message')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Thumbs up' })).toBeInTheDocument();
  });

  it('sends a quick reaction with one tap', () => {
    const onSend = vi.fn().mockReturnValue(true);
    render(<ChatPanel {...CHAT_PANEL_STUB} onSend={onSend} />);

    fireEvent.click(screen.getByRole('button', { name: 'Thumbs up' }));

    expect(onSend).toHaveBeenCalledWith('👍');
  });

  const BORIS_LINE = {
    authorName: 'Boris',
    authorTone: 'cpu',
    id: 3,
    isOwn: false,
    text: 'Hello?',
  } as const;

  it('counts and previews lines from others that arrive while it is closed', () => {
    const { rerender } = render(<ChatPanel {...CHAT_PANEL_STUB} />);
    const toggle = screen.getByRole('button', { name: /^Chat/ });

    rerender(
      <ChatPanel
        {...CHAT_PANEL_STUB}
        lines={[
          ...CHAT_PANEL_STUB.lines,
          BORIS_LINE,
          { authorName: 'Ada', authorTone: 'you', id: 4, isOwn: true, text: 'Mine' },
        ]}
      />
    );

    expect(toggle).toHaveTextContent('1 new');
    expect(screen.getByRole('status')).toHaveTextContent('Boris Hello?');
    fireEvent.click(toggle);
    expect(toggle).not.toHaveTextContent('new');
    fireEvent.click(screen.getByRole('button', { name: 'Close chat' }));
    expect(toggle).not.toHaveTextContent('new');
    expect(toggle).toHaveFocus();
  });

  it('closes with Escape and keeps its keys away from the game', () => {
    const onWindowKey = vi.fn();
    window.addEventListener('keydown', onWindowKey);
    render(<ChatPanel {...CHAT_PANEL_STUB} />);
    const toggle = screen.getByRole('button', { name: /^Chat/ });
    fireEvent.click(toggle);

    fireEvent.keyDown(screen.getByRole('button', { name: 'Thumbs up' }), { key: ' ' });
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    fireEvent.keyDown(screen.getByLabelText('Message'), { key: 'Escape' });

    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(onWindowKey).not.toHaveBeenCalled();
    window.removeEventListener('keydown', onWindowKey);
  });

  it('has no accessibility violations', async () => {
    const { container } = render(<ChatPanel {...CHAT_PANEL_STUB} />);

    expect(await axe(container)).toHaveNoViolations();
  });
});
