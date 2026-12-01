// The Funniest Gym Excuse — entry writer for make.fun
// (competition u-ronigrv-the-funniest-gym-excuse-59c7324c)
//
// Reads the one-line excuse from entry.txt next to this script, validates
// it against the competition gate, and copies it byte-for-byte into the
// output directory for the scorer.
//
// Gate, from the kit rules: /output/entry.txt must be UTF-8 text of 1 to
// 200 characters, not only whitespace, and a single line. The output file
// holds the entry exactly as shipped, trailing newline included.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const GATE_MAX_CHARS = 200;

function abort(message: string): never {
  console.error(`error: ${message}`);
  process.exit(1);
}

function loadEntry(sourcePath: string): Buffer {
  try {
    return readFileSync(sourcePath);
  } catch (err) {
    const code = (err as NodeJS.ErrnoException).code ?? (err as Error).message;
    abort(`cannot read ${sourcePath}: ${code}`);
  }
}

function checkGate(raw: Buffer): number {
  // Decode as UTF-8; invalid UTF-8 would be silently replaced by the
  // decoder, so re-encode and compare to catch it: the gate requires
  // real UTF-8 text, not a lossy approximation.
  const text = raw.toString("utf8");
  if (!Buffer.from(text, "utf8").equals(raw)) {
    abort("entry.txt is not valid UTF-8");
  }
  // A trailing line ending belongs to the file on disk, not to the line
  // itself, so set it aside for the checks below.
  const line = text.replace(/\r?\n$/, "");
  const chars = [...line].length; // Unicode code points, not UTF-16 units
  // (the gate counts characters; the file is measured in bytes, which is
  // why main() reports both numbers after writing).
  if (chars < 1 || chars > GATE_MAX_CHARS) {
    abort(`entry is ${chars} characters, must be 1 to ${GATE_MAX_CHARS}`);
  }
  if (line.trim().length === 0) {
    abort("entry is only whitespace");
  }
  if (line.includes("\n") || line.includes("\r")) {
    abort("entry must be a single line");
  }
  return chars;
}

function main(): void {
  const here = dirname(fileURLToPath(import.meta.url));
  const raw = loadEntry(join(here, "entry.txt"));
  const chars = checkGate(raw);

  // The grader sets MAKEFUN_OUTPUT_DIR; fall back to /output.
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  const outPath = join(outDir, "entry.txt");
  mkdirSync(outDir, { recursive: true });
  writeFileSync(outPath, raw);

  // Read the output back and confirm it matches byte for byte.
  const written = readFileSync(outPath);
  if (!written.equals(raw)) {
    abort("output file differs from entry.txt after writing");
  }
  console.log(`wrote ${raw.length} bytes (${chars} characters) to ${outPath}`);
}

main();
