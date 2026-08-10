import { parseArgs } from 'node:util';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { buildIndex, buildSprite, readSvgDirectory } from './sprite.ts';

export type CliOptions = {
  input: string;
  out: string;
  prefix?: string;
  index?: string;
  quiet: boolean;
  help: boolean;
};

export function usage(): string {
  return [
    'usage: sprite <icons-dir> [options]',
    '',
    'options:',
    '  -o, --out <file>      sprite output path (default: sprite.svg)',
    '      --prefix <text>   prefix for generated symbol ids',
    '      --index <file>    also write the JSON index to a file',
    '  -q, --quiet           do not print the index to stdout',
    '  -h, --help            show this text',
  ].join('\n');
}

export function parseCli(argv: string[]): CliOptions {
  const parsed = parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      out: { type: 'string', short: 'o', default: 'sprite.svg' },
      prefix: { type: 'string' },
      index: { type: 'string' },
      quiet: { type: 'boolean', short: 'q', default: false },
      help: { type: 'boolean', short: 'h', default: false },
    },
  });
  const input = parsed.positionals[0] ?? '';
  const help = Boolean(parsed.values.help);
  if (!input && !help) throw new Error('missing input directory');
  return {
    input,
    out: parsed.values.out ?? 'sprite.svg',
    prefix: parsed.values.prefix,
    index: parsed.values.index,
    quiet: Boolean(parsed.values.quiet),
    help,
  };
}

export async function run(argv: string[]): Promise<number> {
  let options: CliOptions;
  try {
    options = parseCli(argv);
  } catch (error) {
    console.error(`error: ${error instanceof Error ? error.message : String(error)}`);
    return 2;
  }
  if (options.help) {
    console.log(usage());
    return 0;
  }
  try {
    const { symbols, skipped } = await readSvgDirectory(options.input, { prefix: options.prefix });
    await mkdir(path.dirname(options.out), { recursive: true });
    await writeFile(options.out, buildSprite(symbols), 'utf8');
    const index = buildIndex(symbols);
    if (options.index) {
      await mkdir(path.dirname(options.index), { recursive: true });
      await writeFile(options.index, index, 'utf8');
    }
    if (!options.quiet) process.stdout.write(index);
    if (skipped.length > 0) console.error(`skipped ${skipped.length} file(s): ${skipped.join('; ')}`);
    return 0;
  } catch (error) {
    console.error(`error: ${error instanceof Error ? error.message : String(error)}`);
    return 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = await run(process.argv.slice(2));
}
