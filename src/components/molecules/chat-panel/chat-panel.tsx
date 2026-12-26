'use client';

import classNames from 'classnames';
import { type FormEvent, useEffect, useId, useRef, useState } from 'react';

import type { ChatLine } from '@/types/room';

import Icon from '@/components/atoms/icon/icon';
import { MAX_CHAT_LENGTH } from '@/libraries/utilities/online/room-protocol';

import styles from './chat-panel.module.scss';

export interface ChatPanelProps {
  closeLabel: string;
  emptyLabel: string;
  inputLabel: string;
  /** Leaves out the box to write in. */
  isReactionsOnly?: boolean;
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

/** How long the note about sending too fast stays. */
const REFUSED_MILLISECONDS = 4000;

/**
 * The chat of a match. Its size never depends on how much has been said: the lines scroll inside.
 * On wide screens it is always open beside the game. On narrow ones it is a button
 * that opens a sheet, and a line that arrives while it is closed shows for a moment.
 */
function ChatPanel({
  closeLabel,
  emptyLabel,
  inputLabel,
  isReactionsOnly = false,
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
  const [isOpen, setIsOpen] = useState(false);
  const [seenLineId, setSeenLineId] = useState(lines.at(-1)?.id ?? 0);
  const [isRefused, setIsRefused] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const isPinnedToBottom = useRef(true);
  const panelId = useId();

  const unreadLines = isOpen ? [] : lines.filter((line) => !line.isOwn && line.id > seenLineId);
  const newestUnreadLine = unreadLines.at(-1);

  const open = () => {
    isPinnedToBottom.current = true;
    setIsOpen(true);
  };

  // Everything in the chat counts as read up to the moment it is closed.
  const close = () => {
    setSeenLineId(lines.at(-1)?.id ?? 0);
    setIsOpen(false);
    toggleRef.current?.focus({ preventScroll: true });
  };

  const latestClose = useRef(close);
  useEffect(() => {
    latestClose.current = close;
  });

  useEffect(() => {
    if (isOpen) listRef.current?.focus({ preventScroll: true });
  }, [isOpen]);

  useEffect(() => {
    const list = listRef.current;
    if (list && isPinnedToBottom.current) list.scrollTop = list.scrollHeight;
    // The note about sending too fast takes room from the list, which must not hide the newest line.
  }, [isOpen, isRefused, lines]);

  useEffect(() => {
    if (!isRefused) return;
    const timer = setTimeout(() => setIsRefused(false), REFUSED_MILLISECONDS);

    return () => clearTimeout(timer);
  }, [isRefused]);

  // Games listen for keys on the whole window. A key pressed in the chat is for the chat only.
  useEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;

    const keepKey = (event: KeyboardEvent) => {
      event.stopPropagation();
      if (event.type === 'keydown' && event.key === 'Escape' && isOpen) latestClose.current();
    };

    panel.addEventListener('keydown', keepKey);
    panel.addEventListener('keyup', keepKey);

    return () => {
      panel.removeEventListener('keydown', keepKey);
      panel.removeEventListener('keyup', keepKey);
    };
  }, [isOpen]);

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
    <section aria-label={label}>
      <div className={classNames(styles.dock, isOpen && styles.dockHidden)}>
        <div role="status">
          {newestUnreadLine && (
            <p className={styles.preview} key={newestUnreadLine.id}>
              {/* eslint-disable-next-line react/jsx-newline -- one line of text */}
              <strong>{newestUnreadLine.authorName}</strong> {newestUnreadLine.text}
            </p>
          )}
        </div>

        <button
          aria-controls={panelId}
          aria-expanded={isOpen}
          className={styles.toggle}
          onClick={open}
          ref={toggleRef}
          type="button"
        >
          <Icon name="chat" />

          <span className="visuallyHidden">{label}</span>

          {unreadLines.length > 0 && (
            <span className={styles.badge}>
              <span aria-hidden="true">{unreadLines.length}</span>

              <span className="visuallyHidden">{unreadLabel(unreadLines.length)}</span>
            </span>
          )}
        </button>
      </div>

      <div
        className={classNames(styles.panel, isOpen && styles.panelOpen)}
        id={panelId}
        ref={panelRef}
      >
        <div className={styles.head}>
          <h2 className={styles.title}>{label}</h2>

          <button aria-label={closeLabel} className={styles.close} onClick={close} type="button">
            <Icon name="close" />
          </button>
        </div>

        <div
          aria-live="polite"
          className={styles.list}
          onScroll={rememberScrollPosition}
          ref={listRef}
          role="log"
          // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- a scrolling region has to be reachable by keyboard, or its older lines cannot be read
          tabIndex={0}
        >
          {lines.length === 0 && <p className={styles.empty}>{emptyLabel}</p>}

          {lines.map((line, position) => {
            const previousLine = lines[position - 1];

            const isSameAuthor =
              previousLine?.authorName === line.authorName && previousLine.isOwn === line.isOwn;

            return (
              <p
                className={styles.line}
                data-own={line.isOwn}
                data-tone={line.authorTone}
                key={line.id}
              >
                {/* The colour and side say who is talking; the name is written once per turn. */}
                <span className={line.isOwn || isSameAuthor ? 'visuallyHidden' : styles.author}>
                  {line.authorName}
                </span>

                <span className={styles.text}>{line.text}</span>
              </p>
            );
          })}
        </div>

        {isRefused && (
          <p className={styles.refused} role="status">
            {rateLimitLabel}
          </p>
        )}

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

        {!isReactionsOnly && (
          <form className={styles.form} onSubmit={submit}>
            <input
              aria-label={inputLabel}
              autoComplete="off"
              className={styles.input}
              enterKeyHint="send"
              maxLength={MAX_CHAT_LENGTH}
              onChange={(event) => setDraft(event.target.value)}
              placeholder={inputLabel}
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
        )}
      </div>
    </section>
  );
}

ChatPanel.displayName = 'ChatPanel';

export default ChatPanel;
