'use client';

import classNames from 'classnames';
import { type ReactNode, useState } from 'react';

import type { GameResult, Level } from '@/types/game';

import OptionButton, { type OptionState } from '@/components/atoms/option-button/option-button';
import RaceFrame from '@/components/organisms/race-frame/race-frame';
import { useRace } from '@/libraries/hooks/game/use-race';
import layout from '@/styles/layout.module.scss';

export interface ChoiceOption {
  /** Shown under the label once the round is over. */
  detail?: ReactNode;
  id: string;
  label: ReactNode;
}

export interface ChoiceQuestion {
  correctId: string;
  id: string;
  options: readonly ChoiceOption[];
  prompt: ReactNode;
  /** Lay options out in a single column (long labels). */
  stacked?: boolean;
}

export interface ChoiceRaceProps {
  difficulty: Level;
  onFinish: (result: GameResult) => void;
  questions: readonly ChoiceQuestion[];
  roundMs?: number;
}

/** Holds the place of a detail that is still secret, so the buttons keep their height. */
const EMPTY_DETAIL = '\u00A0';

/** A multiple-choice race: first correct answer wins the round. A wrong pick locks you out of the round. */
function ChoiceRace({ difficulty, onFinish, questions, roundMs = 15000 }: ChoiceRaceProps) {
  const race = useRace({ difficulty, roundMs, rounds: questions.length });
  const [picked, setPicked] = useState<null | { id: string; round: number }>(null);
  const question = questions[Math.min(race.round, questions.length - 1)] as ChoiceQuestion;
  const myPick = picked && picked.round === race.round ? picked.id : null;
  const over = race.status !== 'playing';

  const choose = (id: string) => {
    if (over || race.youLocked) return;
    setPicked({ id, round: race.round });
    race.submit(id === question.correctId);
  };

  const stateOf = (id: string): OptionState => {
    if (over) return id === question.correctId ? 'correct' : id === myPick ? 'wrong' : 'dim';

    return id === myPick ? 'wrong' : 'idle';
  };

  return (
    <RaceFrame onFinish={onFinish} race={race}>
      <div className={classNames(layout.prompt, layout.promptRoom)}>{question.prompt}</div>

      <div className={classNames(layout.options, question.stacked && layout.optionsStack)}>
        {question.options.map((option) => (
          <OptionButton
            detail={over || option.detail === undefined ? option.detail : EMPTY_DETAIL}
            disabled={over || race.youLocked}
            key={option.id}
            onClick={() => choose(option.id)}
            state={stateOf(option.id)}
          >
            {option.label}
          </OptionButton>
        ))}
      </div>
    </RaceFrame>
  );
}

ChoiceRace.displayName = 'ChoiceRace';

export default ChoiceRace;
