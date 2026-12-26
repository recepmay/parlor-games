// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';

import ChallengeTemplate from './challenge-template';

const renderChallenge = (search: string) => {
  window.history.replaceState(null, '', `/challenge/${search}`);

  return render(
    <I18nProvider>
      <ChallengeTemplate />
    </I18nProvider>
  );
};

afterEach(() => window.history.replaceState(null, '', '/'));

describe('ChallengeTemplate', () => {
  it('shows the game with the score to beat, without accessibility violations', async () => {
    const { container } = renderChallenge('?game=gap-glider&level=hard&score=14&seed=99');

    expect(await screen.findByRole('heading', { level: 1, name: 'Gap Glider' })).toBeVisible();
    expect(container).toHaveTextContent('Score to beat: 14');
    expect(screen.queryByRole('radiogroup', { name: 'Difficulty' })).not.toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });

  it('explains a link that lost a part on the way', () => {
    renderChallenge('?game=gap-glider&level=hard');

    expect(
      screen.getByRole('heading', { name: 'This challenge link is incomplete' })
    ).toBeVisible();
  });
});
