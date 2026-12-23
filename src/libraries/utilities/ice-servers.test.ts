import { describe, expect, it } from 'vitest';

import { parseIceServers } from './ice-servers';

describe('parseIceServers', () => {
  it('keeps the defaults when nothing is set', () => {
    expect(parseIceServers(undefined)).toBeUndefined();
    expect(parseIceServers('')).toBeUndefined();
  });

  it('reads a list of STUN and TURN servers', () => {
    const setting = JSON.stringify([
      { urls: 'stun:stun.example.com:3478' },
      { credential: 'secret', urls: ['turn:turn.example.com:443'], username: 'name' },
    ]);

    expect(parseIceServers(setting)).toHaveLength(2);
  });

  it('ignores settings that are not valid', () => {
    expect(parseIceServers('not json')).toBeUndefined();
    expect(parseIceServers('{"urls":"stun:x"}')).toBeUndefined();
    expect(parseIceServers('[{"urls":5}]')).toBeUndefined();
    expect(parseIceServers('[]')).toBeUndefined();
  });
});
