'use client';

import classNames from 'classnames';
import { type FormEvent, useEffect, useId, useRef, useState } from 'react';

import type { SeatTone } from '@/types/players';

import Icon from '@/components/atoms/icon/icon';
import { MAX_CHAT_LENGTH } from '@/libraries/utilities/room-protocol';

import styles from './chat-panel.module.scss';

export interface ChatLine {
  authorName: string;
  authorTone: SeatTone;
  id: number;
  isOwn: boolean;
  text: string;
}

export interface ChatPanelProps {
  emptyLabel: string;
  inputLabel: string;
  /** Starts open. A chat that can be closed shows how many lines came in while it was. */
  isOpenAtStart?: boolean;
  /** Names the whole panel, for example "Chat". */
  label: string;
  lines: readonly ChatLine[];
  /** Sends a line. Returns false when it was refused (too many lines too fast), and the draft stays. */
  onSend: (text: string) => boolean;
  /** Said when a line was refused. */
  rateLimitLabel: string;
  reactions: readonly ChatReaction[];
  /** Names the group of reactions, for example "Quick reactions". */
  reactionsLabel: string;
  sendLabel: string;
  /** Says how many lines are new, for example "2 new". Already translated. */
  unreadLabel: (count: number) => string;
}

export interface ChatReaction {
  /** Names the reaction for a screen reader, for example "Thumbs up". Already translated. */
  label: string;
  /** What is sent: one emoji. */
  symbol: string;
}

/** How close to the end of the list, in pixels, still counts as "reading the newest lines". */
const NEAR_BOTTOM_DISTANCE = 24;

/**
 * A small chat for the people in a room. It can be folded away, and then shows a count of the lines
 * written by others since it was last open. New lines are announced politely to screen readers,
 * and the list stays pinned to the newest line unless the reader has scrolled up to read.
 */
function ChatPanel({
  emptyLabel,
  inputLabel,
  isOpenAtStart = true,
  label,
  lines,
  onSend,
  rateLimitLabel,
  reactions,
  reactionsLabel,
  sendLabel,
  unreadLabel,
}: ChatPanelProps) {
  const [draft, setDraft] = useState('');
  const [isOpen, setIsOpen] = useState(isOpenAtStart);
  // Lines already there when the panel first appears were seen elsewhere, for example in the lobby.
  const [seenLineId, setSeenLineId] = useState(lines.at(-1)?.id ?? 0);
  const [isRefused, setIsRefused] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const isPinnedToBottom = useRef(true);
  const bodyId = useId();

  const newestLineId = lines.at(-1)?.id ?? 0;
  const unreadCount = isOpen
    ? 0
    : lines.filter((line) => !line.isOwn && line.id > seenLineId).length;

  // Everything in the chat counts as read up to the moment it is folded away.
  const toggle = () => {
    if (isOpen) setSeenLineId(newestLineId);
    setIsOpen(!isOpen);
  };

  useEffect(() => {
    const list = listRef.current;
    if (list && isOpen && isPinnedToBottom.current) list.scrollTop = list.scrollHeight;
  }, [isOpen, lines]);

  const rememberScrollPosition = () => {
    const list = listRef.current;
    if (!list) return;
    const distanceFromBottom = list.scrollHeight - list.scrollTop - list.clientHeight;
    isPinnedToBottom.current = distanceFromBottom < NEAR_BOTTOM_DISTANCE;
  };

  const send = (text: string): boolean => {
    const isSent = onSend(text);
    setIsRefused(!isSent);
    if (isSent) isPinnedToBottom.current = true;
    return isSent;
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (draft.trim() && send(draft)) setDraft('');
  };

  return (
    <section aria-label={label} className={styles.root}>
      <h2 className={styles.title}>
        <button
          aria-controls={bodyId}
          aria-expanded={isOpen}
          className={styles.toggle}
          onClick={toggle}
          type="button"
        >
          <Icon
            className={classNames(styles.chevron, isOpen && styles.chevronOpen)}
            name="chevron"
            size={16}
          />
          <span>{label}</span>
          {unreadCount > 0 && <span className={styles.badge}>{unreadLabel(unreadCount)}</span>}
        </button>
      </h2>
      <div className={styles.body} hidden={!isOpen} id={bodyId}>
        <div
          aria-live="polite"
          className={styles.list}
          onScroll={rememberScrollPosition}
          ref={listRef}
          role="log"
          // A scrolling region has to be reachable by keyboard, or its older lines cannot be read.
          // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
          tabIndex={0}
        >
          {lines.length === 0 && <p className={styles.empty}>{emptyLabel}</p>}
          {lines.map((line) => (
            <p
              className={styles.line}
              data-own={line.isOwn}
              data-tone={line.authorTone}
              key={line.id}
            >
              <span className={styles.author}>{line.authorName}</span>
              <span className={styles.text}>{line.text}</span>
            </p>
          ))}
        </div>
        <div aria-label={reactionsLabel} className={styles.reactions} role="group">
          {reactions.map((reaction) => (
            <button
              aria-label={reaction.label}
              className={styles.reaction}
              key={reaction.symbol}
              onClick={() => send(reaction.symbol)}
              type="button"
            >
              {reaction.symbol}
            </button>
          ))}
        </div>
        <form className={styles.form} onSubmit={submit}>
          <input
            aria-label={inputLabel}
            autoComplete="off"
            className={styles.input}
            enterKeyHint="send"
            maxLength={MAX_CHAT_LENGTH}
            onChange={(event) => setDraft(event.target.value)}
            value={draft}
          />
          <button
            aria-label={sendLabel}
            className={styles.send}
            disabled={!draft.trim()}
            type="submit"
          >
            <Icon name="send" size={18} />
          </button>
        </form>
        {isRefused && (
          <p className={styles.refused} role="status">
            {rateLimitLabel}
          </p>
        )}
      </div>
    </section>
  );
}

ChatPanel.displayName = 'ChatPanel';

export default ChatPanel;
