import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import { GAME_SLUGS } from '@/libraries/constants/games';

import ui from './en/ui.json';

/** Walks the dictionary into dotted-path → string/string[] entries. */
function flatten(node: unknown, prefix = ''): Map<string, string | string[]> {
  const out = new Map<string, string | string[]>();

  if (typeof node === 'string' || Array.isArray(node)) {
    out.set(prefix, node as string | string[]);

    return out;
  }

  for (const [key, value] of Object.entries(node as Record<string, unknown>)) {
    flatten(value, prefix ? `${prefix}.${key}` : key).forEach((entryValue, entryKey) =>
      out.set(entryKey, entryValue)
    );
  }

  return out;
}

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return name === 'locales' ? [] : sourceFiles(path);

    return /\.(ts|tsx)$/.test(name) && !/\.test\.tsx?$/.test(name) ? [path] : [];
  });
}

const entries = flatten(ui);

const sources = sourceFiles(join(process.cwd(), 'src')).map((path) => ({
  path,
  text: readFileSync(path, 'utf8'),
}));

/** Extracts `t('key', { a, b: 1 })` calls: the key and the parameter names passed. */
function callsWithParams(): { file: string; key: string; params: string[] }[] {
  const calls: { file: string; key: string; params: string[] }[] = [];

  for (const { path, text } of sources) {
    for (const match of text.matchAll(/\bt\(\s*'([^']+)'\s*,\s*\{/g)) {
      let depth = 1;
      let index = (match.index ?? 0) + match[0].length;
      const start = index;

      while (depth > 0 && index < text.length) {
        if (text[index] === '{') depth++;
        else if (text[index] === '}') depth--;
        index++;
      }

      const body = text.slice(start, index - 1);
      const params: string[] = [];
      let level = 0;
      let current = '';

      const flush = () => {
        const name = /^\s*([A-Za-z_]\w*)\s*(?::|$)/.exec(current)?.[1];
        if (name) params.push(name);
        current = '';
      };

      for (const char of body) {
        if ('([{'.includes(char)) level++;
        if (')]}'.includes(char)) level--;
        if (char === ',' && level === 0) flush();
        else current += char;
      }

      flush();
      calls.push({ file: path, key: match[1] as string, params });
    }
  }

  return calls;
}

describe('ui.json', () => {
  it('has no empty strings', () => {
    entries.forEach((value, key) => {
      const list = Array.isArray(value) ? value : [value];
      list.forEach((text) => expect(text.trim().length, key).toBeGreaterThan(0));
    });
  });

  it('gives every game a title, tagline, rules and note', () => {
    expect(Object.keys(ui.games).sort()).toEqual([...GAME_SLUGS].sort());
    GAME_SLUGS.forEach((slug) => {
      const game = ui.games[slug];
      expect(game.title.length, slug).toBeGreaterThan(0);
      expect(game.tagline.length, slug).toBeGreaterThan(0);
      expect(game.note.length, slug).toBeGreaterThan(0);
      expect(game.rules.length, slug).toBeGreaterThanOrEqual(3);
    });
  });

  it('keeps game titles unique', () => {
    const titles = GAME_SLUGS.map((slug) => ui.games[slug].title);
    expect(new Set(titles).size).toBe(titles.length);
  });

  it('supplies every placeholder a string needs, and uses every parameter it is given', () => {
    for (const { file, key, params } of callsWithParams()) {
      const value = entries.get(key);
      if (typeof value !== 'string') continue; // dynamic or missing keys are caught by the compiler
      const placeholders = [...value.matchAll(/\{(\w+)\}/g)].map((match) => match[1] as string);
      const where = `${key} (${file.split('/src/')[1]})`;
      placeholders.forEach((name) => expect(params, `${where} needs {${name}}`).toContain(name));
      params.forEach((name) =>
        expect(placeholders, `${where} is given "${name}" but never shows it`).toContain(name)
      );
    }
  });

  it('has no orphaned labels: every key is referenced somewhere in the source', () => {
    const joined = sources.map((entry) => entry.text).join('\n');

    const dynamicPrefixes = [...joined.matchAll(/`([a-zA-Z.]+\.)\$\{/g)].map(
      (match) => match[1] as string
    );

    const orphans = [...entries.keys()].filter((key) => {
      if (joined.includes(`'${key}'`) || joined.includes(`\`${key}\``)) return false;

      return !dynamicPrefixes.some((prefix) => key.startsWith(prefix));
    });

    expect(orphans).toEqual([]);
  });
});
