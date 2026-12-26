'use client';

import { type FormEvent, type HTMLAttributes, type Ref, useState } from 'react';

import TextField from '@/components/atoms/text-field/text-field';
import Button from '@/components/molecules/button/button';

import styles from './answer-form.module.scss';

export interface AnswerFormProps {
  /** The text on the submit button, for example "Guess". */
  buttonLabel: string;
  disabled?: boolean;
  /** Keeps the label for assistive technology but does not show it. */
  hideLabel?: boolean;
  inputMode?: HTMLAttributes<HTMLInputElement>['inputMode'];
  inputRef?: Ref<HTMLInputElement>;
  /** The visible label above the field. */
  label: string;
  maxLength?: number;
  /**
   * Called with the trimmed answer. Return `false` to keep the text in the field, for an
   * answer that was refused and can be corrected; anything else clears the field.
   */
  onSubmit: (answer: string) => boolean | void;
  placeholder?: string;
}

/** One labelled text field with a submit button, for games where the player types an answer. */
function AnswerForm({
  buttonLabel,
  disabled,
  hideLabel,
  inputMode,
  inputRef,
  label,
  maxLength,
  onSubmit,
  placeholder,
}: AnswerFormProps) {
  const [text, setText] = useState('');

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const answer = text.trim();
    if (disabled || answer === '') return;
    if (onSubmit(answer) !== false) setText('');
  };

  return (
    <form className={styles.root} onSubmit={submit}>
      <TextField
        autoCapitalize="off"
        autoComplete="off"
        autoCorrect="off"
        disabled={disabled}
        hideLabel={hideLabel}
        inputMode={inputMode}
        inputRef={inputRef}
        label={label}
        maxLength={maxLength}
        onChange={setText}
        placeholder={placeholder}
        spellCheck={false}
        value={text}
      />

      <Button disabled={disabled || text.trim() === ''} icon="play" type="submit" variant="accent">
        {buttonLabel}
      </Button>
    </form>
  );
}

AnswerForm.displayName = 'AnswerForm';

export default AnswerForm;
