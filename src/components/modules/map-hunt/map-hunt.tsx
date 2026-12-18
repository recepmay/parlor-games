'use client';

import classNames from 'classnames';
import { type KeyboardEvent, useMemo, useState } from 'react';

import type { GameResult, Level, LevelGameProps } from '@/types/game';

import Button from '@/components/molecules/button/button';
import RaceFrame from '@/components/organisms/race-frame/race-frame';
import { tierOf } from '@/libraries/constants/countries';
import { useT } from '@/libraries/contexts/i18n-context';
import { useRace } from '@/libraries/hooks/use-race';
import { sampleForLevel } from '@/libraries/utilities/levels';
import layout from '@/styles/layout.module.scss';

import { getMapData, MAP_SET_IDS, type MapRegion, type MapSetId, targetsOf } from './map-hunt.geo';
import styles from './map-hunt.module.scss';

const ROUNDS = 10;
const ROUND_MS = 25000;

interface MapRoundProps {
  difficulty: Level;
  onFinish: (result: GameResult) => void;
  setId: MapSetId;
}

function MapHunt({ difficulty, onFinish }: LevelGameProps) {
  const { t } = useT();
  const [setId, setSetId] = useState<MapSetId | null>(null);

  if (!setId) {
    return (
      <div className={layout.stack}>
        <div className={layout.prompt}>
          <h3 className={layout.promptTitle}>{t('play.mapHunt.pickTitle')}</h3>
          <p className={layout.hint}>{t('play.mapHunt.pickHelp')}</p>
        </div>
        <div className={styles.sets}>
          {MAP_SET_IDS.map((id) => (
            <Button key={id} onClick={() => setSetId(id)} variant="secondary">
              {t(`play.mapHunt.sets.${id}`)}
            </Button>
          ))}
        </div>
      </div>
    );
  }
  return <MapRound difficulty={difficulty} onFinish={onFinish} setId={setId} />;
}

function MapRound({ difficulty, onFinish, setId }: MapRoundProps) {
  const { t } = useT();
  const data = useMemo(() => getMapData(setId), [setId]);
  const asked = useMemo(() => {
    const targets = targetsOf(data);
    // Very easy asks for the best known regions, very hard for the most obscure ones. A small set
    // may not have enough of one level, so the nearest levels fill in.
    const leveled = targets.map((mapRegion) => ({
      level: mapRegion.level ?? tierOf(mapRegion.id),
      mapRegion,
    }));
    return sampleForLevel(leveled, ROUNDS, difficulty, {
      keyOf: (entry) => entry.mapRegion.id,
      scope: 'map-hunt',
    }).map((entry) => entry.mapRegion);
  }, [data, difficulty]);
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
