// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import QrCode from './qr-code';

describe('QrCode', () => {
  it('draws a code for the link', async () => {
    render(
      <QrCode label="QR code for the invite link" value="https://example.com/room/?code=K7MQ2X" />
    );

    const image = await screen.findByRole('img', { name: 'QR code for the invite link' });

    expect(image.querySelector('path')?.getAttribute('d')?.length).toBeGreaterThan(100);
  });

  it('has no accessibility violations', async () => {
    const { container } = render(<QrCode label="QR code" value="https://example.com" />);
    await screen.findByRole('img');

    expect(await axe(container)).toHaveNoViolations();
  });
});
