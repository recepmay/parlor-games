// @vitest-environment jsdom
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import ScoreToBeat from './score-to-beat';

describe('ScoreToBeat', () => {
  it('names the score, without accessibility violations', async () => {
    const { container } = render(
      <ScoreToBeat hint="The same course." label="Score to beat:" score={42} />
    );

    expect(container).toHaveTextContent('Score to beat: 42');
    expect(await axe(container)).toHaveNoViolations();
  });
});
