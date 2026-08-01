import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';

export type SvgSymbol = {
  id: string;
  viewBox: string;
  body: string;
  source: string;
  hash: string;
};

export type SpriteOptions = {
  prefix?: string;
};

const SVG_PATTERN = /<svg\b([^>]*)>([\s\S]*?)<\/svg>/i;
const VIEW_BOX_PATTERN = /viewBox\s*=\s*['\"]([^'\"]+)['\"]/i;

export function slugify(value: string): string {
  const cleaned = value
    .toLowerCase()
    .replace(/\.svg$/i, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || 'icon';
}

function viewBoxFrom(attrs: string): string {
  return attrs.match(VIEW_BOX_PATTERN)?.[1] ?? '0 0 24 24';
}

export function parseSvg(source: string, sourceName: string, options: SpriteOptions = {}): SvgSymbol {
  const match = source.match(SVG_PATTERN);
  if (!match) throw new Error(`${sourceName}: missing <svg> root`);
  const attrs = match[1] ?? '';
  const body = (match[2] ?? '').trim();
  if (!body) throw new Error(`${sourceName}: empty <svg> body`);
  const base = path.basename(sourceName, path.extname(sourceName));
  const id = [options.prefix, slugify(base)].filter(Boolean).join('-');
  const hash = createHash('sha256').update(source).digest('hex').slice(0, 12);
  return { id, viewBox: viewBoxFrom(attrs), body, source: sourceName, hash };
}

export function buildSprite(symbols: SvgSymbol[]): string {
  const lines = [`<svg xmlns='http://www.w3.org/2000/svg' style='display:none'>`];
  for (const symbol of symbols) {
    lines.push(`  <symbol id='${symbol.id}' viewBox='${symbol.viewBox}'>`);
    lines.push(`    ${symbol.body}`);
    lines.push('  </symbol>');
  }
  lines.push('</svg>');
  return lines.join('\n') + '\n';
}

export function buildIndex(symbols: SvgSymbol[]): string {
  const rows = symbols.map(({ id, viewBox, source, hash }) => ({ id, viewBox, source, hash }));
  return JSON.stringify({ count: rows.length, symbols: rows }, null, 2) + '\n';
}

export async function readSvgDirectory(directory: string, options: SpriteOptions = {}): Promise<{ symbols: SvgSymbol[]; skipped: string[] }> {
  const entries = await readdir(directory, { withFileTypes: true });
  const names = entries
    .filter((entry) => entry.isFile() && entry.name.toLowerCase().endsWith('.svg'))
    .map((entry) => entry.name)
    .sort();
  if (names.length === 0) throw new Error(`no .svg files found in ${directory}`);
  const symbols: SvgSymbol[] = [];
  const skipped: string[] = [];
  const seen = new Set<string>();
  for (const name of names) {
    try {
      const source = await readFile(path.join(directory, name), 'utf8');
      const symbol = parseSvg(source, name, options);
      if (seen.has(symbol.id)) {
        skipped.push(`${name}: duplicate id ${symbol.id}`);
        continue;
      }
      seen.add(symbol.id);
      symbols.push(symbol);
    } catch (error) {
      skipped.push(`${name}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  if (symbols.length === 0) throw new Error(`no usable SVG files found in ${directory}`);
  return { symbols, skipped };
}
