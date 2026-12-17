import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { readSvgDirectory } from '../src/sprite.ts';
import { parseCli } from '../src/cli.ts';

test('empty directories are rejected', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'sprite-empty-'));
  try {
    await assert.rejects(readSvgDirectory(dir), (error: unknown) => {
      return error instanceof Error && error.message.includes('no .svg files');
    });
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test('parseCli requires an input unless help is requested', () => {
  assert.throws(() => parseCli([]), (error: unknown) => {
    return error instanceof Error && error.message.includes('missing input');
  });
  assert.equal(parseCli(['--help']).help, true);
});
