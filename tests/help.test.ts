// The editor's help tables (src/ui/help/): every function and control has help, and strings are explained by where they are used.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as library from "../src/pattern/index.ts";
import "../src/pattern/evaluate.ts";
import { CONTROLS, controlNames } from "../src/pattern/controls.ts";
import { INTERNAL, IGNORED } from "../src/ui/help/functions.ts";
import {
  CONTROL_HELP,
  FUNCTIONS,
  bankOptions,
  completions,
  controlHelp,
  documentOptIns,
  functionHelp,
  nameHelp,
  patternGrid,
  soundOptions,
  tokenLines,
  valueLines,
} from "../src/ui/help/index.ts";

test("every export of the pattern library has help or is listed as internal", () => {
  const missing = Object.keys(library).filter(
    (name) => !INTERNAL.has(name) && !functionHelp(name) && !controlHelp(name),
  );
  assert.deepEqual(missing, []);
  // INTERNAL lists only real exports.
  for (const name of INTERNAL) assert.ok(name in library, name);
});

test("every control and alias has help, and no row is a stray", () => {
  for (const name of controlNames) assert.ok(controlHelp(name), name);
  for (const row of CONTROL_HELP)
    assert.ok(
      CONTROLS.has(row.name) || row.name in library,
      `${row.name} is no control`,
    );
  const names = CONTROL_HELP.map((r) => r.name);
  assert.equal(new Set(names).size, names.length, "duplicate control rows");
});

test("every function row is a real function, method or REPL call", () => {
  const proto = library.Pattern.prototype as unknown as Record<string, unknown>;
  const repl = new Set(
    "song setcps setCps setcpm setCpm samples soundAlias aliasBank all each hush register setMaxPolyphony setGainCurve".split(
      " ",
    ),
  );
  for (const f of FUNCTIONS) {
    assert.ok(f.info.length > 4 && /[.。]$/.test(f.info), f.name);
    for (const name of [f.name, ...f.aliases])
      assert.ok(
        name in library || name in proto || repl.has(name),
        `${name} is not in the library`,
      );
  }
  const names = FUNCTIONS.flatMap((f) => [f.name, ...f.aliases]);
  const twice = names.filter((n, i) => names.indexOf(n) !== i);
  // hush is both a song-level call and a pattern method.
  assert.deepEqual(twice, ["hush"]);
  for (const name of IGNORED) assert.ok(nameHelp(name), name);
});

test("every function in the language reference that the library has gets help", () => {
  const doc = readFileSync("docs/API.md", "utf8");
  const names = new Set<string>();
  for (const line of doc.split("\n")) {
    const first = /^\| ([^|]+)\|(?: ([^|]*)\|)?/.exec(line);
    if (!first) continue;
    for (const cell of [first[1], first[2] ?? ""])
      for (const m of cell.matchAll(/`([A-Za-z_$][\w$]*)`/g)) names.add(m[1]!);
  }
  const proto = library.Pattern.prototype as unknown as Record<string, unknown>;
  const missing = [...names].filter(
    (n) => (n in library || n in proto) && !nameHelp(n) && !INTERNAL.has(n),
  );
  assert.deepEqual(missing, []);
});

test("names explain themselves with their signature and aliases", () => {
  assert.deepEqual(nameHelp("fast", { member: true }), [
    ".fast(factor)  加快播放：在一个周期内播放 factor 个周期的模式；factor 为模式时速度随时间变化。",
    "也可写作density。",
  ]);
  assert.match(
    nameHelp("lpf", { member: true })![0]!,
    /^\.lpf\(Hz\)  低通滤波器/,
  );
  assert.match(nameHelp("lpf")![1]!, /^同cutoff（也可写作lp、ctf）。$/);
  assert.match(nameHelp("seq")![0]!, /^seq\(a, b, …\)  /);
  assert.match(nameHelp("sine")![0]!, /^sine  /);
  assert.match(nameHelp("pianoroll", { member: true })![0]!, /忽略/);
  assert.equal(nameHelp("nope"), undefined);
});

test("strings are explained by where they are used", () => {
  const sound = valueLines("bd:3", { use: "s" });
  assert.match(sound[0]!, /^音色"bd"：采样bd:3，来自uzu-drumkit。$/);
  assert.ok(sound.some((l) => /随Walzer打包/.test(l)));
  assert.ok(sound.some((l) => /Unlicense/.test(l)));
  assert.match(
    valueLines("sawtooth", { use: "sound" }).join(" "),
    /sawtooth合成器/,
  );
  // Dirt-Samples and drum machines: explained as opt-in until the document loads them.
  assert.match(
    valueLines("jvbass", { use: "s" })[0]!,
    /^"jvbass"是Dirt-Samples中的音色。添加samples\('github:tidalcycles\/dirt-samples'\)/,
  );
  const dirt = new Set(["dirt"] as const);
  assert.match(
    valueLines("jvbass", { use: "s", optIns: dirt }).join(" "),
    /^音色"jvbass"：采样jvbass:0，来自Dirt-Samples。.*没有经过核实的许可证/,
  );
  assert.match(
    valueLines("gm_flute", { use: "s" }).join(" "),
    /FluidR3.*在音轨用到时下载/,
  );
  assert.match(valueLines("nope", { use: "s" })[0]!, /不是Walzer认识的音色/);
  assert.match(
    valueLines("bd", { use: "s", chain: { bank: "RolandTR909" } })[0]!,
    /^音色库"RolandTR909"（RolandTR909_bd）是鼓机音色包中的音色库。添加samples\('github:geikha\/tidal-drum-machines'\)/,
  );
  const machines = new Set(["machines"] as const);
  assert.match(
    valueLines("bd", {
      use: "s",
      chain: { bank: "RolandTR909" },
      optIns: machines,
    })[0]!,
    /^音色"bd"：采样RolandTR909_bd:0，来自鼓机音色包。$/,
  );
  assert.equal(
    valueLines("a4", { use: "note" })[0],
    "音符a4：MIDI 69，440.00 Hz。",
  );
  assert.equal(
    valueLines("60", { use: "note" })[0],
    "MIDI音符60：C4，261.63 Hz。",
  );
  assert.match(
    valueLines("2", { use: "n", chain: { scale: "C:minor" } })[0]!,
    /C:minor的音阶级数2：Eb3/,
  );
  assert.match(
    valueLines("1", { use: "n", chain: { chord: true } })[0]!,
    /和弦音1/,
  );
  assert.match(valueLines("3", { use: "n" })[0]!, /第几个采样/);
  const chord = valueLines("Am7", { use: "chord" });
  assert.match(chord[0]!, /A小七和弦，原位为A3 C4 E4 G4/);
  assert.match(chord[1]!, /使用\.voicing\(\)（ireal，below c5）：/);
  assert.match(
    valueLines("C4:minor", { use: "scale" })[0]!,
    /C4 D4 Eb4 F4 G4 Ab4 Bb4/,
  );
  assert.match(valueLines("x", { use: "struct" })[0]!, /此处开始一个事件/);
  assert.match(valueLines("0", { use: "mask" })[0]!, /静音/);
  assert.match(
    valueLines("2-4", { use: "during" })[0]!,
    /第3小节开头播放到第4小节结尾/,
  );
  assert.match(
    valueLines("300:10", { use: "lpf" })[0]!,
    /cutoff 300，resonance 10/,
  );
  assert.match(
    valueLines("800", { use: "lpf" })[0]!,
    /^cutoff 800 Hz：低通滤波器/,
  );
  assert.match(
    valueLines("RolandTR909", { use: "bank" })[0]!,
    /^音色库"RolandTR909"是鼓机音色包中的音色库。添加samples/,
  );
  assert.match(
    valueLines("RolandTR909", { use: "bank", optIns: machines })[0]!,
    /^鼓机RolandTR909（鼓机音色包）/,
  );
  // The short and lower-case forms the registry accepts.
  assert.match(
    valueLines("tr909", { use: "bank" })[0]!,
    /^音色库"RolandTR909"是鼓机音色包中的音色库。添加samples/,
  );
  assert.match(
    valueLines("tr909", { use: "bank", optIns: machines })[0]!,
    /^鼓机RolandTR909（鼓机音色包）/,
  );
  assert.match(
    valueLines("2", { use: "fast", arg: 0 })[0]!,
    /fast\(\)的参数factor/,
  );
});

test("mini-notation tokens are explained in the new grammar", () => {
  const at = (body: string, token: string, use = "s") =>
    tokenLines(body, body.indexOf(token), { use })[0];
  assert.match(at("bd!3 sd", "!3")!, /总共重复3次/);
  assert.match(at("bd ! sd", "!")!, /再重复一次/);
  assert.match(at("bd _ sd", "_")!, /再延长一步/);
  assert.match(at("hh?0.2", "?")!, /以0\.2的概率/);
  assert.match(at("[bd | cp] sd", "|")!, /随机选择/);
  assert.match(at("bd(3,8,2)", "(")!, /3次击打.*分布在8步中，旋转2步/);
  assert.match(at("bd(<3 5>,8)", "8")!, /<3 5>次击打/);
  assert.match(at("{0 2 4}%4", "{", "n")!, /每周期4步/);
  assert.match(at("0 .. 3", "..", "n")!, /0 1 2 3/);
  assert.match(at("bd . sd sd", ".")!, /分隔分组/);
  assert.match(at("c4@3 e4", "@3", "note")!, /3个单位/);
  assert.match(at("<c4@3 e4>", "@3", "note")!, /3个周期/);
  assert.match(at("hh*<2 4>", "*")!, /按模式加速：在它所占的一步内播放<2 4>次/);
  assert.match(at("bd/2", "/2")!, /播放一遍需要2步/);
  assert.match(at("bd ~ sd -", "~")!, /休止/);
  assert.match(at("bd ~ sd -", "-")!, /休止/);
  assert.match(at("<a b>", "<")!, /每个周期取一步/);
  assert.match(at("[a, b]", ",")!, /同时播放/);
});

test("the step grid comes from the pattern engine", () => {
  const grid = patternGrid("bd [hh hh] sd hh", { use: "s" });
  assert.equal(grid.period, 1);
  assert.deepEqual(
    grid.rows[0]!.lanes[0]!.map((c) => [c.label, c.from, c.to]),
    [
      ["bd", 0, 0.25],
      ["hh", 0.25, 0.375],
      ["hh", 0.375, 0.5],
      ["sd", 0.5, 0.75],
      ["hh", 0.75, 1],
    ],
  );
  const euclid = patternGrid("x(3,8)", { use: "struct" });
  assert.deepEqual(
    euclid.rows[0]!.lanes[0]!.map((c) => c.from * 8),
    [0, 3, 6],
  );
  const alternation = patternGrid("<0 2> 4", {
    use: "n",
    chain: { scale: "C:major" },
  });
  assert.equal(alternation.period, 2);
  assert.deepEqual(
    alternation.rows.map((r) => r.lanes[0]!.map((c) => c.label)),
    [
      ["C3", "G3"],
      ["E3", "G3"],
    ],
  );
  assert.match(alternation.note!, /C:major/);
  // Steps longer than a cycle make one timeline row.
  const slow = patternGrid("<a b>/2");
  assert.equal(slow.rows.length, 1);
  assert.equal(slow.rows[0]!.span, 4);
  assert.throws(() => patternGrid("bd [sd"), /Mini-notation error/);
});

test("completions cover functions, methods, controls, sounds and harmony", () => {
  const c = completions();
  const labels = (list: { label: string }[]) =>
    new Set(list.map((x) => x.label));
  const methods = labels(c.methods),
    globals = labels(c.globals);
  for (const name of [
    "fast",
    "lpf",
    "cutoff",
    "during",
    "p",
    "voicing",
    "gain",
  ])
    assert.ok(methods.has(name), name);
  for (const name of [
    "seq",
    "stack",
    "s",
    "note",
    "sine",
    "setcpm",
    "song",
    "samples",
  ])
    assert.ok(globals.has(name), name);
  assert.ok(!globals.has("p"), ".p() is only a method");
  assert.match(
    c.methods.find((m) => m.label === "lpf")!.detail!,
    /\(= cutoff\)/,
  );
  const sounds = new Map(c.sounds.map((s) => [s.label, s.detail]));
  assert.match(sounds.get("bd")!, /uzu-drumkit · 内置/);
  assert.match(sounds.get("gm_flute")!, /按需下载/);
  // Dirt-Samples names and drum-machine banks only in documents that load the packs.
  const none = new Set<never>();
  assert.ok(!labels(soundOptions(c, none)).has("jvbass"));
  assert.equal(bankOptions(c, none).length, 0);
  const dirtDoc = documentOptIns(
    `samples('github:tidalcycles/dirt-samples')\n$: s("jvbass")`,
  );
  const dirtSounds = new Map(
    soundOptions(c, dirtDoc).map((s) => [s.label, s.detail]),
  );
  assert.match(
    dirtSounds.get("jvbass")!,
    /Dirt-Samples · 运行时获取，合集无统一许可证/,
  );
  // Walzer's own sounds keep winning after the opt-in, as in the compiler.
  assert.match(dirtSounds.get("bd")!, /uzu-drumkit · 内置/);
  assert.equal(bankOptions(c, dirtDoc).length, 0);
  // A commented-out call loads nothing.
  assert.equal(
    documentOptIns(
      `// samples('github:tidalcycles/dirt-samples')\n$: s("jvbass")`,
    ).size,
    0,
  );
  const machineDoc = documentOptIns(
    `samples('github:geikha/tidal-drum-machines')\n$: s("bd")`,
  );
  assert.ok(labels(bankOptions(c, machineDoc)).has("RolandTR909"));
  assert.ok(labels(c.scales).has("minor"));
  assert.ok(labels(c.chords).has("m7"));
  assert.ok(labels(c.dictionaries).has("lefthand"));
});

test("the catalogue gives zoned instruments the licence of the files they play", () => {
  const sounds = new Map(completions().sounds.map((s) => [s.label, s]));
  for (const name of ["warmPad", "brassChord", "brassLead"]) {
    assert.match(
      sounds.get(name)!.detail!,
      /^FluidR3 GM soundfont · 内置/,
      name,
    );
    assert.match(String(sounds.get(name)!.info), /许可证：MIT/, name);
    assert.doesNotMatch(String(sounds.get(name)!.info), /CC0/, name);
  }
  for (const name of ["piano", "grand", "vibraphone"]) {
    assert.match(sounds.get(name)!.detail!, /^VCSL · 内置/, name);
    assert.match(String(sounds.get(name)!.info), /许可证：CC0-1\.0。/, name);
  }
});
