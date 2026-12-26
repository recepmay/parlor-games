// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';
import { GAME_PROPS_STUB } from '@/types/game.stubs';

import HiddenCode from './hidden-code';

const renderGame = () =>
  render(
    <I18nProvider>
      <HiddenCode {...GAME_PROPS_STUB} difficulty="medium" />
    </I18nProvider>
  );

describe('HiddenCode', () => {
  it('has no accessibility violations', async () => {
    const { container } = renderGame();

    expect(await axe(container)).toHaveNoViolations();
  });

  it('only lets a full guess be submitted and then records it with feedback', () => {
    renderGame();
    const submit = screen.getByRole('button', { name: 'Submit guess' });
    expect(submit).toBeDisabled();

    for (let slot = 0; slot < 4; slot++)
      fireEvent.click(screen.getByRole('button', { name: 'Red' }));
    expect(submit).toBeEnabled();

    fireEvent.click(submit);

    expect(screen.getAllByRole('listitem')).toHaveLength(1);
    expect(submit).toBeDisabled();
  });

  it('does not show the secret code while the game is running', () => {
    renderGame();

    expect(screen.queryByText('The code was')).not.toBeInTheDocument();
  });
});
