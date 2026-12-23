import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';

/**
 * A number or a date the app prints is formatted for the app's language —
 * `toLocaleString(i18n.language)` — never for whatever locale the system
 * is in. The two differ whenever the Mac is set to a language the app has
 * no translation for: the UI falls back to English while a bare
 * `toLocaleString()` goes on grouping digits the German or the French way,
 * and half the panels had been doing that while the chart beside them did
 * not, so the same count read `1.234.567` in one and `1,234,567` in the
 * other.
 */
const UNLOCALIZED = /\.toLocale(?:Date|Time)?String\(\s*(?:undefined\b[^)]*)?\)/g;

const SRC = resolve(__dirname, '../..');

function sources(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === '__tests__' || entry.name === 'bindings' ? [] : sources(path);
    return /\.tsx?$/.test(entry.name) ? [path] : [];
  });
}

describe('numbers and dates on screen', () => {
  it('are formatted for the app\'s language, not the system\'s', () => {
    const offenders = sources(SRC).flatMap(path => {
      const found = readFileSync(path, 'utf8').match(UNLOCALIZED) ?? [];
      return found.map(call => `${path.slice(SRC.length)}: ${call}`);
    });
    expect(offenders).toEqual([]);
  });
});
