// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import AnswerForm from './answer-form';

const renderForm = (onSubmit = vi.fn(), disabled = false) => {
  render(
    <AnswerForm buttonLabel="Send" disabled={disabled} label="Your answer" onSubmit={onSubmit} />
  );

  return onSubmit;
};

const type = (text: string) =>
  fireEvent.change(screen.getByLabelText('Your answer'), { target: { value: text } });

describe('AnswerForm', () => {
  it('has no accessibility violations', async () => {
    const { container } = render(
      <AnswerForm buttonLabel="Send" label="Your answer" onSubmit={vi.fn()} />
    );

    expect(await axe(container)).toHaveNoViolations();
  });

  it('submits the trimmed text and clears the field', () => {
    const onSubmit = renderForm();
    type('  forty two ');

    fireEvent.click(screen.getByRole('button', { name: 'Send' }));

    expect(onSubmit).toHaveBeenCalledWith('forty two');
    expect(screen.getByLabelText('Your answer')).toHaveValue('');
  });

  it('keeps the text when the answer is refused', () => {
    const onSubmit = renderForm(vi.fn(() => false));
    type('oops');

    fireEvent.click(screen.getByRole('button', { name: 'Send' }));

    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(screen.getByLabelText('Your answer')).toHaveValue('oops');
  });

  it('does not submit an empty answer', () => {
    const onSubmit = renderForm();
    type('   ');

    expect(screen.getByRole('button', { name: 'Send' })).toBeDisabled();
    fireEvent.submit(screen.getByLabelText('Your answer'));
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('cannot be used while disabled', () => {
    renderForm(vi.fn(), true);

    expect(screen.getByLabelText('Your answer')).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Send' })).toBeDisabled();
  });
});
