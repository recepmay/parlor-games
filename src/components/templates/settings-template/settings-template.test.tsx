// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';
import { offerResults } from '@/libraries/utilities/online/results-transfer';
import { broadcastRoomNetwork } from '@/libraries/utilities/online/room-network-broadcast';
import { exportPlayData } from '@/libraries/utilities/progress/play-data';

import SettingsTemplate from './settings-template';

const renderSettings = () =>
  render(
    <I18nProvider>
      <SettingsTemplate />
    </I18nProvider>
  );

beforeEach(() => localStorage.clear());

describe('SettingsTemplate', () => {
  it('keeps the name and the picture at once', async () => {
    const { container } = renderSettings();
    fireEvent.change(screen.getByRole('textbox', { name: 'Your name' }), {
      target: { value: 'Ada' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Crown' }));

    expect(screen.getByRole('button', { name: 'Crown' })).toHaveAttribute('aria-pressed', 'true');
    expect(localStorage.getItem('bentolino:picture')).toBe('pic-crown');
    expect(localStorage.getItem('bentolino:player-names')).toContain('Ada');
    expect(await axe(container)).toHaveNoViolations();
  });

  it('switches motion off and on', () => {
    renderSettings();
    const control = screen.getByRole('switch', { name: /Less motion/ });
    fireEvent.click(control);
    expect(control).toHaveAttribute('aria-checked', 'true');
    expect(document.documentElement.dataset.motion).toBe('less');
    fireEvent.click(control);
    expect(document.documentElement.dataset.motion).toBeUndefined();
  });

  it('asks before it deletes everything', () => {
    localStorage.setItem('bentolino:record:nim', '{"win":2,"lose":1,"draw":0}');
    renderSettings();
    fireEvent.click(screen.getByRole('button', { name: 'Delete my results' }));
    expect(localStorage.getItem('bentolino:record:nim')).not.toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Yes, delete everything' }));
    expect(screen.getByText('Everything is deleted.')).toBeInTheDocument();
    expect(localStorage.getItem('bentolino:record:nim')).toBeNull();
  });

  it('loads a copy, and says so when a file is something else', async () => {
    renderSettings();
    const field = document.querySelector('input[type=file]') as HTMLInputElement;

    const choose = (text: string) =>
      fireEvent.change(field, { target: { files: [new File([text], 'copy.json')] } });

    choose('not a copy');
    expect(
      await screen.findByText('This file is not a copy of Bentolino results.')
    ).toBeInTheDocument();

    choose(
      JSON.stringify({
        app: 'bentolino',
        entries: { 'bentolino:record:nim': '{"win":4,"lose":0,"draw":0}' },
        version: 1,
      })
    );
    expect(await screen.findByText('Your copy is loaded.')).toBeInTheDocument();
    expect(localStorage.getItem('bentolino:record:nim')).toContain('4');
  });

  it('gets the results from another device, and asks before it replaces any', async () => {
    window.history.replaceState(null, '', '/settings/?network=local');
    localStorage.setItem('bentolino:record:nim', '{"win":7,"lose":0,"draw":0}');

    const offer = await offerResults({
      network: broadcastRoomNetwork,
      onReceived: () => undefined,
      text: exportPlayData(),
    });

    localStorage.setItem('bentolino:record:nim', '{"win":1,"lose":0,"draw":0}');
    const { container } = renderSettings();
    const field = screen.getByRole('textbox', { name: 'Code from the other device' });
    fireEvent.change(field, { target: { value: 'nope' } });
    fireEvent.click(screen.getByRole('button', { name: 'Get results' }));
    expect(screen.getByText(/That is not a code/)).toBeInTheDocument();

    fireEvent.change(field, { target: { value: offer.code } });
    fireEvent.click(screen.getByRole('button', { name: 'Get results' }));
    const yes = await screen.findByRole('button', { name: 'Yes, replace them' });
    expect(localStorage.getItem('bentolino:record:nim')).toContain('"win":1');
    expect(await axe(container)).toHaveNoViolations();
    fireEvent.click(yes);
    expect(screen.getByText('Your results are on this device now.')).toBeInTheDocument();
    expect(localStorage.getItem('bentolino:record:nim')).toContain('"win":7');
    window.history.replaceState(null, '', '/');
  });
});
