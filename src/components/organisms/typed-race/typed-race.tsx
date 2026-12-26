'use client';

import classNames from 'classnames';
import { type FormEvent, type ReactNode, useEffect, useMemo, useRef, useState } from 'react';

import type { GameResult, Level } from '@/types/game';

import LetterSlots from '@/components/atoms/letter-slots/letter-slots';
import TextField from '@/components/atoms/text-field/text-field';
import Button from '@/components/molecules/button/button';
import RaceFrame from '@/components/organisms/race-frame/race-frame';
import { useT } from '@/libraries/contexts/i18n-context';
import { useRace } from '@/libraries/hooks/game/use-race';
import { pick } from '@/libraries/utilities/game/random';
import { matchesAnswer } from '@/libraries/utilities/text/text';
import layout from '@/styles/layout.module.scss';

import styles from './typed-race.module.scss';

export interface TypedItem {
  /** Extra spellings that also count. */
  aliases?: readonly string[];
  /** The answer as it is displayed in the slots and after the round. */
  answer: string;
  id: string;
  prompt: ReactNode;
}

export interface TypedRaceProps {
  /** Long answers take the CPU longer to type. */
  cpuDelayScale?: number;
  difficulty: Level;
  items: readonly TypedItem[];
  onFinish: (result: GameResult) => void;
  /** One more letter appears this often, but never the last hidden one. */
  revealEveryMs?: number;
  roundMs?: number;
}

const NO_LETTERS: ReadonlySet<number> = new Set();
const isLetter = (char: string) => /[\p{L}\p{N}]/u.test(char);

/**
 * First to type the answer wins the round. A wrong guess does not lock you out:
 * keep trying while letters of the answer are slowly revealed.
 */
function TypedRace({
  cpuDelayScale = 3,
  difficulty,
  items,
  onFinish,
  revealEveryMs = 5500,
  roundMs = 60000,
}: TypedRaceProps) {
  const { t } = useT();

  const race = useRace({
    cpuDelayScale,
    difficulty,
    lockoutOnWrong: false,
    roundMs,
    rounds: items.length,
  });

  const item = items[Math.min(race.round, items.length - 1)] as TypedItem;
  const [typed, setTyped] = useState({ round: 0, text: '' });
  const [shakeKey, setShakeKey] = useState(0);

  const [revealed, setRevealed] = useState<{ indexes: ReadonlySet<number>; round: number }>({
    indexes: NO_LETTERS,
    round: 0,
  });

  const inputRef = useRef<HTMLInputElement>(null);
  const over = race.status !== 'playing';
  // Text typed in an earlier round is ignored, so each round starts with an empty box.
  const guess = typed.round === race.round ? typed.text : '';

  const letterIndexes = useMemo(
    () => [...item.answer].flatMap((char, index) => (isLetter(char) ? [index] : [])),
    [item]
  );

  const shown = revealed.round === race.round ? revealed.indexes : NO_LETTERS;

  useEffect(() => {
    if (over) return;

    const id = setInterval(() => {
      setRevealed((previousRevealed) => {
        const current =
          previousRevealed.round === race.round ? previousRevealed.indexes : NO_LETTERS;

        const hidden = letterIndexes.filter((index) => !current.has(index));
        if (hidden.length <= 1) return { indexes: current, round: race.round };

        return { indexes: new Set([...current, pick(hidden)]), round: race.round };
      });
    }, revealEveryMs);

    return () => clearInterval(id);
  }, [race.round, over, letterIndexes, revealEveryMs]);

  useEffect(() => {
    if (!over) inputRef.current?.focus({ preventScroll: true });
  }, [race.round, over]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (over || guess.trim() === '') return;
    const correct = matchesAnswer(guess, [item.answer, ...(item.aliases ?? [])]);
    race.submit(correct);

    if (!correct) {
      setShakeKey((previousShakeKey) => previousShakeKey + 1);
      setTyped({ round: race.round, text: '' });
    }
  };

  const letterCount = letterIndexes.length;

  // One line for both messages: the answer takes the place of the wrong guesses.
  const note = (() => {
    if (over) return t('race.typed.answerWas', { answer: item.answer });

    return race.wrongGuesses > 0 ? t('race.typed.wrong', { count: race.wrongGuesses }) : '';
  })();

  return (
    <RaceFrame onFinish={onFinish} race={race}>
      <div className={layout.prompt}>{item.prompt}</div>

      <LetterSlots
        answer={item.answer}
        label={t('race.typed.slotsLabel', { count: letterCount })}
        revealed={shown}
        showAll={over}
      />

      <form
        className={classNames(layout.answerRow, shakeKey > 0 && !over && styles.wrong)}
        key={`form-${shakeKey}`}
        noValidate
        onSubmit={submit}
      >
        <TextField
          autoCapitalize="off"
          autoComplete="off"
          disabled={over}
          hideLabel
          inputRef={inputRef}
          label={t('race.typed.label')}
          onChange={(text) => setTyped({ round: race.round, text })}
          placeholder={t('race.typed.placeholder')}
          spellCheck={false}
          value={guess}
          width="compact"
        />

        <Button disabled={over || guess.trim() === ''} type="submit" variant="accent">
          {t('race.typed.submit')}
        </Button>
      </form>

      <p aria-live="polite" className={classNames(styles.note, over && styles.answer)}>
        {note}
      </p>
    </RaceFrame>
  );
}

TypedRace.displayName = 'TypedRace';

export default TypedRace;
