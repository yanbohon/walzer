// The example songs through the runner and the Score v2 compiler.
//
// Every example is a song in Walzer's pattern language: it must evaluate and
// compile without warnings into a valid score, loop (or play once) over the length it
// was written for, play only sounds that ship with Walzer (so it renders offline and in
// games), and give every named track something to play.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { evaluate } from "../src/pattern/evaluate.ts";
import { compileProgram, validateScore } from "../src/score/index.ts";

/** Length in bars, tempo in bpm, a sane range for the event count, and whether
 * the song plays once instead of looping. */
const EXPECTED: Record<
  string,
  { bars: number; bpm: number; events: [number, number]; once?: true }
> = {
  "full-throttle.music.js": {
    bars: 16,
    bpm: 128,
    events: [1010, 1520],
    once: true,
  },
};

/** Methods and builders of Walzer's first language that no longer exist. */
const REMOVED =
  /\.(highpass|humanize|sweep|backwards|prob|synth|veltrack|keytrack|filterEnv)\(|\b(weight|rest)\(/;

const files = readdirSync("examples")
  .filter((f) => f.endsWith(".music.js"))
  .sort();

const compiled = (file: string) => {
  const source = readFileSync(`examples/${file}`, "utf8");
  const program = evaluate(source);
  return { source, program, ...compileProgram(program) };
};

test("every example is listed", () => {
  assert.deepEqual(files, Object.keys(EXPECTED).sort());
});

for (const file of files) {
  test(`example ${file} compiles cleanly`, () => {
    const { source, program, score, warnings, sources, deferred } =
      compiled(file);
    const expected = EXPECTED[file]!;
    assert.doesNotMatch(source, REMOVED);
    assert.deepEqual(program.warnings, []);
    assert.deepEqual(warnings, []);
    assert.deepEqual(validateScore(score), []);
    assert.ok(score.title, "title");
    assert.equal(score.loop === false, !!expected.once, "loops");
    assert.equal(score.cycles, expected.bars);
    assert.ok(Math.abs(score.cps * 240 - expected.bpm) < 1e-9, "tempo");
    const [low, high] = expected.events;
    assert.ok(
      score.events.length >= low && score.events.length <= high,
      `${score.events.length} events`,
    );
    // Named tracks, each of which plays.
    assert.ok(score.tracks.every((t) => /^[a-z][A-Za-z]*$/.test(t.name)));
    for (const [index, track] of score.tracks.entries())
      assert.ok(
        score.events.some((e) => e.track === index),
        `${track.name} is silent`,
      );
    // Only bundled sounds: no network, nothing to load later.
    for (const [id, asset] of Object.entries(sources))
      assert.equal(asset.bundled, true, id);
    assert.deepEqual(deferred, []);
  });
}

/** Per track: the bars it plays in, and the pitch classes it plays in one bar. */
const reader = (file: string) => {
  const { score } = compiled(file);
  const bar = 1 / score.cps;
  const events = (name: string) => {
    const index = score.tracks.findIndex((t) => t.name === name);
    assert.ok(index >= 0, `${file} has no track ${name}`);
    return score.events.filter((e) => e.track === index);
  };
  return {
    score,
    bar,
    events,
    bars: (name: string) =>
      new Set(events(name).map((e) => Math.floor(e.t / bar + 1e-6))),
    pitchClasses: (name: string, b: number) =>
      new Set(
        events(name)
          .filter((e) => e.t >= b * bar - 1e-6 && e.t < (b + 1) * bar - 1e-6)
          .map((e) => ((Math.round(e.note!) % 12) + 12) % 12),
      ),
  };
};

// Full Throttle opens the editor: the intro plays from bar 0, the groove from bar 4, and the
// sound effects follow the film's picture events from the first bar to the logo.
test("full-throttle.music.js follows the film's sections", () => {
  const { bars } = reader("full-throttle.music.js");
  assert.ok(bars("intro").has(0), "intro misses bar 0");
  for (const name of ["kick", "clap", "hats", "sub", "chip"])
    assert.ok(bars(name).has(4), `${name} misses bar 4`);
  assert.ok(!bars("kick").has(3), "the kick drops out in the carriage");
  for (const name of ["stabs", "lead"])
    assert.ok(bars(name).has(10), `${name} misses the drop`);
  assert.ok(bars("chords").has(14), "the logo chord misses bar 14");
  assert.ok(bars("fxType").has(0), "typing bleeps miss bar 0");
  assert.ok(bars("fxPing").has(2), "relay pings miss bar 2");
  assert.ok(bars("fxImpact").has(14), "the logo impact misses bar 14");
});
