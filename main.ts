// Last-Line Deduper: fastest Node 22 dedup.
//
// Keep each distinct line once, at its LAST occurrence, in the order
// those last occurrences appear. Lines are compared byte-exactly:
// the input stays a Buffer, split on LF bytes only, so no decoding
// or normalisation can merge lines that differ. A Map keyed by each
// line's latin1 view (a byte-for-byte bijection) records the last
// index of every line in one pass; kept lines are written back in
// index order, each followed by LF.
//
// Input is the single /input/<id>.in; output is /output/<id>.out
// with the same id. MAKEFUN_INPUT_DIR / MAKEFUN_OUTPUT_DIR redirect
// both directories for a local dry run.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const inputDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

const inputName = readdirSync(inputDir)
  .sort()
  .find((name) => name.endsWith('.in'));
if (!inputName) {
  throw new Error('no .in file in the input directory');
}

const buf = readFileSync(join(inputDir, inputName));

// Split on LF bytes; a final line without LF still counts.
const lines: Buffer[] = [];
let start = 0;
for (let i = 0; i < buf.length; i++) {
  if (buf[i] === 0x0a) {
    lines.push(buf.subarray(start, i));
    start = i + 1;
  }
}
if (start < buf.length) lines.push(buf.subarray(start));

// Later writes overwrite earlier ones: the Map ends holding, for
// each distinct line, the index of its last occurrence.
const lastIndex = new Map<string, number>();
for (let i = 0; i < lines.length; i++) {
  lastIndex.set(lines[i].toString('latin1'), i);
}
const keep = [...lastIndex.values()].sort((a, b) => a - b);

const newline = Buffer.from('\n');
// One concat at the end beats many small writes.
const parts: Buffer[] = [];
for (const i of keep) {
  parts.push(lines[i], newline);
}

mkdirSync(outputDir, { recursive: true });
writeFileSync(
  join(outputDir, inputName.replace(/\.in$/, '.out')),
  Buffer.concat(parts),
);
