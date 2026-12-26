// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { readStoredText, STORED_TEXT_EVENT, writeStoredText } from './stored-text';

const KEY = 'bentolino:test';

describe('stored text', () => {
  beforeEach(() => window.localStorage.clear());
  afterEach(() => void vi.restoreAllMocks());

  it('keeps a text, and tells the page about it', () => {
    const onChange = vi.fn();
    window.addEventListener(STORED_TEXT_EVENT, onChange, { once: true });

    writeStoredText(KEY, 'kept');

    expect(readStoredText(KEY)).toBe('kept');
    expect(onChange).toHaveBeenCalledOnce();
  });

  it('carries on without storage, for example in private mode', () => {
    const refuse = () => {
      throw new Error('blocked');
    };

    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(refuse);
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(refuse);

    expect(() => writeStoredText(KEY, 'lost')).not.toThrow();
    expect(readStoredText(KEY)).toBe('');
  });
});
