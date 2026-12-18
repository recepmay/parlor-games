'use client';

import classNames from 'classnames';
import Link from 'next/link';
import { useCallback, useId, useRef, useState } from 'react';

import Badge from '@/components/atoms/badge/badge';
import ControlField from '@/components/atoms/control-field/control-field';
import Heading from '@/components/atoms/heading/heading';
import SegmentedControl from '@/components/atoms/segmented-control/segmented-control';
import Text from '@/components/atoms/text/text';
import ButtonLink from '@/components/molecules/button-link/button-link';
import Button from '@/components/molecules/button/button';
import OutcomeToast from '@/components/molecules/outcome-toast/outcome-toast';
import ResultPanel from '@/components/molecules/result-panel/result-panel';
import GameRules from '@/components/organisms/game-rules/game-rules';
import GameLoader from '@/components/utilities/game-loader/game-loader';
import { type GameSlug, getGame } from '@/libraries/constants/games';
import { hasFiveLevels } from '@/libraries/constants/level-games';
import { useT } from '@/libraries/contexts/i18n-context';
import { ScorePanelContext } from '@/libraries/contexts/score-panel-context';
import { SettingsPanelContext } from '@/libraries/contexts/settings-panel-context';
import { StatusPanelContext } from '@/libraries/contexts/status-panel-context';
import { useRecord } from '@/libraries/hooks/use-record';
import { DIFFICULTIES, type GameResult, type Level, LEVELS, type PlayMode } from '@/types/game';

import styles from './game-template.module.scss';

/**
 * The frame around every game: title, difficulty/mode pickers, the stage,
 * the end-of-match panel, and the rules. Games only report `onFinish`.
 */
export interface GameTemplateProps {
  slug: GameSlug;
}

function GameTemplate({ slug }: GameTemplateProps) {
  const { list, maybe, t } = useT();
  const meta = getGame(slug);
  const { add, record } = useRecord(slug);
  const [difficulty, setDifficulty] = useState<Level>('medium');
  // A game starts in the first mode it lists, which is `cpu` for every game that has a CPU opponent.
  const [mode, setMode] = useState<PlayMode>(meta?.modes[0] ?? 'cpu');
  const [runId, setRunId] = useState(0);
  const [result, setResult] = useState<GameResult | null>(null);
  const [infoTarget, setInfoTarget] = useState<HTMLElement | null>(null);
  const [settingsTarget, setSettingsTarget] = useState<HTMLElement | null>(null);
  const [scoreTarget, setScoreTarget] = useState<HTMLElement | null>(null);
  const finished = useRef(false);
  const stageHeadingId = useId();

  const restart = useCallback(() => {
    finished.current = false;
    setResult(null);
    setRunId((id) => id + 1);
  }, []);

  const handleFinish = useCallback(
    (next: GameResult) => {
      if (finished.current) return;
      finished.current = true;
      setResult(next);
      if (mode !== 'local') add(next.outcome);
    },
    [add, mode]
  );

  if (!meta) return null;

  // Optional alternate name. Add `games.<slug>.aka` to a locale to show it again.
  const aka = maybe(`games.${slug}.aka`);

  const headline = result
    ? (result.headline ??
      (mode === 'local' ? t(`result.local.${result.outcome}`) : t(`result.${result.outcome}`)))
    : '';

  const changeAndRestart =
    <T,>(setter: (value: T) => void) =>
    (value: T) => {
      setter(value);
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

  const toolbar = (
    <div className={styles.toolbar}>
      <ControlField label={t('game.category')}>{categoryBadge}</ControlField>
      {meta.modes.length > 1 && (
        <SegmentedControl
          label={t('game.mode')}
          onChange={changeAndRestart(setMode)}
          options={meta.modes.map((value) => ({ label: t(`modes.${value}`), value }))}
          value={mode}
        />
      )}
      {meta.hasDifficulty && (mode !== 'local' || meta.difficultyInLocal) && (
        <SegmentedControl
          label={t('game.difficulty')}
          onChange={changeAndRestart(setDifficulty)}
          options={(hasFiveLevels(slug) ? LEVELS : DIFFICULTIES).map((value) => ({
            label: t(`difficulty.${value}`),
            value,
          }))}
          value={difficulty}
        />
      )}
    </div>
  );

  const stage = (
    <section aria-labelledby={stageHeadingId} className={styles.stage}>
      <h2 className="visuallyHidden" id={stageHeadingId}>
        {t('game.stageLabel')}
      </h2>
      {/* The game's score board is moved in here: a header band across the top of the card. */}
      <div className={styles.scorePanel} ref={setScoreTarget} />
      <div className={styles.stageBody}>
        <GameLoader
          difficulty={difficulty}
          key={runId}
          mode={mode}
          onFinish={handleFinish}
          slug={slug}
        />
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

  const resultPanel = result && (
    <ResultPanel
      backLabel={t('game.backToGames')}
      headline={headline}
      onPlayAgain={restart}
      outcome={result.outcome}
      playAgainLabel={t('game.playAgain')}
      summary={result.summary}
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
              {backRow}
              {header}
              {toolbar}
              {/* The game's own settings (maze size, category, ...) are moved in here. */}
              <div className={styles.gameSettings} ref={setSettingsTarget} />
              {restartButton}
              {stats}
              {infoPanel}
            </div>
            <div className={styles.splitStage}>{stage}</div>
            <div className={styles.splitAfter}>
              {resultPanel}
              {rules}
            </div>
          </div>
        </ScorePanelContext>
      </SettingsPanelContext>
      {result && result.outcome !== 'draw' && (
        <OutcomeToast
          key={runId}
          subtitle={mode === 'local' ? result.summary : result.headline}
          title={mode === 'local' ? headline : t(`result.banner.${result.outcome}`)}
          tone={result.outcome}
        />
      )}
    </StatusPanelContext>
  );
}

GameTemplate.displayName = 'GameTemplate';

export default GameTemplate;
