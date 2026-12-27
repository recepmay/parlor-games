'use client';

import classNames from 'classnames';
import { type MouseEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';

import type { RoomController, RoomState } from '@/libraries/hooks/online/use-room-session';
import type { GameResult, Level, PlayMode } from '@/types/game';

import Confetti from '@/components/atoms/confetti/confetti';
import Text from '@/components/atoms/text/text';
import ButtonLink from '@/components/molecules/button-link/button-link';
import OutcomeToast from '@/components/molecules/outcome-toast/outcome-toast';
import PanelMenu from '@/components/molecules/panel-menu/panel-menu';
import RuleExample from '@/components/molecules/rule-example/rule-example';
import RuleList from '@/components/molecules/rule-list/rule-list';
import StandingsList from '@/components/molecules/standings-list/standings-list';
import TableScore from '@/components/molecules/table-score/table-score';
import GameActions from '@/components/organisms/game-actions/game-actions';
import GameRules from '@/components/organisms/game-rules/game-rules';
import GameSettings from '@/components/organisms/game-settings/game-settings';
import OnlineStage from '@/components/organisms/online-stage/online-stage';
import RelayMatch from '@/components/organisms/relay-match/relay-match';
import RoomChat from '@/components/organisms/room-chat/room-chat';
import RoomPanel from '@/components/organisms/room-panel/room-panel';
import GameLoader from '@/components/utilities/game-loader/game-loader';
import { type GameSlug, getGame, hasLevels } from '@/libraries/constants/games';
import { hasRuleExample, RULE_EXAMPLES } from '@/libraries/constants/rule-examples';
import { ControlsHintContext } from '@/libraries/contexts/controls-hint-context';
import { useT } from '@/libraries/contexts/i18n-context';
import { ScorePanelContext } from '@/libraries/contexts/score-panel-context';
import { SettingsPanelContext } from '@/libraries/contexts/settings-panel-context';
import { StatusPanelContext } from '@/libraries/contexts/status-panel-context';
import { useScrollKeyGuard } from '@/libraries/hooks/browser/use-scroll-key-guard';
import { useRoundResult } from '@/libraries/hooks/game/use-round-result';
import { type RunAward, useRunRewards } from '@/libraries/hooks/game/use-run-rewards';
import { useTableScore } from '@/libraries/hooks/progress/use-table-score';
import { formatClock } from '@/libraries/utilities/game/clock';
import { freshSeed } from '@/libraries/utilities/game/seeded-random';
import { buildChatLines } from '@/libraries/utilities/online/chat-lines';
import { judgeTime } from '@/libraries/utilities/progress/best-times';
import { canBeChallenge } from '@/libraries/utilities/progress/challenge-link';
import { rememberRecentGame } from '@/libraries/utilities/progress/recent-games';
import { forgetSavedRun, savedRunOf } from '@/libraries/utilities/progress/saved-run';

import type { FixedRun } from './fixed-run';

import GameHeader from './components/game-header';
import GameStage from './components/game-stage';
import RoundInfo from './components/round-info';
import RunResult from './components/run-result';
import styles from './game-template.module.scss';
import { useGameChoices } from './hooks/use-game-choices';
import { useSuggestedActions } from './hooks/use-suggested-actions';

export interface GameTemplateProps {
  fixedRun?: FixedRun;
  /** Set when the game is played in an online room: the room page owns the room and passes it in. */
  room?: RoomController;
  slug: GameSlug;
}

const NO_ROOM_STATE: RoomState = { phase: 'idle' };

/**
 * The frame around every game: the title, the settings, the stage, the result and the rules.
 * A game knows nothing about it. It gets its settings as props and reports `onFinish`.
 */
function GameTemplate({ fixedRun, room, slug }: GameTemplateProps) {
  const { list, maybe, t } = useT();
  const meta = getGame(slug);

  const { difficulty, mode, names, roster, saveLevel, saveMode, setName, setPartySize } =
    useGameChoices({ fixedRun, isInRoom: room !== undefined, meta, slug });

  // A run has its own number, and the seed of its course so that it can be sent to a friend.
  const [{ runId, seed }, setRun] = useState(() => ({ runId: 0, seed: freshSeed() }));
  // The places in this frame where the game puts its messages, its settings and its score.
  const [infoTarget, setInfoTarget] = useState<HTMLElement | null>(null);
  const [settingsTarget, setSettingsTarget] = useState<HTMLElement | null>(null);
  const [scoreTarget, setScoreTarget] = useState<HTMLElement | null>(null);

  useScrollKeyGuard();
  useEffect(() => rememberRecentGame(slug), [slug]);

  const restart = useCallback(() => {
    setRun((run) => ({ runId: run.runId + 1, seed: freshSeed() }));
  }, []);

  // An unfinished run of this game goes on at the next visit. A run that is fixed keeps its own steps.
  const momentRef = useRef<HTMLDivElement>(null);
  const canBeSaved = !fixedRun && !room && mode !== 'party';

  const savedRun = useMemo(
    () => (canBeSaved ? savedRunOf({ level: difficulty, mode, slug }) : undefined),
    [canBeSaved, difficulty, mode, slug]
  );

  const startOver = () => {
    forgetSavedRun(slug);
    restart();
  };

  // People who share a device have no personal record: only a match against the game itself counts.
  // A match somebody only watches is not theirs either.
  const isOnline = mode === 'online';
  const onlineState = room?.state ?? NO_ROOM_STATE;

  const watchedMatch =
    onlineState.phase === 'ready' && onlineState.isWatching ? onlineState.match : null;

  const isShared = mode === 'local' || mode === 'party' || watchedMatch !== null;

  const hasLevelChoice = meta !== undefined && hasLevels(meta, mode);

  const { award, forgetLosses, lossesInARow, reward } = useRunRewards({
    hasLevels: hasLevelChoice,
    isDaily: fixedRun?.isDaily ?? false,
    isOnline,
    level: difficulty,
    slug,
  });

  const { handleFinish, record, result, roundKey } = useRoundResult({
    isCounted: fixedRun?.isCounted,
    isQuiet: fixedRun?.isQuiet,
    isShared,
    isTurnGame: meta?.scoreRanking === undefined,
    onCounted: reward,
    onlineState,
    runId,
    slug,
  });

  const chooseLevel = (level: Level) => {
    saveLevel(level);
    forgetLosses();
    restart();
  };

  const chooseMode = (nextMode: PlayMode) => {
    saveMode(nextMode);
    restart();
  };

  const choosePartySize = (size: number) => {
    setPartySize(size);
    restart();
  };

  const suggestedActions = useSuggestedActions({
    difficulty,
    hasLevelChoice,
    lossesInARow,
    onLevelChange: chooseLevel,
    result: isShared || isOnline ? null : result,
    seed,
    slug,
    starCount: award?.stars?.now ?? 0,
  });

  // A tournament and a match by link keep their own score.
  const isAtTable = isShared && !room && !fixedRun;
  const { clearScore, countMatch, score: tableScore } = useTableScore(roster);

  /** Adds what the time says, for somebody who plays alone. A puzzle that others get too has its own list. */
  const withBestTime = (reported: GameResult): GameResult => {
    if (isShared || isOnline || fixedRun) return reported;
    const verdict = judgeTime(reported, { level: hasLevelChoice ? difficulty : undefined, slug });
    if (!verdict || verdict.earlier === null) return reported;

    const line = t(verdict.isBeaten ? 'bestTime.beaten' : 'bestTime.kept', {
      time: formatClock(verdict.earlier),
    });

    return {
      ...reported,
      ...(verdict.isBeaten && { isNewBest: true }),
      summary: [reported.summary, line].filter(Boolean).join(' '),
    };
  };

  const finishRun = (reported: GameResult) => {
    const judged = fixedRun?.judge?.(reported) ?? withBestTime(reported);
    if (!handleFinish(judged)) return;
    if (isAtTable) countMatch(judged);
    if (canBeSaved) forgetSavedRun(slug);
    fixedRun?.onFinish(reported);
  };

  const leaveFixedRun = (event: MouseEvent) => {
    if (!fixedRun?.back.onLeave) return;
    event.preventDefault();
    fixedRun.back.onLeave();
  };

  if (!meta) return null;

  // A remembered choice arrives after the first render, and a game reads it only at its start.
  const runKey = `${runId}:${mode}:${difficulty}`;

  const renderMatch = () => {
    if (room) {
      return (
        <OnlineStage
          // The host chose the level when making the room, and everybody plays that one.
          difficulty={onlineState.phase === 'ready' ? onlineState.room.difficulty : difficulty}
          key={roundKey}
          onFinish={handleFinish}
          online={room.online}
          ranking={meta.scoreRanking}
          reportScore={room.reportScore}
          slug={slug}
          state={room.state}
        />
      );
    }

    // A game played for a score can be played by turns by any number of people on one device.
    if (isShared && meta.scoreRanking) {
      return (
        <RelayMatch
          difficulty={difficulty}
          key={runKey}
          onFinish={finishRun}
          ranking={meta.scoreRanking}
          roster={roster}
          slug={slug}
        />
      );
    }

    return (
      <GameLoader
        difficulty={difficulty}
        key={runKey}
        mode={mode}
        onFinish={finishRun}
        online={fixedRun?.match?.online}
        players={roster}
        progress={fixedRun?.progress ?? savedRun}
        seed={fixedRun?.seed ?? (canBeChallenge(slug) ? seed : undefined)}
        slug={slug}
      />
    );
  };

  const headlineFor = ({ headline, isNewBest, outcome }: GameResult) => {
    if (headline) return headline;

    if (watchedMatch && outcome !== 'draw') {
      const winner = watchedMatch.roster[outcome === 'win' ? 0 : 1];
      if (winner) return t('room.watchedWin', { name: winner.name });
    }

    if (isNewBest) return t(result?.seconds === undefined ? 'result.newBest' : 'bestTime.new');

    if (!isShared) return t(`result.${outcome}`);
    const [first, second] = roster;
    // Between two people the outcome is that of the first.
    const winner = outcome === 'win' ? first : outcome === 'lose' ? second : undefined;

    return winner && roster.length === 2
      ? t('relay.winner', { name: winner.name })
      : t(`result.local.${outcome}`);
  };

  /** Something bigger than one win. An achievement is rarer than a level, so it goes first. */
  const milestoneOf = (runAward: null | RunAward): string | undefined => {
    if (runAward?.achievement) {
      return t('points.newAchievement', {
        name: t(`achievements.${runAward.achievement}.title`),
      });
    }

    return runAward?.newLevel ? t('points.newLevel', { level: runAward.newLevel }) : undefined;
  };

  const headline = result ? headlineFor(result) : '';
  // A new best is good news even when it is not enough to win.
  const tone = result?.isNewBest ? 'win' : result?.outcome;

  const isAnnounced = result !== null && !fixedRun?.isQuiet;
  // The award of an earlier run says nothing about a match between people on this device.
  const shownAward = isShared ? null : award;
  const stars = shownAward?.stars;
  const hasNewStar = stars ? stars.now > stars.earlier : false;
  const milestone = milestoneOf(shownAward);

  const isCelebrated =
    isAnnounced &&
    (hasNewStar ||
      milestone !== undefined ||
      result.isNewBest === true ||
      fixedRun?.isCelebrated === true);

  const note = t(`games.${slug}.note`);
  const rules = list(`games.${slug}.rules`);

  const example = hasRuleExample(slug) && (
    <RuleExample boards={RULE_EXAMPLES[slug]} captions={list(`games.${slug}.example`)} />
  );

  const keysHint = maybe(`games.${slug}.controls.keys`);
  const touchHint = maybe(`games.${slug}.controls.touch`);
  const controlsHint = keysHint && touchHint ? { keys: keysHint, touch: touchHint } : null;

  // Two columns: the title, round info and settings on the left, the whole right side for the game.
  // On narrow screens the columns stack in reading order: round info, settings, game, rules.
  return (
    <StatusPanelContext value={infoTarget}>
      <SettingsPanelContext value={settingsTarget}>
        <ScorePanelContext value={scoreTarget}>
          <ControlsHintContext value={controlsHint}>
            <div
              className={classNames(
                styles.split,
                room && styles.splitInRoom,
                fixedRun && styles.splitFixed
              )}
            >
              <div className={styles.splitControls}>
                <div className={styles.titleBar}>
                  {!room && (
                    <ButtonLink
                      className={styles.back}
                      href={fixedRun?.back.href ?? '/#games'}
                      icon="back"
                      onClick={leaveFixedRun}
                      size="sm"
                      variant="ghost"
                    >
                      {fixedRun?.back.label ?? t('game.back')}
                    </ButtonLink>
                  )}

                  <GameHeader slug={slug} />

                  <div className={styles.titleActions}>
                    {!room && <GameActions slug={slug} />}

                    <PanelMenu icon="help" title={t('game.howToPlay')}>
                      <Text>{t(`games.${slug}.tagline`)}</Text>

                      <RuleList example={example} note={note} rules={rules} />
                    </PanelMenu>
                  </div>
                </div>

                {/* Beside the board one place of a fixed height for both, so that nothing moves. Above it,
                    only the info: the result comes below the board. */}
                <div
                  className={classNames(styles.moment, result && styles.momentDone)}
                  ref={momentRef}
                >
                  <RoundInfo goal={fixedRun?.goal} slotRef={setInfoTarget} />

                  {result && tone && (
                    <RunResult
                      award={shownAward}
                      headline={headline}
                      milestone={milestone}
                      moreActions={fixedRun?.moreActions ?? suggestedActions}
                      onPlayAgain={room ? room.start : fixedRun?.isOnce ? undefined : restart}
                      result={result}
                      room={room}
                      standing={isAtTable && roster.length === 2 ? tableScore : undefined}
                      tone={tone}
                    />
                  )}
                </div>

                {!room && !fixedRun && (
                  <GameSettings
                    difficulty={difficulty}
                    game={meta}
                    mode={mode}
                    names={names}
                    onDifficultyChange={chooseLevel}
                    onModeChange={chooseMode}
                    onNameChange={setName}
                    onPartySizeChange={choosePartySize}
                    onRestart={startOver}
                    record={record}
                    roster={roster}
                    slotRef={setSettingsTarget}
                    tableScore={isAtTable && <TableScore onClear={clearScore} score={tableScore} />}
                  />
                )}

                {room && onlineState.phase === 'ready' && (
                  <div className={styles.roomTools}>
                    <div className={styles.roomPanel}>
                      <RoomPanel
                        localSeatId={onlineState.localSeatId}
                        onLeave={room.leave}
                        room={onlineState.room}
                        slotRef={setSettingsTarget}
                      />
                    </div>

                    <RoomChat
                      isReactionsOnly={onlineState.room.isBetweenStrangers}
                      lines={buildChatLines(
                        room.chat,
                        onlineState.room.seats,
                        onlineState.localSeatId,
                        t('room.chatSomeone')
                      )}
                      onSend={room.sendChat}
                    />
                  </div>
                )}
              </div>

              <div className={styles.splitStage}>
                <GameStage
                  heightKey={`${slug}:${mode}:${difficulty}`}
                  scoreSlotRef={setScoreTarget}
                >
                  {renderMatch()}
                </GameStage>

                {fixedRun?.underBoard}

                {result?.standings && (
                  <StandingsList label={t('players.standings')} standings={result.standings} />
                )}
              </div>

              <div className={styles.splitAfter}>
                {fixedRun?.panel}

                <GameRules
                  example={example}
                  heading={t('game.howToPlay')}
                  note={note}
                  rules={rules}
                />
              </div>
            </div>
          </ControlsHintContext>
        </ScorePanelContext>
      </SettingsPanelContext>

      {isAnnounced && tone && tone !== 'draw' && (
        <OutcomeToast
          besideRef={momentRef}
          key={runId}
          subtitle={isShared ? result.summary : (milestone ?? result.headline)}
          title={isShared || result.isNewBest ? headline : t(`result.banner.${tone}`)}
          tone={tone}
        />
      )}

      {isCelebrated && <Confetti key={`confetti:${runId}`} />}
    </StatusPanelContext>
  );
}

GameTemplate.displayName = 'GameTemplate';

export default GameTemplate;
