'use client';

import classNames from 'classnames';
import Link from 'next/link';
import { useCallback, useEffect, useId, useRef, useState } from 'react';

import type { RoomController, RoomState } from '@/libraries/hooks/use-room-session';

import Badge from '@/components/atoms/badge/badge';
import ControlField from '@/components/atoms/control-field/control-field';
import Heading from '@/components/atoms/heading/heading';
import Icon from '@/components/atoms/icon/icon';
import SegmentedControl from '@/components/atoms/segmented-control/segmented-control';
import Text from '@/components/atoms/text/text';
import ButtonLink from '@/components/molecules/button-link/button-link';
import Button from '@/components/molecules/button/button';
import OutcomeToast from '@/components/molecules/outcome-toast/outcome-toast';
import PlayerModePicker from '@/components/molecules/player-mode-picker/player-mode-picker';
import ResultPanel from '@/components/molecules/result-panel/result-panel';
import RosterSettings from '@/components/molecules/roster-settings/roster-settings';
import SeatList from '@/components/molecules/seat-list/seat-list';
import GameRules from '@/components/organisms/game-rules/game-rules';
import OnlineStage from '@/components/organisms/online-stage/online-stage';
import RelayMatch from '@/components/organisms/relay-match/relay-match';
import RoomChat from '@/components/organisms/room-chat/room-chat';
import GameLoader from '@/components/utilities/game-loader/game-loader';
import { type GameSlug, getGame } from '@/libraries/constants/games';
import { hasFiveLevels } from '@/libraries/constants/level-games';
import { useT } from '@/libraries/contexts/i18n-context';
import { ScorePanelContext } from '@/libraries/contexts/score-panel-context';
import { SettingsPanelContext } from '@/libraries/contexts/settings-panel-context';
import { StatusPanelContext } from '@/libraries/contexts/status-panel-context';
import { useGamePreference } from '@/libraries/hooks/use-game-preference';
import { usePlayerNames } from '@/libraries/hooks/use-player-names';
import { useRecord } from '@/libraries/hooks/use-record';
import { buildChatLines } from '@/libraries/utilities/chat-lines';
import { rememberRecentGame } from '@/libraries/utilities/recent-games';
import { onlineRoomHref } from '@/libraries/utilities/room-link';
import {
  clampPartySize,
  createRoster,
  MAX_PARTY_PLAYERS,
  MIN_PARTY_PLAYERS,
} from '@/libraries/utilities/roster';
import {
  DIFFICULTIES,
  type GameResult,
  isDifficulty,
  type Level,
  LEVELS,
  type PlayMode,
} from '@/types/game';

import styles from './game-template.module.scss';

/**
 * The frame around every game: title, difficulty/mode pickers, the stage,
 * the end-of-match panel, and the rules. Games only report `onFinish`.
 */
export interface GameTemplateProps {
  /** Set when the game is played in an online room: the room page owns the room and passes it in. */
  room?: RoomController;
  slug: GameSlug;
}

const NO_ROOM_STATE: RoomState = { phase: 'idle' };

function GameTemplate({ room, slug }: GameTemplateProps) {
  const { list, maybe, t } = useT();
  const meta = getGame(slug);
  const { add, record } = useRecord(slug);
  const { preference, savePreference } = useGamePreference(slug);
  // The last choices are remembered per game. A mode the game no longer has is ignored.
  const difficulty: Level =
    preference.difficulty && (hasFiveLevels(slug) || isDifficulty(preference.difficulty))
      ? preference.difficulty
      : 'medium';
  const savedMode = meta?.modes.find((value) => value === preference.mode && value !== 'online');
  // A game starts in the first mode it lists, which is `cpu` for every game that has a CPU opponent.
  // Inside an online room the mode is always `online`, and the room page has already chosen the game.
  const mode: PlayMode = room ? 'online' : (savedMode ?? meta?.modes[0] ?? 'cpu');
  const [partySize, setPartySize] = useState(MIN_PARTY_PLAYERS);
  const { names, setName } = usePlayerNames();
  const [runId, setRunId] = useState(0);
  const [finishedRound, setFinishedRound] = useState<null | {
    result: GameResult;
    roundKey: string;
  }>(null);
  const [infoTarget, setInfoTarget] = useState<HTMLElement | null>(null);
  const [settingsTarget, setSettingsTarget] = useState<HTMLElement | null>(null);
  const [scoreTarget, setScoreTarget] = useState<HTMLElement | null>(null);
  const finishedRoundKey = useRef<null | string>(null);
  const stageHeadingId = useId();
  const settingsId = useId();
  // Only narrow screens fold the settings away, so that the game itself is in view.
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  useEffect(() => rememberRecentGame(slug), [slug]);

  const restart = useCallback(() => {
    setRunId((id) => id + 1);
  }, []);

  // People who share a device have no personal record: only a match against the game itself counts.
  const isShared = mode === 'local' || mode === 'party';
  const isOnline = mode === 'online';
  const onlineState = room?.state ?? NO_ROOM_STATE;
  const onlineMatch = onlineState.phase === 'ready' ? onlineState.match : null;
  // Every run of a game, and every match of an online room, is a round with its own result.
  const roundKey = `${runId}:${onlineMatch?.matchId ?? 0}`;
  const finishedResult = finishedRound?.roundKey === roundKey ? finishedRound.result : null;
  const localSeatId = onlineState.phase === 'ready' ? onlineState.localSeatId : '';
  // A match between two ends when the other person leaves it: the one who stayed wins.
  const hasOpponentLeft =
    onlineState.phase === 'ready' &&
    meta?.scoreRanking === undefined &&
    onlineMatch !== null &&
    onlineState.room.seats.some((seat) => seat.id !== localSeatId && !seat.isConnected);
  const forfeitResult: GameResult | null = hasOpponentLeft
    ? { outcome: 'win', summary: t('room.opponentLeft') }
    : null;
  const result = finishedResult ?? forfeitResult;

  // The game itself never reports a match the other person walked out of, so it is counted here.
  useEffect(() => {
    if (!hasOpponentLeft || finishedRoundKey.current === roundKey) return;
    finishedRoundKey.current = roundKey;
    add('win');
  }, [add, hasOpponentLeft, roundKey]);

  const handleFinish = useCallback(
    (next: GameResult) => {
      if (finishedRoundKey.current === roundKey) return;
      finishedRoundKey.current = roundKey;
      setFinishedRound({ result: next, roundKey });
      if (!isShared) add(next.outcome);
    },
    [add, isShared, roundKey]
  );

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
  // Playing online is started from the room page, so it is not one of the modes picked here.
  const localModes = meta.modes.filter((value) => value !== 'online');

  const headline = result
    ? (result.headline ??
      (isShared ? t(`result.local.${result.outcome}`) : t(`result.${result.outcome}`)))
    : '';

  const changeAndRestart =
    <T,>(setter: (value: T) => void) =>
    (value: T) => {
      setter(value);
      restart();
    };

  const changeMode = (next: PlayMode) => {
    savePreference({ mode: next });
    restart();
  };

  // Opens the catalog with this category's filter already selected.
  const categoryBadge = (
    <Link className={styles.categoryLink} href={`/?category=${meta.category}#games`}>
      <Badge category={meta.category}>{t(`categories.${meta.category}`)}</Badge>
    </Link>
  );

  const restartButton = (
    <Button fullWidth icon="restart" onClick={restart} variant="restart">
      {t('game.restart')}
    </Button>
  );

  const stats = (
    <ControlField label={t('game.stats')}>
      <dl className={styles.statList}>
        <div className={classNames(styles.stat, styles.statWon)}>
          <dt>{t('game.statWon')}</dt>
          <dd>{record.win}</dd>
        </div>
        <div className={classNames(styles.stat, styles.statLost)}>
          <dt>{t('game.statLost')}</dt>
          <dd>{record.lose}</dd>
        </div>
        <div className={classNames(styles.stat, styles.statDrawn)}>
          <dt>{t('game.statDrawn')}</dt>
          <dd>{record.draw}</dd>
        </div>
      </dl>
    </ControlField>
  );

  const backRow = (
    <div className={styles.topRow}>
      <ButtonLink className={styles.back} href="/#games" icon="back" size="sm" variant="ghost">
        {t('game.back')}
      </ButtonLink>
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

  const hasDifficultyPicker =
    meta.hasDifficulty && !isOnline && (!isShared || isRelay || meta.difficultyInLocal);

  const toolbar = (
    <div className={styles.toolbar}>
      <ControlField label={t('game.category')}>{categoryBadge}</ControlField>
      {!room && localModes.length > 1 && (
        <PlayerModePicker
          label={t('game.mode')}
          onChange={changeMode}
          options={localModes.map((value) => ({
            hint: t(`modeHints.${value}`),
            label: t(`modes.${value}`),
            mode: value,
          }))}
          value={mode}
        />
      )}
      {room && onlineState.phase === 'ready' && (
        <ControlField label={t('room.players')} labelId="room-players-label">
          <SeatList
            hostLabel={t('room.host')}
            hostSeatId={onlineState.room.hostSeatId}
            label={t('room.players')}
            leftLabel={t('room.left')}
            localSeatId={onlineState.localSeatId}
            seats={onlineState.room.seats}
            youLabel={t('room.you')}
          />
        </ControlField>
      )}
      {!room && meta.modes.includes('online') && (
        <ButtonLink
          fullWidth
          href={onlineRoomHref(slug)}
          icon="mode-online"
          size="sm"
          variant="accent"
        >
          {t('room.playOnline')}
        </ButtonLink>
      )}
      {isShared && (
        <RosterSettings
          count={roster.length}
          countLabel={t('players.count')}
          isCountEditable={mode === 'party'}
          maximum={Math.max(maxPlayers, MIN_PARTY_PLAYERS)}
          minimum={MIN_PARTY_PLAYERS}
          nameFieldLabel={(position) => t('players.nameField', { number: position + 1 })}
          nameFor={defaultName}
          names={names}
          namesLabel={t('players.names')}
          onCountChange={changeAndRestart(setPartySize)}
          onNameChange={setName}
        />
      )}
      {hasDifficultyPicker && (
        <SegmentedControl
          label={t('game.difficulty')}
          onChange={changeAndRestart((next: Level) => savePreference({ difficulty: next }))}
          options={(hasFiveLevels(slug) ? LEVELS : DIFFICULTIES).map((value) => ({
            label: t(`difficulty.${value}`),
            value,
          }))}
          value={difficulty}
        />
      )}
    </div>
  );

  const settingsSummary = [t(`modes.${mode}`), hasDifficultyPicker && t(`difficulty.${difficulty}`)]
    .filter(Boolean)
    .join(' · ');

  const settingsToggle = (
    <button
      aria-controls={settingsId}
      aria-expanded={isSettingsOpen}
      className={styles.settingsToggle}
      onClick={() => setIsSettingsOpen((isOpen) => !isOpen)}
      type="button"
    >
      <span>{t('game.settings')}</span>
      <span className={styles.settingsSummary}>{settingsSummary}</span>
      <Icon
        className={classNames(styles.settingsChevron, isSettingsOpen && styles.settingsChevronOpen)}
        name="chevron"
      />
    </button>
  );

  const stage = (
    <section aria-labelledby={stageHeadingId} className={styles.stage}>
      <h2 className="visuallyHidden" id={stageHeadingId}>
        {t('game.stageLabel')}
      </h2>
      {/* The game's score board is moved in here: a header band across the top of the card. */}
      <div className={styles.scorePanel} ref={setScoreTarget} />
      <div className={styles.stageBody}>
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
            onFinish={handleFinish}
            players={roster}
            slug={slug}
          />
        )}
      </div>
    </section>
  );

  const infoPanel = (
    <aside
      aria-label={t('game.infoLabel')}
      // The result panel takes the info panel's place once the match is over.
      className={classNames(styles.info, result && styles.infoDone)}
    >
      <p className={styles.infoTitle}>{t('game.infoLabel')}</p>
      <div className={styles.infoTarget} ref={setInfoTarget} />
      <p className={styles.infoHint}>{t('game.infoEmpty')}</p>
    </aside>
  );

  // Online, only the host starts the next match, and only with enough people still in the room.
  const connectedSeatCount =
    onlineState.phase === 'ready'
      ? onlineState.room.seats.filter((seat) => seat.isConnected).length
      : 0;
  const rematchWaitingLabel =
    isOnline && onlineState.phase === 'ready'
      ? onlineState.isHost
        ? connectedSeatCount < onlineState.room.minSeats
          ? t('room.waitingForPlayers', {
              joined: connectedSeatCount,
              needed: onlineState.room.minSeats,
            })
          : undefined
        : t('room.waitingForRematch')
      : undefined;

  // In a room, the way out of a finished match is back to the lobby (host) or out of the room.
  const onlineBackAction =
    room && onlineState.phase === 'ready'
      ? onlineState.isHost
        ? { label: t('room.backToLobby'), onClick: room.returnToLobby }
        : { label: t('room.leave'), onClick: room.leave }
      : undefined;

  const resultPanel = result && (
    <ResultPanel
      backAction={room && onlineBackAction}
      backLabel={t('game.backToGames')}
      headline={headline}
      onPlayAgain={room ? room.start : restart}
      outcome={result.outcome}
      playAgainLabel={t('game.playAgain')}
      standings={result.standings && { label: t('players.standings'), rows: result.standings }}
      summary={result.summary}
      waitingLabel={rematchWaitingLabel}
    />
  );

  const rules = (
    <GameRules
      heading={t('game.howToPlay')}
      note={t(`games.${slug}.note`)}
      rules={list(`games.${slug}.rules`)}
    />
  );

  // Two columns: the title, settings and round info on the left, the whole right side for the game.
  // On narrow screens the columns stack in reading order: settings, game, result, rules.
  return (
    <StatusPanelContext value={infoTarget}>
      <SettingsPanelContext value={settingsTarget}>
        <ScorePanelContext value={scoreTarget}>
          <div className={styles.split}>
            <div className={styles.splitControls}>
              {!room && backRow}
              {header}
              {settingsToggle}
              <div
                className={classNames(styles.settings, !isSettingsOpen && styles.settingsFolded)}
                id={settingsId}
              >
                {toolbar}
                {/* The game's own settings (maze size, category, ...) are moved in here. */}
                <div className={styles.gameSettings} ref={setSettingsTarget} />
                {!isOnline && restartButton}
                {room && (
                  <Button fullWidth icon="leave" onClick={room.leave} variant="secondary">
                    {t('room.leave')}
                  </Button>
                )}
                {!isShared && stats}
              </div>
              {infoPanel}
            </div>
            <div className={styles.splitStage}>{stage}</div>
            <div className={styles.splitAfter}>
              {resultPanel}
              {room && onlineState.phase === 'ready' && (
                <RoomChat
                  isOpenAtStart={false}
                  lines={buildChatLines(
                    room.chat,
                    onlineState.room.seats,
                    onlineState.localSeatId,
                    t('room.chatSomeone')
                  )}
                  onSend={room.sendChat}
                />
              )}
              {rules}
            </div>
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
