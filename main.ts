import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// The line is built from its three beats, each a named constant, so the
// composition is visible and checkable instead of one opaque string —
// one brutally honest "Restart Required to Install Updates" popup:
// - update: the restart is for a feature the user has never used;
// - tabs: the 40 unsaved tabs will not survive the restart;
// - snooze: there is no snooze button, and there never was.
// The joke is the honesty: the popup admits the update is trivial,
// admits the damage is total, and then admits the "later" button was
// never real. Three escalating confessions, each shorter than the
// last, so the punchline lands on the final four words.
// Dry, specific, and painfully realistic: everyone has watched a
// restart eat unsaved work for an update nobody asked for, and
// everyone has clicked "Remind me later" knowing it was a lie.
const UPDATE_BEAT =
  "Restart required to update a feature you have never used.";
const TABS_BEAT = "Your 40 unsaved tabs will not survive.";
const SNOOZE_BEAT = "There is no snooze button. There never was.";

// The beats in order, as one array: the composition is a single join,
// so no beat can be dropped, duplicated, or reordered by accident.
const BEATS: readonly string[] = [UPDATE_BEAT, TABS_BEAT, SNOOZE_BEAT];

function buildLine(): string {
  return BEATS.join(" ");
}

// Entry gate: /output/entry.txt must be UTF-8 text of 1 to 199
// characters, not only white space. This line is 140 chars.
const MIN_CHARS = 1;
const MAX_CHARS = 199;

const LINE = buildLine();

function fail(message: string): never {
  console.error(`error: ${message}`);
  process.exit(1);
}

function outputDir(): string {
  return process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
}

function validate(line: string): void {
  if (line.length < MIN_CHARS || line.length > MAX_CHARS) {
    fail(`entry is ${line.length} chars, gate is ${MIN_CHARS}-${MAX_CHARS}`);
  }
  if (line.includes("\n") || line.includes("\r")) {
    fail("entry must be a single line");
  }
  if (line.trim().length === 0) {
    fail("entry must not be blank");
  }
  // The three beats must compose exactly: the line is nothing more
  // and nothing less than the beats joined with a single space, in
  // order, each appearing exactly once. A startsWith check would let
  // trailing junk or a duplicated beat slip through the length gate.
  if (line !== buildLine()) {
    fail("entry is not exactly the composed beats");
  }
  // Every beat appears exactly once, in array order, back to back:
  // walk the line beat by beat so a reordered or repeated beat fails.
  let cursor = 0;
  for (const beat of BEATS) {
    if (!line.startsWith(beat, cursor)) {
      fail("entry beats are out of order");
    }
    cursor += beat.length + 1;
    if (line.indexOf(beat, cursor) !== -1) {
      fail("entry repeats a beat");
    }
  }
  // Exactly four periods in the whole line, one ending each sentence
  // ("used.", "survive.", "button.", "was."). A missing or extra
  // period would mean a beat was altered.
  if (line.split(".").length - 1 !== 4) {
    fail("entry must contain exactly four periods");
  }
  if (!line.endsWith(".")) {
    fail("entry must end with a period");
  }
  if (line.includes("  ")) {
    fail("entry contains a double space");
  }
  if (!line.includes("Restart required")) {
    fail("entry must hold the concrete anchor: the restart");
  }
  if (!line.includes("40 unsaved tabs")) {
    fail("entry must hold the concrete anchor: the 40 unsaved tabs");
  }
  if (!line.includes("snooze button")) {
    fail("entry must hold the concrete anchor: the snooze button");
  }
}

function main(): void {
  validate(LINE);
  const dir = outputDir();
  mkdirSync(dir, { recursive: true });
  const target = join(dir, "entry.txt");
  writeFileSync(target, LINE, "utf8");
  const written = readFileSync(target, "utf8");
  if (written !== LINE) {
    fail("read-back mismatch: entry.txt does not hold the line");
  }
  console.log(`wrote ${LINE.length} chars to ${target}`);
}

main();
