'use client';

import classNames from 'classnames';
import { type KeyboardEvent, useMemo, useState } from 'react';

import type { GameResult, Level, LevelGameProps } from '@/types/game';

import Button from '@/components/molecules/button/button';
import RaceFrame from '@/components/organisms/race-frame/race-frame';
import { useT } from '@/libraries/contexts/i18n-context';
import { useRace } from '@/libraries/hooks/game/use-race';
import layout from '@/styles/layout.module.scss';

import {
  loadMapData,
  MAP_SET_IDS,
  type MapData,
  type MapRegion,
  type MapSetId,
  pickTargets,
} from './map-hunt.geo';
import styles from './map-hunt.module.scss';

const ROUNDS = 10;
const ROUND_MS = 25000;

interface ChosenMap {
  data: MapData;
  setId: MapSetId;
}

interface MapRoundProps {
  data: MapData;
  difficulty: Level;
  onFinish: (result: GameResult) => void;
  setId: MapSetId;
}

/** Starts the download early. A failure shows only when the map is really chosen. */
const prepare = (setId: MapSetId) => void loadMapData(setId).catch(() => undefined);

function MapHunt({ difficulty, onFinish }: LevelGameProps) {
  const { t } = useT();
  const [chosenMap, setChosenMap] = useState<ChosenMap | null>(null);
  const [loadingId, setLoadingId] = useState<MapSetId | null>(null);
  const [hasFailed, setHasFailed] = useState(false);

  const choose = async (setId: MapSetId) => {
    setLoadingId(setId);
    setHasFailed(false);

    try {
      setChosenMap({ data: await loadMapData(setId), setId });
    } catch {
      setHasFailed(true);
    }

    setLoadingId(null);
  };

  if (!chosenMap) {
    return (
      <div className={layout.stack}>
        <div className={layout.prompt}>
          <h3 className={layout.promptTitle}>{t('play.mapHunt.pickTitle')}</h3>

          <p className={layout.hint} role="status">
            {hasFailed
              ? t('play.mapHunt.loadFailed')
              : loadingId
                ? t('common.loading')
                : t('play.mapHunt.pickHelp')}
          </p>
        </div>

        <div className={styles.sets}>
          {MAP_SET_IDS.map((id) => (
            <Button
              disabled={loadingId !== null}
              key={id}
              onClick={() => void choose(id)}
              // A mouse or the keyboard gets here a moment before the click, which is a head start.
              onFocus={() => prepare(id)}
              onPointerEnter={() => prepare(id)}
              variant="secondary"
            >
              {t(`play.mapHunt.sets.${id}`)}
            </Button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <MapRound
      data={chosenMap.data}
      difficulty={difficulty}
      onFinish={onFinish}
      setId={chosenMap.setId}
    />
  );
}

function MapRound({ data, difficulty, onFinish, setId }: MapRoundProps) {
  const { t } = useT();
  const asked = useMemo(() => pickTargets(data, ROUNDS, difficulty), [data, difficulty]);
  const race = useRace({ difficulty, roundMs: ROUND_MS, rounds: ROUNDS });
  const [picked, setPicked] = useState<null | { id: string; round: number }>(null);

  const target = asked[Math.min(race.round, ROUNDS - 1)] as MapRegion;
  const over = race.status !== 'playing';
  const myPick = picked && picked.round === race.round ? picked.id : null;

  const choose = (region: MapRegion) => {
    if (over || race.youLocked || !region.target) return;
    setPicked({ id: region.id, round: race.round });
    race.submit(region.id === target.id);
  };

  const onKey = (event: KeyboardEvent<SVGPathElement>, region: MapRegion) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    choose(region);
  };

  return (
    <RaceFrame onFinish={onFinish} race={race}>
      <div className={layout.prompt}>
        <h3 className={layout.promptTitle}>{t('play.mapHunt.find', { name: target.name })}</h3>

        <p className={layout.hint}>{t('play.mapHunt.help')}</p>
      </div>

      <svg
        aria-label={t(`play.mapHunt.sets.${setId}`)}
        className={styles.map}
        role="group"
        viewBox={data.viewBox}
      >
        {data.regions.map((region) => {
          const state =
            over && region.id === target.id
              ? styles.correct
              : region.id === myPick
                ? styles.wrong
                : undefined;

          return (
            <path
              className={classNames(
                styles.region,
                region.target ? styles.target : styles.context,
                state
              )}
              d={region.path}
              key={region.id}
              onClick={() => choose(region)}
              onMouseDown={(event) => event.preventDefault()}
              {...(region.target
                ? {
                    'aria-label': region.name,
                    onKeyDown: (event: KeyboardEvent<SVGPathElement>) => onKey(event, region),
                    role: 'button',
                    tabIndex: 0,
                  }
                : { 'aria-hidden': true })}
            />
          );
        })}
      </svg>
    </RaceFrame>
  );
}

MapHunt.displayName = 'MapHunt';

export default MapHunt;
