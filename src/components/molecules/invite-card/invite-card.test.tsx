// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import InviteCard from './invite-card';
import { INVITE_CARD_STUB } from './invite-card.stubs';

describe('InviteCard', () => {
  it('has no accessibility violations', async () => {
    const { container } = render(<InviteCard {...INVITE_CARD_STUB} />);

    expect(await axe(container)).toHaveNoViolations();
  });

  it('shows the code, and the link only when it cannot be copied', async () => {
    const writeText = vi.fn().mockRejectedValue(new Error('blocked'));
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    render(<InviteCard {...INVITE_CARD_STUB} />);
    expect(screen.getByText('K7MQ2X')).toBeTruthy();
    expect(screen.queryByLabelText('Invite link')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /Copy link/ }));

    expect(await screen.findByLabelText('Invite link')).toHaveProperty(
      'value',
      INVITE_CARD_STUB.link
    );
  });

  it('copies the link and says so', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    render(<InviteCard {...INVITE_CARD_STUB} />);

    fireEvent.click(screen.getByRole('button', { name: /Copy link/ }));

    await waitFor(() => expect(screen.getByText('Copied')).toBeTruthy());
    expect(writeText).toHaveBeenCalledWith(INVITE_CARD_STUB.link);
  });

  it('has no share button on a device without a share sheet', () => {
    Object.defineProperty(navigator, 'share', { configurable: true, value: undefined });
    render(<InviteCard {...INVITE_CARD_STUB} />);

    expect(screen.queryByRole('button', { name: 'Share' })).toBeNull();
  });

  it('opens the share sheet with the link', async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'share', { configurable: true, value: share });
    render(<InviteCard {...INVITE_CARD_STUB} />);

    fireEvent.click(screen.getByRole('button', { name: 'Share' }));

    await waitFor(() =>
      expect(share).toHaveBeenCalledWith(expect.objectContaining({ url: INVITE_CARD_STUB.link }))
    );
  });

  it('shows and hides the QR code', async () => {
    render(<InviteCard {...INVITE_CARD_STUB} />);

    fireEvent.click(screen.getByRole('button', { name: 'Show QR code' }));
    expect(await screen.findByRole('img', { name: 'QR code for the invite link' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Hide QR code' }));
    expect(screen.queryByRole('img')).toBeNull();
  });
});
