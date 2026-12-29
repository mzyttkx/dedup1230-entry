// Keep each distinct line once, at its LAST occurrence, in the order those
// last occurrences appear. Lines are compared byte-exactly: the input is
// handled as a Buffer and split on LF bytes only, so no decoding or
// normalisation can merge lines that differ. A Map keyed by the line's
// latin1 view (a byte-for-byte bijection) records the last index of each
// line in one pass; kept lines are then written in index order.
// Reads the only /input/<id>.in, writes /output/<id>.out (same id) ending
// with a single trailing LF. MAKEFUN_INPUT_DIR / MAKEFUN_OUTPUT_DIR
// redirect both directories for local grading.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";

const inputDir = process.env.MAKEFUN_INPUT_DIR || "/input";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
const inputName = readdirSync(inputDir).sort().find((n) => n.endsWith(".in"));
if (!inputName) throw new Error("no .in file in the input directory");

const buf = readFileSync(`${inputDir}/${inputName}`);
const lines = [];
let start = 0;
for (let i = 0; i < buf.length; i++) {
  if (buf[i] === 0x0a) {
    lines.push(buf.subarray(start, i));
    start = i + 1;
  }
}
if (start < buf.length) lines.push(buf.subarray(start));

const lastIndex = new Map();
for (let i = 0; i < lines.length; i++) {
  lastIndex.set(lines[i].toString("latin1"), i);
}
const keep = [...lastIndex.values()].sort((a, b) => a - b);

const parts = [];
for (const i of keep) {
  parts.push(lines[i], Buffer.from("\n"));
}
mkdirSync(outputDir, { recursive: true });
writeFileSync(`${outputDir}/${inputName.replace(/\.in$/, ".out")}`, Buffer.concat(parts));
