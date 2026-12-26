import { globSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const SOURCE = resolve(import.meta.dirname, '..');

describe('game content', () => {
  it('is only imported by the games that use it, so no other page downloads it', () => {
    const importers = globSync('**/*.{ts,tsx}', { cwd: SOURCE })
      .map((file) => file.replaceAll('\\', '/'))
      .filter((file) => !/\.test\.tsx?$/.test(file))
      .filter((file) =>
        /from '[^']*\/content(\/|')/.test(readFileSync(resolve(SOURCE, file), 'utf8'))
      );

    expect(importers.length).toBeGreaterThan(0);
    expect(importers.filter((file) => !file.startsWith('components/modules/'))).toEqual([]);
  });
});
