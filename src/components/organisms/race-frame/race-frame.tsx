'use client';

import { type ReactNode, useEffect, useRef } from 'react';

import type { Race } from '@/libraries/hooks/use-race';
import type { GameResult } from '@/types/game';

import ScoreBoard from '@/components/atoms/score-board/score-board';
import StatusLine from '@/components/atoms/status-line/status-line';
import TimerBar from '@/components/atoms/timer-bar/timer-bar';
import Button from '@/components/molecules/button/button';
import { useT } from '@/libraries/contexts/i18n-context';
import styles from '@/styles/layout.module.scss';

export interface RaceFrameProps {
  children: ReactNode;
  onFinish: (result: GameResult) => void;
  race: Race;
  /** Extra content shown only after the round resolves, e.g. the answer. */
  reveal?: ReactNode;
}

/** Scoreboard + timer + round outcome + "next" button around any first-to-answer question. */
function RaceFrame({ children, onFinish, race, reveal }: RaceFrameProps) {
  const { t } = useT();
  const nextRef = useRef<HTMLButtonElement>(null);
  const { scores, status, winner } = race;

  useEffect(() => {
    if (status !== 'finished') return;
    const outcome = scores.you > scores.cpu ? 'win' : scores.you < scores.cpu ? 'lose' : 'draw';
    onFinish({ outcome, summary: t('race.summary', { cpu: scores.cpu, you: scores.you }) });
  }, [status, scores, onFinish, t]);

  useEffect(() => {
    if (status === 'resolved') nextRef.current?.focus();
  }, [status]);

  const message = (() => {
    if (status === 'resolved' || status === 'finished') {
      if (winner === 'you') return { text: t('race.youFirst'), tone: 'you' as const };
      if (winner === 'cpu') return { text: t('race.cpuFirst'), tone: 'cpu' as const };
      return { text: t('race.nobody'), tone: 'neutral' as const };
    }
    if (race.cpuLocked) return { text: t('race.cpuMissed'), tone: 'cpu' as const };
    if (race.youLocked) return { text: t('race.youMissed'), tone: 'you' as const };
    return { text: '', tone: 'neutral' as const };
  })();

  return (
    <div className={styles.stack}>
      <ScoreBoard
        cpu={{ label: t('common.cpu'), score: scores.cpu }}
        middle={t('race.round', { current: race.round + 1, total: race.rounds })}
        you={{ label: t('common.you'), score: scores.you }}
      />
      <TimerBar
        durationMs={race.roundMs}
        label={t('race.timeLeft')}
        runKey={race.round}
        running={status === 'playing'}
      />
      {children}
      <StatusLine tone={message.tone}>{message.text}</StatusLine>
      {status === 'resolved' && reveal}
      <div className={styles.actionSlot}>
        {status === 'resolved' && (
          <Button icon="next" iconAfter onClick={race.next} ref={nextRef} variant="accent">
            {race.isLastRound ? t('race.seeResult') : t('race.next')}
          </Button>
        )}
      </div>
    </div>
  );
}

RaceFrame.displayName = 'RaceFrame';

export default RaceFrame;
