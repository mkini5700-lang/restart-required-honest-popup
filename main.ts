import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// One brutally honest "Restart Required to Install Updates" popup,
// built as three beats that escalate by getting shorter — the joke
// is the honesty: the popup admits the update is trivial, admits
// the damage is total, and then admits the "later" button was
// never real. Each beat is a list of sentences, so the composition
// is a flat sentence list: the update beat states the pointless
// restart, the tabs beat states the unsalvageable loss, and the
// snooze beat lands the double kicker — "There is no snooze
// button. There never was." — four words after two sentences
// that keep shrinking, so the punchline lands on the shortest
// sentence of the line. Dry, specific, and painfully realistic:
// everyone has watched a restart eat unsaved work for an update
// nobody asked for, and everyone has clicked "Remind me later"
// knowing it was a lie.
const BEATS: readonly (readonly string[])[] = [
  // The restart is for a feature the user has never used.
  ["Restart required to update a feature you have never used."],
  // The 40 unsaved tabs will not survive the restart.
  ["Your 40 unsaved tabs will not survive."],
  // There is no snooze button, and there never was.
  ["There is no snooze button.", "There never was."],
];

// The line's sentences, flattened in beat order: exactly four,
// each shorter than the one before it, so the timing of the
// escalation is part of the data, not just a comment.
const SENTENCES: readonly string[] = BEATS.flat();

function buildLine(): string {
  return SENTENCES.join(" ");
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
  // The line is exactly its sentences joined with a single space,
  // in order, each appearing exactly once. A startsWith check
  // would let trailing junk or a duplicated sentence slip through.
  if (line !== buildLine()) {
    fail("entry is not exactly the composed sentences");
  }
  // Exactly four sentences: one for the update, one for the tabs,
  // two for the snooze kicker.
  if (SENTENCES.length !== 4) {
    fail(`entry must be exactly four sentences, got ${SENTENCES.length}`);
  }
  // Every sentence ends with a period and carries no stray space
  // at either end, so a sentence can neither run on nor be padded.
  for (const sentence of SENTENCES) {
    if (!sentence.endsWith(".")) {
      fail(`sentence does not end with a period: ${sentence}`);
    }
    if (sentence !== sentence.trim() || sentence.includes("  ")) {
      fail(`sentence has stray spacing: ${sentence}`);
    }
  }
  // The escalation is structural: each sentence is strictly
  // shorter than the one before it (57, 39, 27, 16 chars), so a
  // reworded beat that flattens the timing fails the gate.
  for (let i = 1; i < SENTENCES.length; i++) {
    if (SENTENCES[i].length >= SENTENCES[i - 1].length) {
      fail(
        `sentence ${i + 1} (${SENTENCES[i].length} chars) is not shorter ` +
          `than sentence ${i} (${SENTENCES[i - 1].length} chars)`,
      );
    }
  }
  // Exactly four periods in the whole line, one ending each
  // sentence ("used.", "survive.", "button.", "was."). A missing
  // or extra period would mean a sentence was altered.
  if (line.split(".").length - 1 !== 4) {
    fail("entry must contain exactly four periods");
  }
  if (!line.endsWith(".")) {
    fail("entry must end with a period");
  }
  if (line.includes("  ")) {
    fail("entry contains a double space");
  }
  // Plain ASCII only: byte length equals char length, so no hidden
  // character can smuggle extra content past the char gate.
  if (new TextEncoder().encode(line).length !== line.length) {
    fail("entry must be plain ASCII");
  }
  // The three concrete anchors the brief demands: the restart, the
  // 40 unsaved tabs, and the snooze button that never existed.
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
