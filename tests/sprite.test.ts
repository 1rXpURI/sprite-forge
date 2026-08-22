import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { buildIndex, buildSprite, parseSvg, readSvgDirectory } from '../src/sprite.ts';
import { parseCli } from '../src/cli.ts';

test('parseSvg extracts viewBox and body', () => {
  const symbol = parseSvg(`<svg viewBox='0 0 16 16'><path d='M0 0h16v16z'/></svg>`, 'box.svg');
  assert.equal(symbol.id, 'box');
  assert.equal(symbol.viewBox, '0 0 16 16');
  assert.ok(symbol.body.includes('<path'));
});

test('prefix namespaces generated ids', () => {
  const symbol = parseSvg(`<svg><circle cx='1' cy='1' r='1'/></svg>`, 'dot.svg', { prefix: 'ui' });
  assert.equal(symbol.id, 'ui-dot');
  assert.equal(symbol.viewBox, '0 0 24 24');
});

test('buildSprite wraps symbols', () => {
  const symbols = [parseSvg(`<svg viewBox='0 0 8 8'><rect width='8' height='8'/></svg>`, 'square.svg')];
  const sprite = buildSprite(symbols);
  assert.match(sprite, /<symbol id='square' viewBox='0 0 8 8'>/);
  assert.ok(sprite.includes('</symbol>'));
});

test('buildIndex records count and hash', () => {
  const symbols = [parseSvg(`<svg><path d='M0 0'/></svg>`, 'line.svg')];
  const index = JSON.parse(buildIndex(symbols)) as { count: number; symbols: { hash: string }[] };
  assert.equal(index.count, 1);
  assert.equal(index.symbols[0]?.hash.length, 12);
});

test('readSvgDirectory skips duplicates and invalid files', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'sprite-'));
  try {
    await writeFile(path.join(dir, 'one.svg'), `<svg viewBox='0 0 10 10'><path d='M0 0'/></svg>`);
    await writeFile(path.join(dir, 'a_b.svg'), `<svg><path d='M1 1'/></svg>`);
    await writeFile(path.join(dir, 'a-b.svg'), `<svg><path d='M2 2'/></svg>`);
    await writeFile(path.join(dir, 'broken.svg'), '<div>not svg</div>');
    const result = await readSvgDirectory(dir);
    assert.equal(result.symbols.length, 2);
    assert.equal(result.skipped.length, 2);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test('parseCli reads output and prefix', () => {
  const options = parseCli(['icons', '--out', 'dist/sprite.svg', '--prefix', 'ui']);
  assert.equal(options.input, 'icons');
  assert.equal(options.out, 'dist/sprite.svg');
  assert.equal(options.prefix, 'ui');
});
