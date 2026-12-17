'use client';

import classNames from 'classnames';
import { useCallback, useId, useRef, useState } from 'react';

import Badge from '@/components/atoms/badge/badge';
import Heading from '@/components/atoms/heading/heading';
import SegmentedControl from '@/components/atoms/segmented-control/segmented-control';
import Text from '@/components/atoms/text/text';
import ButtonLink from '@/components/molecules/button-link/button-link';
import Button from '@/components/molecules/button/button';
import OutcomeBanner from '@/components/molecules/outcome-banner/outcome-banner';
import ResultPanel from '@/components/molecules/result-panel/result-panel';
import GameRules from '@/components/organisms/game-rules/game-rules';
import GameLoader from '@/components/utilities/game-loader/game-loader';
import { type GameSlug, getGame } from '@/libraries/constants/games';
import { hasFiveLevels } from '@/libraries/constants/level-games';
import { useT } from '@/libraries/contexts/i18n-context';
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

  return (
    <div className={styles.root}>
      <div className={styles.topRow}>
        <ButtonLink className={styles.back} href="/#games" icon="back" size="sm" variant="ghost">
          {t('game.back')}
        </ButtonLink>
        <Badge category={meta.category}>{t(`categories.${meta.category}`)}</Badge>
      </div>

      <div className={styles.intro}>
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

        <div className={styles.toolbar}>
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
          <Button icon="restart" onClick={restart} size="sm" variant="secondary">
            {t('game.restart')}
          </Button>
          {record.win + record.lose + record.draw > 0 && (
            <Text as="span" className={styles.record} size="sm" tone="muted">
              {t('game.record', { draws: record.draw, losses: record.lose, wins: record.win })}
            </Text>
          )}
        </div>
      </div>

      <StatusPanelContext value={infoTarget}>
        <div className={classNames(styles.playfield, meta.wide && styles.wideField)}>
          <section aria-labelledby={stageHeadingId} className={styles.stage}>
            <h2 className="visuallyHidden" id={stageHeadingId}>
              {t('game.stageLabel')}
            </h2>
            <GameLoader
              difficulty={difficulty}
              key={runId}
              mode={mode}
              onFinish={handleFinish}
              slug={slug}
            />
          </section>
          <div className={styles.side}>
            <aside aria-label={t('game.infoLabel')} className={styles.info}>
              <p className={styles.infoTitle}>{t('game.infoLabel')}</p>
              <div className={styles.infoTarget} ref={setInfoTarget} />
              <p className={styles.infoHint}>{t('game.infoEmpty')}</p>
            </aside>
            {result && result.outcome !== 'draw' && (
              <OutcomeBanner
                key={runId}
                subtitle={mode === 'local' ? result.summary : result.headline}
                // Two players share a screen, so someone always won: celebrate with the winner's headline.
                title={mode === 'local' ? headline : t(`result.banner.${result.outcome}`)}
                tone={result.outcome}
              />
            )}
          </div>
        </div>
      </StatusPanelContext>

      {result && (
        <ResultPanel
          backLabel={t('game.backToGames')}
          headline={headline}
          onPlayAgain={restart}
          outcome={result.outcome}
          playAgainLabel={t('game.playAgain')}
          summary={result.summary}
        />
      )}

      <GameRules
        heading={t('game.howToPlay')}
        note={t(`games.${slug}.note`)}
        rules={list(`games.${slug}.rules`)}
      />
    </div>
  );
}

GameTemplate.displayName = 'GameTemplate';

export default GameTemplate;
