'use client';

import classNames from 'classnames';
import { type ReactNode, useCallback, useEffect, useId, useRef, useState } from 'react';

import type { RoomController, RoomState } from '@/libraries/hooks/use-room-session';

import Heading from '@/components/atoms/heading/heading';
import Text from '@/components/atoms/text/text';
import ButtonLink from '@/components/molecules/button-link/button-link';
import OutcomeToast from '@/components/molecules/outcome-toast/outcome-toast';
import ResultPanel from '@/components/molecules/result-panel/result-panel';
import StandingsList from '@/components/molecules/standings-list/standings-list';
import GameActions from '@/components/organisms/game-actions/game-actions';
import GameRules from '@/components/organisms/game-rules/game-rules';
import GameSettings from '@/components/organisms/game-settings/game-settings';
import OnlineStage from '@/components/organisms/online-stage/online-stage';
import RelayMatch from '@/components/organisms/relay-match/relay-match';
import RoomChat from '@/components/organisms/room-chat/room-chat';
import RoomPanel from '@/components/organisms/room-panel/room-panel';
import GameLoader from '@/components/utilities/game-loader/game-loader';
import { type GameSlug, getGame } from '@/libraries/constants/games';
import { hasFiveLevels } from '@/libraries/constants/level-games';
import { useT } from '@/libraries/contexts/i18n-context';
import { ScorePanelContext } from '@/libraries/contexts/score-panel-context';
import { SettingsPanelContext } from '@/libraries/contexts/settings-panel-context';
import { StatusPanelContext } from '@/libraries/contexts/status-panel-context';
import { useGamePreference } from '@/libraries/hooks/use-game-preference';
import { useHeightFloor } from '@/libraries/hooks/use-height-floor';
import { usePlayerNames } from '@/libraries/hooks/use-player-names';
import { useRoundResult } from '@/libraries/hooks/use-round-result';
import { buildChatLines } from '@/libraries/utilities/chat-lines';
import { rememberRecentGame } from '@/libraries/utilities/recent-games';
import { isPresent } from '@/libraries/utilities/room-session';
import {
  clampPartySize,
  createRoster,
  MAX_PARTY_PLAYERS,
  MIN_PARTY_PLAYERS,
} from '@/libraries/utilities/roster';
import { type GameResult, isDifficulty, type Level, type PlayMode } from '@/types/game';

import styles from './game-template.module.scss';

/**
 * The frame around every game: title, difficulty/mode pickers, the stage,
 * the end-of-match panel, and the rules. Games only report `onFinish`.
 */
/** The daily game: one game with fixed settings on a course that is the same for everybody. */
export interface DailyRun {
  onFinish: (result: GameResult) => void;
  onShare: () => void;
  /** Shown where the settings of a game are, because there is nothing to choose. */
  panel: ReactNode;
  seed: number;
  shareLabel: string;
}

export interface GameTemplateProps {
  /** Set on the page of the daily game. */
  daily?: DailyRun;
  /** Set when the game is played in an online room: the room page owns the room and passes it in. */
  room?: RoomController;
  slug: GameSlug;
}

const NO_ROOM_STATE: RoomState = { phase: 'idle' };

function GameTemplate({ daily, room, slug }: GameTemplateProps) {
  const { list, maybe, t } = useT();
  const meta = getGame(slug);
  const { preference, savePreference } = useGamePreference(slug);
  // The last choices are remembered per game. A mode the game no longer has is ignored.
  const chosenDifficulty: Level =
    preference.difficulty && (hasFiveLevels(slug) || isDifficulty(preference.difficulty))
      ? preference.difficulty
      : 'medium';
  const difficulty = daily ? 'medium' : chosenDifficulty;
  const savedMode = meta?.modes.find((value) => value === preference.mode && value !== 'online');
  // A game starts in the first mode it lists, which is `cpu` for every game that has a CPU opponent.
  // Inside an online room the mode is always `online`, and the room page has already chosen the game.
  const mode: PlayMode = room ? 'online' : daily ? 'solo' : (savedMode ?? meta?.modes[0] ?? 'cpu');
  const [partySize, setPartySize] = useState(MIN_PARTY_PLAYERS);
  const { names, setName } = usePlayerNames();
  const [runId, setRunId] = useState(0);
  const [infoTarget, setInfoTarget] = useState<HTMLElement | null>(null);
  const [settingsTarget, setSettingsTarget] = useState<HTMLElement | null>(null);
  const [scoreTarget, setScoreTarget] = useState<HTMLElement | null>(null);
  const stageHeadingId = useId();
  const stageBoxRef = useRef<HTMLDivElement>(null);
  const stageContentRef = useRef<HTMLDivElement>(null);
  useHeightFloor(stageBoxRef, stageContentRef, `${slug}:${mode}:${difficulty}`);

  useEffect(() => rememberRecentGame(slug), [slug]);

  const restart = useCallback(() => {
    setRunId((id) => id + 1);
  }, []);

  // People who share a device have no personal record: only a match against the game itself counts.
  const isShared = mode === 'local' || mode === 'party';
  const isOnline = mode === 'online';
  const onlineState = room?.state ?? NO_ROOM_STATE;
  const { handleFinish, record, result, roundKey } = useRoundResult({
    isShared,
    isTurnGame: meta?.scoreRanking === undefined,
    onlineState,
    runId,
    slug,
  });

  const defaultName = (position: number) =>
    position < 0 ? t('common.cpu') : t('players.defaultName', { number: position + 1 });
  const maxPlayers = meta?.maxPlayers ?? MAX_PARTY_PLAYERS;
  const roster = createRoster({
    humanCount: clampPartySize(partySize, maxPlayers),
    mode,
    nameFor: defaultName,
    names,
  });
  // A game played for a score can be played by turns by any number of people, on one device, and
  // by any number of people at once, each on their own.
  const isRelay = (isShared || isOnline) && meta?.scoreRanking !== undefined;
  // Online, the host chose the difficulty when making the room, and everybody plays that one.
  const activeDifficulty = onlineState.phase === 'ready' ? onlineState.room.difficulty : difficulty;

  if (!meta) return null;

  // Optional alternate name. Add `games.<slug>.aka` to a locale to show it again.
  const aka = maybe(`games.${slug}.aka`);

  const headline = result
    ? (result.headline ??
      (isShared ? t(`result.local.${result.outcome}`) : t(`result.${result.outcome}`)))
    : '';

  const backRow = (
    <div className={styles.topRow}>
      <ButtonLink className={styles.back} href="/#games" icon="back" size="sm" variant="ghost">
        {t('game.back')}
      </ButtonLink>
      <GameActions slug={slug} />
    </div>
  );

  const header = (
    <header className={styles.header}>
      <Heading as="h1" size="xl">
        {t(`games.${slug}.title`)}
      </Heading>
      <Text size="lg" tone="muted">
        {t(`games.${slug}.tagline`)}
      </Text>
      {aka && (
        <Text size="sm" tone="faint">
          {aka} · {t('game.originalName')}
        </Text>
      )}
    </header>
  );

  const stage = (
    <section aria-labelledby={stageHeadingId} className={styles.stage} data-keeps-colours>
      <h2 className="visuallyHidden" id={stageHeadingId}>
        {t('game.stageLabel')}
      </h2>
      {/* The game's score board is moved in here: a header band across the top of the card. */}
      <div className={styles.scorePanel} ref={setScoreTarget} />
      <div className={styles.stageBody}>
        <div ref={stageBoxRef}>
          <div className={styles.stageContent} ref={stageContentRef}>
            {room ? (
              <OnlineStage
                difficulty={activeDifficulty}
                key={roundKey}
                onFinish={handleFinish}
                online={room.online}
                ranking={meta.scoreRanking}
                reportScore={room.reportScore}
                slug={slug}
                state={room.state}
              />
            ) : isRelay && meta.scoreRanking ? (
              <RelayMatch
                difficulty={difficulty}
                key={`${runId}:${mode}:${difficulty}`}
                onFinish={handleFinish}
                ranking={meta.scoreRanking}
                roster={roster}
                slug={slug}
              />
            ) : (
              <GameLoader
                difficulty={difficulty}
                // A remembered choice arrives after the first render, and a game reads it only at its start.
                key={`${runId}:${mode}:${difficulty}`}
                mode={mode}
                onFinish={(next) => {
                  handleFinish(next);
                  daily?.onFinish(next);
                }}
                players={roster}
                seed={daily?.seed}
                slug={slug}
              />
            )}
          </div>
        </div>
      </div>
    </section>
  );

  // In a room only the host starts the next match, with enough people here. For everybody else the
  // way out of a finished match is out of the room; the host takes the room back to its lobby.
  const roomActions = (() => {
    if (!room || onlineState.phase !== 'ready') return null;
    if (!onlineState.isHost) {
      return {
        back: { label: t('room.leave'), onClick: room.leave },
        waitingLabel: t('room.waitingForRematch'),
      };
    }
    const joined = onlineState.room.seats.filter(isPresent).length;
    const needed = onlineState.room.minSeats;
    return {
      back: { label: t('room.backToLobby'), onClick: room.returnToLobby },
      waitingLabel: joined < needed ? t('room.waitingForPlayers', { joined, needed }) : undefined,
    };
  })();

  const resultPanel = result && (
    <ResultPanel
      backAction={roomActions?.back}
      headline={headline}
      onPlayAgain={room ? room.start : restart}
      outcome={result.outcome}
      playAgainLabel={t('game.playAgain')}
      shareAction={daily && { label: daily.shareLabel, onClick: daily.onShare }}
      summary={result.summary}
      waitingLabel={roomActions?.waitingLabel}
    />
  );

  const rules = (
    <GameRules
      heading={t('game.howToPlay')}
      note={t(`games.${slug}.note`)}
      rules={list(`games.${slug}.rules`)}
    />
  );

  // Two columns: the title, round info and settings on the left, the whole right side for the game.
  // On narrow screens the columns stack in reading order: round info, settings, game, rules.
  return (
    <StatusPanelContext value={infoTarget}>
      <SettingsPanelContext value={settingsTarget}>
        <ScorePanelContext value={scoreTarget}>
          <div className={classNames(styles.split, room && styles.splitInRoom)}>
            <div className={styles.splitControls}>
              {!room && backRow}
              {header}
              {/* One place of a fixed height for both, so that neither ever moves the rest of the page. */}
              <div
                className={classNames(
                  styles.moment,
                  (room || daily) && styles.momentWithMoreActions,
                  result && styles.momentDone
                )}
              >
                <aside aria-label={t('game.infoLabel')} className={styles.info}>
                  <p className={styles.infoTitle}>{t('game.infoLabel')}</p>
                  <div className={styles.infoTarget} ref={setInfoTarget} />
                  <p className={styles.infoHint}>{t('game.infoEmpty')}</p>
                </aside>
                {resultPanel}
              </div>
              {room ? (
                onlineState.phase === 'ready' && (
                  <RoomPanel
                    localSeatId={onlineState.localSeatId}
                    onLeave={room.leave}
                    room={onlineState.room}
                    slotRef={setSettingsTarget}
                  />
                )
              ) : daily ? (
                daily.panel
              ) : (
                <GameSettings
                  difficulty={difficulty}
                  game={meta}
                  mode={mode}
                  names={names}
                  onDifficultyChange={(next) => {
                    savePreference({ difficulty: next });
                    restart();
                  }}
                  onModeChange={(next) => {
                    savePreference({ mode: next });
                    restart();
                  }}
                  onNameChange={setName}
                  onPartySizeChange={(next) => {
                    setPartySize(next);
                    restart();
                  }}
                  onRestart={restart}
                  record={record}
                  roster={roster}
                  slotRef={setSettingsTarget}
                />
              )}
              {room && onlineState.phase === 'ready' && (
                <RoomChat
                  lines={buildChatLines(
                    room.chat,
                    onlineState.room.seats,
                    onlineState.localSeatId,
                    t('room.chatSomeone')
                  )}
                  onSend={room.sendChat}
                />
              )}
            </div>
            <div className={styles.splitStage}>
              {stage}
              {result?.standings && (
                <StandingsList label={t('players.standings')} standings={result.standings} />
              )}
            </div>
            <div className={styles.splitAfter}>{rules}</div>
          </div>
        </ScorePanelContext>
      </SettingsPanelContext>
      {result && result.outcome !== 'draw' && (
        <OutcomeToast
          key={runId}
          subtitle={isShared ? result.summary : result.headline}
          title={isShared ? headline : t(`result.banner.${result.outcome}`)}
          tone={result.outcome}
        />
      )}
    </StatusPanelContext>
  );
}

GameTemplate.displayName = 'GameTemplate';

export default GameTemplate;
