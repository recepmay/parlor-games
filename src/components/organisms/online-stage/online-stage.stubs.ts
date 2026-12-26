import type { OnlineStageProps } from './online-stage';

export const ONLINE_STAGE_STUB: OnlineStageProps = {
  difficulty: 'medium',
  onFinish: () => undefined,
  online: null,
  reportScore: () => undefined,
  slug: 'tic-tac-toe',
  state: { phase: 'idle' },
};
