import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';

const client = new URL('../', import.meta.url);
const css = await readFile(new URL('src/index.css', client), 'utf8');

const tokensIn = (block) => Object.fromEntries([...block.matchAll(/--color-([a-z0-9-]+):\s*(#[0-9a-f]{6})/g)].map((m) => [m[1], m[2]]));
const light = tokensIn(css.slice(css.indexOf('@theme static'), css.indexOf('@layer base')));
// Dark mode overrides some tokens and inherits the others
const dark = { ...light, ...tokensIn(css.slice(css.indexOf('.dark {'), css.indexOf('h1,'))) };

function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

// Pairs that are really used together
const TEXT = [
  ...['canvas', 'surface', 'sunken', 'primary-soft'].flatMap((bg) => ['ink', 'ink-muted', 'primary'].map((fg) => [fg, bg])),
  ['ink', 'sunken-strong'],
  ['ink-muted', 'sunken-strong'],
  ['on-primary', 'primary'],
  ['on-band', 'band'],
  ['on-primary', 'primary-hover'],
  ['on-accent', 'accent'],
  ['on-accent', 'accent-hover'],
  ['accent-strong', 'canvas'],
  ['accent-strong', 'surface'],
  ['on-accent-strong', 'accent-strong'],
  ...['warning', 'danger'].flatMap((tone) => [`${tone}-soft`, 'canvas', 'surface'].map((bg) => [tone, bg])),
  ['on-danger', 'danger'],
  ...['easy', 'medium', 'hard'].map((level) => [level, `${level}-soft`]),
];
// Borders of controls, progress lines and chart marks
const GRAPHICS = [
  ...['line-strong', 'primary', 'accent-strong'].flatMap((fg) => ['canvas', 'surface'].map((bg) => [fg, bg])),
  ...['1', '2', '3', '4', '5', '6', 'other'].map((n) => [`chart-${n}`, 'surface']),
];

for (const [mode, theme] of [['light', light], ['dark', dark]]) {
  for (const [pairs, minimum] of [[TEXT, 4.5], [GRAPHICS, 3]]) {
    test(`${mode} theme: ${minimum === 3 ? 'graphics' : 'text'} meets WCAG AA`, () => {
      const failing = pairs
        .map(([fg, bg]) => ({ pair: `${fg} on ${bg}`, ratio: contrast(theme[fg], theme[bg]) }))
        .filter(({ ratio }) => !(ratio >= minimum)) // also catches a token that doesn't exist
        .map(({ pair, ratio }) => `${pair}: ${ratio.toFixed(2)}`);
      assert.deepEqual(failing, []);
    });
  }
}

test('colours are defined once, in index.css', async () => {
  const files = (await readdir(new URL('src/', client), { recursive: true })).filter((f) => /\.jsx?$/.test(f)).map((f) => `src/${f}`);
  // Tailwind's own palette is switched off, so one of these classes would silently do nothing
  const stockClass = /\b(?:slate|gray|zinc|neutral|stone|red|rose|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink)-\d{2,3}\b|\b(?:bg|text|border|fill|stroke)-(?:white|black)\b/g;
  const literal = /#[0-9a-f]{6}\b|\brgba?\(/gi;
  const found = {};
  for (const file of [...files, 'index.html', 'scripts/prerender-guide.mjs']) {
    const source = await readFile(new URL(file, client), 'utf8');
    const hits = [...(source.match(stockClass) ?? []), ...(source.match(literal) ?? [])];
    if (hits.length) found[file] = [...new Set(hits)];
  }
  assert.deepEqual(found, {});
});
