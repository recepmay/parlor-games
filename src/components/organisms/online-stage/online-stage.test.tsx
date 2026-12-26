// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';
import ui from '@/locales/en/ui.json';

import OnlineStage, { type OnlineStageProps } from './online-stage';
import { ONLINE_STAGE_STUB } from './online-stage.stubs';

const setup = (props: Partial<OnlineStageProps> = {}) =>
  render(
    <I18nProvider>
      <OnlineStage {...ONLINE_STAGE_STUB} {...props} />
    </I18nProvider>
  );

describe('OnlineStage', () => {
  it('has no accessibility violations', async () => {
    const { container } = setup();

    expect(await axe(container)).toHaveNoViolations();
  });

  it('says what is going on until a match starts', () => {
    setup({ state: { phase: 'connecting' } as OnlineStageProps['state'] });

    expect(screen.getByText(ui.room.connecting)).toBeInTheDocument();
  });
});
