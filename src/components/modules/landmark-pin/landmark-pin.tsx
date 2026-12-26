'use client';

import { useEffect, useMemo, useState } from 'react';

import type { LevelGameProps } from '@/types/game';

import ScoreBoard from '@/components/atoms/score-board/score-board';
import StatusLine from '@/components/atoms/status-line/status-line';
import Button from '@/components/molecules/button/button';
import PinMap, { type PinMarker } from '@/components/organisms/pin-map/pin-map';
import { useT } from '@/libraries/contexts/i18n-context';
import { type GeoPoint } from '@/libraries/utilities/game/geo';
import { compareScores } from '@/libraries/utilities/game/outcome';
import layout from '@/styles/layout.module.scss';

import { fetchLandmarkPicture, type LandmarkPicture } from './landmark-pin.image';
import { cpuGuess, distanceKm, pickLandmarks, ROUNDS, roundWinner } from './landmark-pin.logic';
import styles from './landmark-pin.module.scss';

interface PictureState {
  found: LandmarkPicture | null;
  title: string;
}

interface Reveal {
  cpu: GeoPoint;
  cpuKm: number;
  winner: ReturnType<typeof roundWinner>;
  youKm: number;
}

function LandmarkPin({ difficulty, onFinish }: LevelGameProps) {
  const { t } = useT();
  const landmarks = useMemo(() => pickLandmarks(difficulty), [difficulty]);
  const [round, setRound] = useState(0);
  const [pin, setPin] = useState<GeoPoint | null>(null);
  const [reveal, setReveal] = useState<null | Reveal>(null);
  const [scores, setScores] = useState({ cpu: 0, you: 0 });
  const [picture, setPicture] = useState<null | PictureState>(null);

  const landmark = landmarks[round] as (typeof landmarks)[number];
  const isLastRound = round === ROUNDS - 1;

  useEffect(() => {
    const controller = new AbortController();
    void fetchLandmarkPicture(landmark.wikipediaTitle, controller.signal).then((found) => {
      if (!controller.signal.aborted) setPicture({ found, title: landmark.wikipediaTitle });
    });

    return () => controller.abort();
  }, [landmark]);
  // A picture belongs to one landmark; until the new one answers, the round shows the loading state.
  const current = picture?.title === landmark.wikipediaTitle ? picture : null;

  const photo = current?.found ?? null;

  const lockIn = () => {
    if (!pin || reveal) return;
    const cpu = cpuGuess(landmark, difficulty);
    const youKm = distanceKm(pin, landmark);
    const cpuKm = distanceKm(cpu, landmark);
    const winner = roundWinner(youKm, cpuKm);
    setReveal({ cpu, cpuKm, winner, youKm });
    setScores((current) => ({
      cpu: current.cpu + (winner === 'cpu' ? 1 : 0),
      you: current.you + (winner === 'you' ? 1 : 0),
    }));
  };

  const next = () => {
    if (!isLastRound) {
      setRound(round + 1);
      setPin(null);
      setReveal(null);

      return;
    }

    const outcome = compareScores(scores.you, scores.cpu);
    onFinish({ outcome, summary: t('race.summary', { cpu: scores.cpu, you: scores.you }) });
  };

  const markers: PinMarker[] = [];
  if (pin) markers.push({ id: 'you', label: t('common.you'), tone: 'you', ...pin });

  if (reveal) {
    markers.push(
      { id: 'cpu', label: t('common.cpu'), tone: 'cpu', ...reveal.cpu },
      { id: 'answer', label: landmark.name, lat: landmark.lat, lng: landmark.lng, tone: 'answer' }
    );
  }

  const status = (() => {
    if (!reveal) {
      return pin
        ? { text: t('play.landmarkPin.readyToLock'), tone: 'you' as const }
        : { text: t('play.landmarkPin.pinHint'), tone: 'neutral' as const };
    }

    const distances = t('play.landmarkPin.distances', { cpu: reveal.cpuKm, you: reveal.youKm });

    if (reveal.winner === 'you') {
      return { text: `${t('play.landmarkPin.wonRound')} ${distances}`, tone: 'you' as const };
    }

    if (reveal.winner === 'cpu') {
      return { text: `${t('play.landmarkPin.lostRound')} ${distances}`, tone: 'cpu' as const };
    }

    return { text: `${t('play.landmarkPin.drewRound')} ${distances}`, tone: 'neutral' as const };
  })();

  return (
    <div className={layout.stack}>
      <ScoreBoard
        cpu={{ label: t('common.cpu'), score: scores.cpu }}
        middle={t('race.round', { current: round + 1, total: ROUNDS })}
        you={{ label: t('common.you'), score: scores.you }}
      />

      <div className={styles.stage}>
        <div className={styles.photo}>
          {photo && (
            // eslint-disable-next-line @next/next/no-img-element -- the photo comes from Wikipedia at runtime, so next/image cannot know its size
            <img
              alt={reveal ? landmark.name : t('play.landmarkPin.photoAlt')}
              className={styles.image}
              onError={() => setPicture({ found: null, title: landmark.wikipediaTitle })}
              src={photo.source}
            />
          )}

          {photo &&
            (reveal ? (
              <a className={styles.source} href={photo.filePage} rel="noreferrer" target="_blank">
                {photo.credit
                  ? t('play.landmarkPin.photoCredit', {
                      licence: photo.credit.licence,
                      maker: photo.credit.maker,
                    })
                  : t('play.landmarkPin.photoSource')}
              </a>
            ) : (
              // The name of the file gives the place away, so there is no link before the answer.
              <span className={styles.source}>{t('play.landmarkPin.photoSource')}</span>
            ))}

          {current === null && (
            <p className={styles.placeholder}>{t('play.landmarkPin.imageLoading')}</p>
          )}

          {current && !photo && (
            <p className={styles.placeholder}>
              {t('play.landmarkPin.imageFailed', { hint: landmark.hint })}
            </p>
          )}
        </div>

        <PinMap
          fitPoints={reveal ? [landmark, reveal.cpu, ...(pin ? [pin] : [])] : null}
          labels={{
            hint: t('play.landmarkPin.keyboardHint'),
            map: t('play.landmarkPin.mapLabel'),
            reset: t('play.landmarkPin.resetView'),
            zoomIn: t('play.landmarkPin.zoomIn'),
            zoomOut: t('play.landmarkPin.zoomOut'),
          }}
          markers={markers}
          onPlace={reveal ? undefined : setPin}
          resetKey={round}
        />
      </div>

      <StatusLine tone={status.tone}>{status.text}</StatusLine>

      <div className={layout.actionSlot}>
        {reveal ? (
          <Button icon="next" iconAfter onClick={next} variant="accent">
            {isLastRound ? t('race.seeResult') : t('race.next')}
          </Button>
        ) : (
          <Button disabled={!pin} icon="check" onClick={lockIn}>
            {t('play.landmarkPin.lockIn')}
          </Button>
        )}
      </div>
    </div>
  );
}

LandmarkPin.displayName = 'LandmarkPin';

export default LandmarkPin;
