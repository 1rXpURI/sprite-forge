# sprite-forge

A small TypeScript command-line utility for merging a directory of SVG icons into a single symbol sprite. It emits a JSON index describing every merged icon and reports files that could not be parsed.

## Quick start

Requires Node 22 with TypeScript stripping enabled.

```sh
node --experimental-strip-types src/cli.ts icons/ --out dist/sprite.svg
```

Example input tree:

```text
icons/
  arrow-left.svg
  check.svg
  close.svg
```

The command writes `dist/sprite.svg` and prints an index like:

```json
{
  "count": 2,
  "symbols": [
    { "id": "arrow-left", "viewBox": "0 0 24 24", "source": "arrow-left.svg", "hash": "..." }
  ]
}
```

## Flags

| Flag | Alias | Default | Purpose |
| --- | --- | --- | --- |
| `--out` | `-o` | `sprite.svg` | Destination path for the generated sprite. |
| `--prefix` | | none | Prefix applied to every generated symbol id. |
| `--index` | | none | Write the JSON index to a file as well as stdout. |
| `--quiet` | `-q` | `false` | Suppress the index printed to stdout. |
| `--help` | `-h` | `false` | Print usage text and exit. |

Exit codes: `0` success, `1` input or write failure, `2` invalid arguments.

## Behaviour notes

- Files are read in sorted order so sprite output is reproducible.
- The symbol id comes from the file name, lowercased and slugified; `--prefix` adds a namespace.
- `viewBox` is copied from the root `<svg>` element and defaults to `0 0 24 24` when absent.
- Invalid or duplicate icons are skipped and reported on stderr; processing continues while at least one symbol remains.
- Each index entry includes a short SHA-256 digest of the source file for change tracking.

## Tests

```sh
npm test
```

The test suite uses `node:test` and covers parsing, sprite assembly, duplicate ids, and CLI argument handling.
