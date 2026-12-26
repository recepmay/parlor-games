// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';

import { offerResults, receiveResults } from './results-transfer';
import { broadcastRoomNetwork } from './room-network-broadcast';

const wait = (milliseconds = 30) => new Promise((resolve) => setTimeout(resolve, milliseconds));

describe('results transfer', () => {
  it('sends the results to one device, and then the code no longer works', async () => {
    const onReceived = vi.fn();
    const offer = await offerResults({ network: broadcastRoomNetwork, onReceived, text: 'mine' });

    expect(await receiveResults(offer.code, broadcastRoomNetwork)).toBe('mine');
    await wait();
    expect(onReceived).toHaveBeenCalledOnce();
    await expect(receiveResults(offer.code, broadcastRoomNetwork)).rejects.toThrow('not-found');
  });

  it('gives nothing once the offer is taken back', async () => {
    const offer = await offerResults({
      network: broadcastRoomNetwork,
      onReceived: vi.fn(),
      text: 'mine',
    });

    offer.stop();
    await expect(receiveResults(offer.code, broadcastRoomNetwork)).rejects.toThrow('not-found');
  });
});
