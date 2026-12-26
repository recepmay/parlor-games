'use client';

import classNames from 'classnames';
import { useMemo, useState } from 'react';

import type { GameProps, GameResult } from '@/types/game';

import ScoreBoard from '@/components/atoms/score-board/score-board';
import SegmentedControl from '@/components/atoms/segmented-control/segmented-control';
import SettingsSlot from '@/components/atoms/settings-slot/settings-slot';
import StatusLine from '@/components/atoms/status-line/status-line';
import BoardControls from '@/components/molecules/board-controls/board-controls';
import Button from '@/components/molecules/button/button';
import { useT } from '@/libraries/contexts/i18n-context';
import { useBoardPosition } from '@/libraries/hooks/game/use-board-position';
import { useCpuTurn } from '@/libraries/hooks/game/use-cpu-turn';
import { useMatchResult } from '@/libraries/hooks/game/use-match-result';
import { useSideNames } from '@/libraries/hooks/game/use-side-names';
import { useTurnCue } from '@/libraries/hooks/game/use-turn-cue';
import { useOnlineTurns } from '@/libraries/hooks/online/use-online-turns';
import { outcomeFor, type Player } from '@/libraries/utilities/game/two-player';
import { parsePileMove, type PileMove } from '@/libraries/utilities/online/online-moves';
import layout from '@/styles/layout.module.scss';

import {
  chooseCpuTake,
  createNim,
  MAX_PILE_SIZE,
  MAX_PILES,
  MIN_PILE_SIZE,
  MIN_PILES,
  type NimState,
  objectsTakenBy,
  PRESETS,
  takenFrom,
  takeObjects,
} from './nim.logic';
import styles from './nim.module.scss';

type PresetChoice = 'classic' | 'custom' | 'large' | 'small';
type Rules = 'misere' | 'normal';

interface Selection {
  count: number;
  pileIndex: number;
}

const DEFAULT_CUSTOM_PILES: readonly number[] = [2, 4, 6];

/** Both devices must start from the same piles, so an online match uses the classic game. */
const ONLINE_PILES: readonly number[] =
  PRESETS.find((entry) => entry.id === 'classic')?.piles ?? [];

const parseTake = (payload: unknown) => parsePileMove(payload, MAX_PILES, MAX_PILE_SIZE);

function startingGame(isOnline: boolean): NimState | null {
  if (!isOnline) return null;
  const created = createNim(ONLINE_PILES, false);

  return created.ok ? created.state : null;
}

const clampPileSize = (size: number) =>
  Math.min(
    MAX_PILE_SIZE,
    Math.max(MIN_PILE_SIZE, Number.isFinite(size) ? Math.round(size) : MIN_PILE_SIZE)
  );

function Nim({ difficulty, mode, onFinish, online, players, progress }: GameProps) {
  const { t } = useT();
  const [preset, setPreset] = useState<PresetChoice>('classic');
  const [rules, setRules] = useState<Rules>('normal');
  const [customPiles, setCustomPiles] = useState<readonly number[]>(DEFAULT_CUSTOM_PILES);

  const {
    controls,
    hasHelp,
    isReviewing,
    play,
    position: game,
    setPosition: setGame,
  } = useBoardPosition<NimState | null>({
    createExample: () => startingGame(true),
    createStart: () => startingGame(online !== undefined),
    isOver: (position) => position !== null && position.status !== 'playing',
    progress,
    suggest: (position) => {
      const take = chooseCpuTake(position, 'hard');
      const taken = take && takeObjects(position, take.pileIndex, take.count);

      return taken?.ok ? taken.state : null;
    },
  });

  const [selection, setSelection] = useState<null | Selection>(null);

  const { isOnline, localPlayer, sendMove } = useOnlineTurns({
    online,
    onRemoteMove: handleRemoteMove,
    parseMove: parseTake,
  });

  const isAgainstCpu = mode === 'cpu';
  const names = useSideNames({ isAgainstCpu, players });

  const isMyTurn = !isReviewing && ((!isOnline && !isAgainstCpu) || game?.turn === localPlayer);

  useTurnCue(isOnline && game?.status === 'playing' && isMyTurn);

  /** Objects another person took on their device. */
  function handleRemoteMove(move: PileMove, player: Player) {
    if (!game || game.turn !== player) return;
    const taken = takeObjects(game, move.pileIndex, move.count);

    if (taken.ok) {
      setGame(taken.state);
      setSelection(null);
    }
  }

  useCpuTurn({
    isCpuTurn: isAgainstCpu && !isReviewing && game?.status === 'playing' && game.turn === 2,
    onTurn: playCpuTurn,
    position: game,
  });

  function playCpuTurn() {
    const take = game && chooseCpuTake(game, difficulty);
    const taken = game && take && takeObjects(game, take.pileIndex, take.count);
    if (taken?.ok) setGame(taken.state);
  }

  const result = useMemo<GameResult | null>(() => {
    if (!game || game.status !== 'won') return null;

    return {
      isAssisted: hasHelp,
      outcome: outcomeFor(game.winner, localPlayer),
      summary: game.misere
        ? t('play.nim.misereSummary', { name: names[game.turn] })
        : t('play.nim.normalSummary', { name: names[game.turn] }),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the names only change with the language
  }, [game, hasHelp, t, localPlayer]);

  useMatchResult(result, onFinish);

  const presetLabels: Record<(typeof PRESETS)[number]['id'], string> = {
    classic: t('play.nim.presetClassic'),
    large: t('play.nim.presetLarge'),
    small: t('play.nim.presetSmall'),
  };

  const presetOptions = [
    ...PRESETS.map((entry) => ({ label: presetLabels[entry.id], value: entry.id })),
    { label: t('play.nim.presetCustom'), value: 'custom' as const },
  ];

  const piles =
    preset === 'custom' ? customPiles : (PRESETS.find((entry) => entry.id === preset)?.piles ?? []);

  const begin = () => {
    const created = createNim(piles, rules === 'misere');

    if (created.ok) {
      setGame(created.state);
      setSelection(null);
    }
  };

  if (!game) {
    return (
      <div className={layout.stack}>
        <SettingsSlot>
          <SegmentedControl
            label={t('play.nim.rulesLabel')}
            onChange={setRules}
            options={[
              { label: t('play.nim.normal'), value: 'normal' },
              { label: t('play.nim.misere'), value: 'misere' },
            ]}
            value={rules}
          />
        </SettingsSlot>

        <p className={layout.hint}>
          {rules === 'normal' ? t('play.nim.normalHint') : t('play.nim.misereHint')}
        </p>

        <SettingsSlot>
          <SegmentedControl
            label={t('play.nim.pilesLabel')}
            onChange={setPreset}
            options={presetOptions}
            value={preset}
          />

          {preset === 'custom' && (
            <div className={styles.custom}>
              {customPiles.map((size, index) => (
                <label className={styles.field} key={index}>
                  <span>{t('play.nim.pileSize', { pile: index + 1 })}</span>

                  <input
                    className={styles.input}
                    max={MAX_PILE_SIZE}
                    min={MIN_PILE_SIZE}
                    onChange={(event) =>
                      setCustomPiles(
                        customPiles.map((existing, position) =>
                          position === index ? clampPileSize(event.target.valueAsNumber) : existing
                        )
                      )
                    }
                    type="number"
                    value={size}
                  />
                </label>
              ))}

              <div className={styles.customActions}>
                <Button
                  disabled={customPiles.length >= MAX_PILES}
                  onClick={() => setCustomPiles([...customPiles, MIN_PILE_SIZE + 2])}
                  size="sm"
                  variant="secondary"
                >
                  {t('play.nim.addPile')}
                </Button>

                <Button
                  disabled={customPiles.length <= MIN_PILES}
                  onClick={() => setCustomPiles(customPiles.slice(0, -1))}
                  size="sm"
                  variant="secondary"
                >
                  {t('play.nim.removePile')}
                </Button>
              </div>
            </div>
          )}
        </SettingsSlot>

        <Button icon="play" onClick={begin} variant="start">
          {t('play.nim.start')}
        </Button>
      </div>
    );
  }

  const playing = game.status === 'playing' && isMyTurn;

  const choose = (pileIndex: number, objectIndex: number) => {
    if (!playing) return;
    const pileSize = game.piles[pileIndex] ?? 0;
    setSelection({ count: pileSize - objectIndex, pileIndex });
  };

  const confirm = () => {
    if (!selection) return;
    const move = takeObjects(game, selection.pileIndex, selection.count);

    if (move.ok) {
      play(move.state);
      setSelection(null);
      if (isOnline) sendMove({ count: selection.count, pileIndex: selection.pileIndex });
    }
  };

  const status = (() => {
    if (game.status === 'won' && game.winner) {
      return {
        text: t('play.nim.winner', { name: names[game.winner] }),
        tone: game.winner === 1 ? ('you' as const) : ('cpu' as const),
      };
    }

    return {
      text: selection
        ? t('play.nim.selected', {
            count: selection.count,
            name: names[game.turn],
            pile: selection.pileIndex + 1,
          })
        : t('play.nim.turn', { name: names[game.turn] }),
      tone: game.turn === 1 ? ('you' as const) : ('cpu' as const),
    };
  })();

  return (
    <div className={layout.stack}>
      <ScoreBoard
        cpu={{
          active: playing && game.turn === 2,
          label: names[2],
          score: objectsTakenBy(game, 2),
        }}
        middle={game.misere ? t('play.nim.misere') : t('play.nim.normal')}
        you={{
          active: playing && game.turn === 1,
          label: names[1],
          score: objectsTakenBy(game, 1),
        }}
      />

      <div className={styles.piles}>
        {game.piles.map((size, pileIndex) => (
          <div
            aria-label={t('play.nim.pileLabel', { pile: pileIndex + 1, size })}
            className={styles.pile}
            key={pileIndex}
            role="group"
          >
            <span aria-hidden="true" className={styles.pileNumber}>
              {pileIndex + 1}
            </span>

            <div className={styles.objects}>
              {Array.from({ length: size }, (_, objectIndex) => {
                const isSelected =
                  selection?.pileIndex === pileIndex && objectIndex >= size - selection.count;

                return (
                  <button
                    aria-label={t('play.nim.objectLabel', {
                      count: size - objectIndex,
                      pile: pileIndex + 1,
                    })}
                    aria-pressed={isSelected}
                    className={classNames(styles.object, isSelected && styles.selected)}
                    disabled={!playing}
                    key={objectIndex}
                    onClick={() => choose(pileIndex, objectIndex)}
                    type="button"
                  />
                );
              })}

              {/* What was taken leaves an empty place, so a pile never gets shorter or narrower. */}
              {Array.from({ length: takenFrom(game, pileIndex) }, (_, takenIndex) => (
                <span aria-hidden="true" className={styles.taken} key={`taken-${takenIndex}`} />
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className={styles.actions}>
        <Button disabled={!playing || !selection} icon="play" onClick={confirm} variant="accent">
          {selection ? t('play.nim.take', { count: selection.count }) : t('play.nim.takeNone')}
        </Button>

        <Button disabled={!selection} onClick={() => setSelection(null)} variant="ghost">
          {t('play.nim.clear')}
        </Button>
      </div>

      <BoardControls
        {...controls}
        isTakingBackAllowed={!isOnline}
        onTakenBack={() => setSelection(null)}
      />

      <StatusLine tone={status.tone}>{status.text}</StatusLine>
    </div>
  );
}

Nim.displayName = 'Nim';

export default Nim;
