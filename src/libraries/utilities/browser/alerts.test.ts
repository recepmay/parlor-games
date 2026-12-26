// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { areAlertsOn, showAlert, switchAlerts } from './alerts';

const shown = vi.fn();

function allow(answer: NotificationPermission) {
  class FakeNotification extends EventTarget {
    static permission = answer;
    constructor(title: string, options: NotificationOptions) {
      super();
      shown(title, options.body);
    }

    static requestPermission = () => Promise.resolve(answer);
  }

  vi.stubGlobal('Notification', FakeNotification);
}

beforeEach(() => {
  localStorage.clear();
  shown.mockClear();
});

afterEach(() => vi.unstubAllGlobals());

describe('alerts', () => {
  it('stays quiet until somebody asks for alerts', async () => {
    allow('granted');
    await showAlert('Your move');
    expect(shown).not.toHaveBeenCalled();

    expect(await switchAlerts(true)).toBe(true);
    await showAlert('Your move');
    expect(shown).toHaveBeenCalledWith('Bentolino', 'Your move');

    await switchAlerts(false);
    expect(areAlertsOn()).toBe(false);
  });

  it('is off when the browser does not allow it', async () => {
    allow('denied');
    expect(await switchAlerts(true)).toBe(false);
    expect(areAlertsOn()).toBe(false);
  });
});
