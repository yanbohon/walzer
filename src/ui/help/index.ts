// The editor's help, loaded on first use (the editor imports it lazily, so the pattern
// library and the sound catalog stay out of the first page load):
//
// - names: one line for every function, method and control;
// - strings: what the mini-notation token under the pointer means, read by where the
//   string is used (`s`, `note`, `n` with `.scale()`, `chord`, `struct`, `during`, …), and
//   a step grid of what each cycle plays, queried from the real pattern engine;
// - completions: functions, methods, controls with aliases, sounds with their source,
//   banks, scales, chord symbols and voicing dictionaries.

import type { Completion } from "@codemirror/autocomplete";
import {
  CONTROLS,
  canonicalControl,
  controlNames,
} from "../../pattern/controls.ts";
import { mini } from "../../pattern/mini.ts";
import {
  chordNotes,
  getScale,
  parseChordSymbol,
  scaleDegree,
  scaleNames,
  voiceChordSymbol,
  voicingDictionaries,
  type VoicingMode,
} from "../../pattern/harmony.ts";
import { midiToFreq, midiToNoteName, parsePitch } from "../../pattern/notes.ts";
import { CHORD_SYMBOLS, VOICING_STYLE_HELP } from "../../pattern/voicings.ts";
import {
  SYNTH_PRESETS,
  SampleRegistry,
  bankNames,
  describeSound,
  findBank,
  gatedMessage,
  optInsOf,
  soundCatalog,
  type GatedPack,
  type SoundAvailability,
} from "../../score/samples.ts";
import { miniTokens, bracketAt, type MiniToken } from "../mini-tokens.ts";
import { FUNCTIONS, IGNORED, type FunctionHelp } from "./functions.ts";
import { CONTROL_HELP, type ControlHelp } from "./controls.ts";
import { CORE, EXPERIMENTAL } from "./core.ts";

export { FUNCTIONS, CONTROL_HELP };

let optInSource = "",
  lastOptIns = new Set<GatedPack>();
/**
 * The opt-in packs the document loads (Dirt-Samples, the drum machines pack): their names
 * are offered and explained as playable only then. Cached for the last document.
 */
export function documentOptIns(source: string): ReadonlySet<GatedPack> {
  if (source !== optInSource) {
    optInSource = source;
    lastOptIns = optInsOf(source);
  }
  return lastOptIns;
}

/* ---------- Names ---------- */

const functionsByName = new Map<string, FunctionHelp>();
for (const f of FUNCTIONS)
  for (const name of [f.name, ...f.aliases])
    if (!functionsByName.has(name)) functionsByName.set(name, f);
const controlsByName = new Map<string, ControlHelp>(
  CONTROL_HELP.map((c) => [c.name, c]),
);
const ignored = new Set(IGNORED);

/** The help of a control name or alias: its row and the canonical name. */
export function controlHelp(name: string) {
  const canonical = canonicalControl(name) ?? name;
  const help = controlsByName.get(canonical);
  return help && { help, canonical };
}

export function functionHelp(name: string): FunctionHelp | undefined {
  return functionsByName.get(name);
}

/** A function is core when any of its names is in CORE. */
const coreFunction = (f: FunctionHelp) =>
  [f.name, ...f.aliases].some((n) => CORE.has(n));

/** A control is core when its canonical name or any alias is in CORE. */
const coreControl = (canonical: string) =>
  [canonical, ...(CONTROLS.get(canonical)?.aliases ?? [])].some((n) =>
    CORE.has(n),
  );

/** Whether a function or control name is outside the core (tagged experimental). */
export function isExperimental(name: string): boolean {
  const f = functionsByName.get(name);
  if (f) return !coreFunction(f);
  const c = controlHelp(name);
  return c ? !coreControl(c.canonical) : false;
}

const tagged = (info: string, core: boolean) =>
  core ? info : `${info}${EXPERIMENTAL}`;

const aliasLine = (name: string, main: string, aliases: readonly string[]) => {
  const others = [main, ...aliases].filter((a) => a !== name);
  if (!others.length) return [];
  return [
    name === main
      ? `也可写作${others.join("、")}。`
      : `同${main}${others.length > 1 ? `（也可写作${others.filter((a) => a !== main).join("、")}）` : ""}。`,
  ];
};

/** Wraps a control's example value as an argument: `"bd sd"` stays, `Hz` becomes (Hz). */
const controlArgs = (value: string) => (value ? `(${value})` : "()");

/**
 * Hover lines for a name: `signature  explanation` first, then aliases. `member` is true
 * after a dot (`.fast`).
 */
export function nameHelp(
  name: string,
  options: { member?: boolean } = {},
): string[] | undefined {
  const f = functionsByName.get(name);
  // After a dot, a name that is only a function's alias but also a control is the control:
  // `.density(0.2)` sets the crackle rate, `density(2, pattern)` is `fast`.
  const control = options.member && name !== f?.name && controlHelp(name);
  if (f && !control) {
    const lead =
      f.form === "value"
        ? name
        : f.form === "global" || (!options.member && f.form !== "method")
          ? `${name}${f.args}`
          : `.${name}${f.args}`;
    return [
      `${lead}  ${f.info}`,
      ...aliasLine(name, f.name, f.aliases),
      ...(coreFunction(f) ? [] : [EXPERIMENTAL]),
    ];
  }
  const c = controlHelp(name);
  if (c) {
    const spec = CONTROLS.get(c.canonical);
    const lead = `${options.member ? "." : ""}${name}${controlArgs(c.help.value)}`;
    return [
      `${lead}  ${c.help.info}`,
      ...aliasLine(name, c.canonical, spec?.aliases ?? []),
      ...(coreControl(c.canonical) ? [] : [EXPERIMENTAL]),
    ];
  }
  if (ignored.has(name))
    return [
      `${options.member ? "." : ""}${name}  可视化、MIDI或其他Walzer不产生的输出：为了让粘贴来的代码能运行而接受，但会被忽略。`,
    ];
}

/* ---------- Notes and sounds ---------- */

const hz = (midi: number) => `${midiToFreq(midi).toFixed(2)} Hz`;
const noteName = (midi: number) =>
  Number.isInteger(midi) ? midiToNoteName(midi) : `MIDI ${midi}`;

/** Chord quality names, read with 和弦 after them ("小七" → 小七和弦). */
const QUALITY: Record<string, string> = {
  "": "大三",
  M: "大三",
  maj: "大三",
  major: "大三",
  m: "小三",
  min: "小三",
  minor: "小三",
  "-": "小三",
  "7": "属七",
  "^7": "大七",
  M7: "大七",
  maj7: "大七",
  m7: "小七",
  "-7": "小七",
  o: "减三",
  dim: "减三",
  o7: "减七",
  h7: "半减七",
  m7b5: "半减七",
  aug: "增三",
  "+": "增三",
  sus: "挂四",
  sus4: "挂四",
  sus2: "挂二",
  "6": "六",
  m6: "小六",
  "9": "属九",
  m9: "小九",
  "^9": "大九",
  add9: "加九",
  "11": "十一",
  "13": "十三",
};

const AVAILABILITY: Record<SoundAvailability, string> = {
  synth: "播放时实时合成，没有采样文件。",
  bundled: "随Walzer打包：可离线播放，也可以随应用和游戏一起发布。",
  "on-demand": "在音轨用到时下载，可自由复用。",
  runtime:
    "因为歌曲用samples()加载了它所在的音色包，所以在运行时从GitHub获取。该音色包没有经过核实的许可证，因此Walzer从不打包它、不会把它写入采样缓存，并以no-store方式请求：请勿随作品发布它。",
};

/**
 * The engine's wave behind a synth sound (`saw` → sawtooth), and whether the name is a
 * preset that plays that wave with settings of its own; undefined for samples.
 */
export function soundWave(name: string) {
  const resolved = new SampleRegistry().resolve(name);
  return resolved.kind === "synth"
    ? { wave: resolved.wave as string, preset: name in SYNTH_PRESETS }
    : undefined;
}

function soundLines(
  atom: string,
  chain: ChainInfo,
  optIns: ReadonlySet<GatedPack>,
): string[] {
  const [name = "", index, gain] = atom.split(":");
  const n =
    index !== undefined && index !== ""
      ? Number(index)
      : typeof chain.n === "number"
        ? chain.n
        : undefined;
  const bank = typeof chain.bank === "string" ? chain.bank : undefined;
  const sound = describeSound(
    name,
    {
      ...(n !== undefined && Number.isFinite(n) ? { n } : {}),
      ...(bank ? { bank } : {}),
    },
    optIns,
  );
  if (sound?.optIn)
    return [
      gatedMessage(
        bank ? `音色库"${bank}"（${bank}_${name}）` : `"${name}"`,
        sound.optIn,
        bank ? "bank" : "sound",
      ),
      `在此之前，它${bank ? "会被略去" : "以正弦波播放"}。许可证：${sound.license}。`,
    ];
  if (!sound)
    return [
      `"${name}"不是Walzer认识的音色${bank ? `（在音色库${bank}中）` : ""}；除非samples()加载了它，否则以正弦波播放。`,
    ];
  const lines = [`音色"${name}"：${sound.what}。`];
  if (index !== undefined)
    lines.push(
      `:${index}选取采样组中编号为${index}的采样，从0开始计数，超出范围时循环。`,
    );
  if (gain !== undefined) lines.push(`:${gain}将增益设为${gain}。`);
  lines.push(AVAILABILITY[sound.availability]);
  const origin = [
    sound.license && `许可证：${sound.license}`,
    sound.url &&
      (sound.url.startsWith("audio/")
        ? `文件：${sound.url}${sound.seconds ? `（${sound.seconds.toFixed(2)} s）` : ""}`
        : `来源：${sound.url
            .replace(/^https?:\/\//, "")
            .split("/")
            .slice(0, 3)
            .join("/")}`),
  ].filter(Boolean);
  if (origin.length) lines.push(origin.join(" · "));
  return lines;
}

function noteLines(atom: string): string[] {
  const [value = "", extra] = atom.split(":");
  const number = Number(value);
  const lines: string[] = [];
  if (value !== "" && Number.isFinite(number))
    lines.push(`MIDI音符${value}：${noteName(number)}，${hz(number)}。`);
  else {
    const pitch = parsePitch(value);
    if (!pitch)
      return [
        `"${value}"不是音符：请写一个字母、可选的#或b，再加八度数（c4、eb3），或者写一个MIDI数字。`,
      ];
    lines.push(
      `音符${value}：MIDI ${pitch.midi}，${hz(pitch.midi)}${pitch.hasOctave ? "" : "（未写八度时为第3八度）"}。`,
    );
  }
  if (extra !== undefined) lines.push(`:${extra}同时把n设为${extra}。`);
  return lines;
}

function chordLines(atom: string, chain: ChainInfo): string[] {
  const chord = parseChordSymbol(atom);
  if (!chord)
    return [
      `"${atom}"不是和弦符号：应写根音加和弦性质，如C、Am7、F#^7、Bb-7b5或D/F#。`,
    ];
  let notes: number[];
  try {
    notes = chordNotes(atom);
  } catch {
    return [
      `"${chord.quality}"不是Walzer认识的和弦性质（可以试试m、7、^7、m7、o、h7、sus、9）。`,
    ];
  }
  const quality = QUALITY[chord.quality] ?? chord.quality;
  const lines = [
    `和弦${atom}：${chord.root}${quality}和弦${chord.bass ? `，低音为${chord.bass.name}` : ""}，原位为${notes.map(noteName).join(" ")}。`,
  ];
  const dictionary =
    typeof chain.dictionary === "string" ? chain.dictionary : "ireal";
  const anchorText = typeof chain.anchor === "string" ? chain.anchor : "c5";
  const anchor =
    typeof chain.anchor === "number"
      ? chain.anchor
      : (parsePitch(anchorText, 3)?.midi ?? 72);
  const mode = (
    typeof chain.mode === "string" ? chain.mode.split(":")[0] : "below"
  ) as VoicingMode;
  const voiced = voiceChordSymbol(atom, { dictionary, anchor, mode });
  if (voiced?.length)
    lines.push(
      `使用.voicing()（${dictionary}，${mode} ${typeof chain.anchor === "number" ? noteName(anchor) : anchorText}）：${voiced.map(noteName).join(" ")}。`,
    );
  else if (chain.voicing)
    lines.push(
      `"${dictionary}"不是和弦排列词典；请使用${voicingDictionaries.join("、")}。`,
    );
  return lines;
}

function scaleLines(atom: string): string[] {
  const scale = getScale(atom);
  if (!scale)
    return [
      `"${atom}"不是音阶：请写根音和音阶名，如C:major、D4:dorian或A:minor:pentatonic。`,
    ];
  const notes = scale.intervals.map((_, i) =>
    midiToNoteName(scaleDegree(scale, i).midi),
  );
  return [
    `音阶${atom}：${notes.join(" ")}。n()的数字沿音阶从0（根音）开始数步；${scale.intervals.length}是高八度的根音。`,
  ];
}

function degreeLines(atom: string, chain: ChainInfo): string[] {
  const value = Number(atom.split(":")[0]);
  if (chain.chord)
    return [
      `和弦音${atom}：从0开始计数，0是此刻发声的已排列和弦的最低音；超过最高音后，数字继续在高八度上计数。`,
    ];
  if (typeof chain.scale === "string") {
    const scale = getScale(chain.scale);
    if (scale && Number.isFinite(value)) {
      const midi = scaleDegree(scale, value).midi;
      return [
        `${chain.scale}的音阶级数${atom}：${noteName(midi)}（MIDI ${midi}）。0是根音；${scale.intervals.length}是高八度。`,
      ];
    }
  }
  return [
    Number.isFinite(value)
      ? `n ${atom}：播放该音色的第几个采样（bd:${atom}），从0开始计数。加上.scale("C:major")可把它变成音阶级数，加上.chord()则变成和弦音。`
      : `n只接受数字；"${atom}"不是数字。`,
  ];
}

const TRUE = /^(1|true|t|x|yes)$/i,
  FALSE = /^(0|false|f|no)$/i;

/** Uses whose strings are true/false steps. */
const BOOLEAN_USES = new Set([
  "struct",
  "mask",
  "when",
  "keepif",
  "reset",
  "restart",
  "invert",
  "inv",
]);

function booleanLines(atom: string, use: string): string[] {
  const on = TRUE.test(atom) || (!FALSE.test(atom) && atom !== "");
  if (use === "mask")
    return [on ? `${atom}：此步中模式发声。` : `${atom}：此步中模式静音。`];
  if (use === "struct")
    return [
      on
        ? `${atom}：此处开始一个事件，播放模式此刻的值。`
        : `${atom}：此处不开始任何事件。`,
    ];
  return [on ? `${atom}：此步为真。` : `${atom}：此步为假。`];
}

function duringLines(atom: string): string[] {
  const m = /^(\d+(?:\.\d+)?|\.\d+)-(\d+(?:\.\d+)?|\.\d+)$/.exec(atom);
  if (!m)
    return [`during()的时间窗以小节为单位，写作“起点-终点”，如"0-8 16-24"。`];
  const from = Number(m[1]),
    to = Number(m[2]);
  return [
    `第${from}–${to}小节：音轨从循环的第${from + 1}小节开头播放到第${to}小节结尾（代码中从0计数，不含终点）。在时间线中拖动片段即可修改。`,
  ];
}

/* ---------- Strings: tokens and values ---------- */

/** Literal arguments of the calls on the string's chain: `scale`, `bank`, `anchor`, … */
export type ChainInfo = Record<string, unknown>;

export interface StringUse {
  /** The function, method or control the string is an argument of; "" when unknown. */
  use: string;
  /** Which argument it is (0 for the first). */
  arg?: number;
  /** Literal arguments of the other calls on the same chain, by canonical name. */
  chain?: ChainInfo;
  /** Inside an arrange() section. */
  section?: boolean;
  /** Opt-in packs the document loads (`documentOptIns`). */
  optIns?: ReadonlySet<GatedPack>;
}

/** Canonical form of the use: control aliases resolve (`lpf` → `cutoff`, `sound` → `s`). */
function kindOf(use: string): string {
  if (use === "dict") return "dictionary";
  if (use === "chord" || use === "rootNotes") return "chord";
  if (use === "scale") return "scale";
  const canonical = canonicalControl(use);
  return canonical ?? use;
}

/** What one value (atom) of a pattern string means where it is used. */
export function valueLines(atom: string, context: StringUse): string[] {
  const chain = context.chain ?? {};
  const kind = kindOf(context.use);
  switch (kind) {
    case "s":
      return soundLines(atom, chain, context.optIns ?? new Set());
    case "note":
      return noteLines(atom);
    case "anchor":
      return noteLines(atom).map((l) =>
        l.replace(/^/, "锚点：和弦排列会靠近这个音。"),
      );
    case "n":
      return degreeLines(atom, chain);
    case "chord":
      return chordLines(atom, chain);
    case "scale":
      return scaleLines(atom);
    case "freq": {
      const f = Number(atom);
      if (!(f > 0)) return [`freq接受以赫兹为单位的频率。`];
      const midi = 69 + 12 * Math.log2(f / 440);
      return [
        `${atom} Hz：约为${midiToNoteName(midi)}（MIDI ${midi.toFixed(2)}）。`,
      ];
    }
    case "bank": {
      const bank = findBank(atom);
      if (bank && !context.optIns?.has("machines"))
        return [
          gatedMessage(`音色库"${bank.name}"`, "machines", "bank"),
          "在此之前，它的音色会被略去。",
        ];
      return bank
        ? [
            `鼓机${bank.name}（鼓机音色包）：${bank.sounds.length}个音色（${bank.sounds.slice(0, 8).join("、")}${bank.sounds.length > 8 ? "……" : ""}）。`,
            AVAILABILITY.runtime,
          ]
        : [
            `"${atom}"不是Walzer认识的鼓机音色库；音色库用于指明某个采样映射中的音色，例如用samples()加载的采样映射。`,
          ];
    }
    case "dictionary":
      return voicingDictionaries.includes(atom)
        ? [
            `和弦排列词典${atom}：${VOICING_STYLE_HELP[atom]}。.voicing()会用任意和弦的音构建这些形态。`,
          ]
        : [
            `"${atom}"不是和弦排列词典；请使用${voicingDictionaries.join("、")}。`,
          ];
    case "mode": {
      const [mode = "", anchor] = atom.split(":");
      const modes: Record<string, string> = {
        below: "最高音位于锚点或其下方（默认）",
        above: "最低音位于锚点或其上方",
        duck: "与below相同，但不含锚点音本身",
        root: "和弦根音（或斜线和弦的低音）位于锚点或其下方，其余音在其上方",
      };
      return modes[mode]
        ? [
            `和弦排列模式${mode}：${modes[mode]}。${anchor ? `:${anchor}设置锚点。` : ""}`,
          ]
        : [`和弦排列模式有below、above、duck和root。`];
    }
    case "arp":
      return [
        `和弦音${atom}：从0开始计数，0是每个和弦的最低音，超出范围时循环。`,
      ];
    case "vowel":
      return [`元音${atom}：共振峰滤波器让声音发出"${atom}"的音。`];
    case "during":
      return duringLines(atom);
  }
  if (BOOLEAN_USES.has(kind)) return booleanLines(atom, kind);
  const control = controlHelp(kind);
  if (control) {
    const spec = CONTROLS.get(control.canonical);
    const parts = atom.split(":");
    if (parts.length > 1 && spec?.split.length)
      return [
        `${atom}：设置${parts
          .slice(0, spec.split.length)
          .map((p, i) => `${spec.split[i]} ${p}`)
          .join("，")}。`,
      ];
    return [
      `${control.canonical} ${atom}${/^[-\d.]+$/.test(atom) && /^(Hz|seconds|semitones|dB|cycles|octaves)$/.test(control.help.value) ? ` ${control.help.value === "seconds" ? "s" : control.help.value}` : ""}：${control.help.info}`,
    ];
  }
  const f = functionsByName.get(kind);
  if (f) {
    const names = f.args
      .replace(/^\(|\)$/g, "")
      .split(",")
      .map((a) => a.trim());
    const arg = names[context.arg ?? 0];
    const label =
      arg && /^[a-z][\w ]*$/i.test(arg)
        ? `${kind}()的参数${arg}`
        : `${kind}()的一个参数`;
    return [`${atom}：${label}，随该模式变化。`];
  }
  const number = Number(atom);
  if (atom !== "" && Number.isFinite(number)) return [`数字${atom}。`];
  return [`值"${atom}"。`];
}

/** The euclid arguments around `offset`, when it is inside `(…)`. */
function euclidAround(body: string, offset: number) {
  let depth = 0;
  for (let i = offset; i >= 0; i--) {
    if (body[i] === ")" && i !== offset) depth++;
    else if (body[i] === "(") {
      if (depth === 0) {
        const text = bracketAt(body, i);
        return text && { from: i, text };
      }
      depth--;
    }
  }
}

/** Whether `at` lies inside `<…>` (weights there count cycles). */
function insideAlternation(tokens: MiniToken[], at: number) {
  const stack: string[] = [];
  for (const t of tokens) {
    if (t.from >= at) break;
    if (t.type === "open") stack.push(t.text);
    else if (t.type === "close") stack.pop();
  }
  return stack.at(-1) === "<";
}

function euclidLine(text: string) {
  const args = text
    .slice(1, -1)
    .split(/,(?![^<[{]*[>\]}])/)
    .map((a) => a.trim());
  const [pulses, steps, rotation] = args;
  return `${text}  欧几里得节奏：${pulses}次击打尽可能均匀地分布在${steps}步中${rotation ? `，旋转${rotation}步` : ""}。每个参数都可以是模式（"<3 5>"）。`;
}

/** Explains the token at `offset` of a mini-notation string. */
export function tokenLines(
  body: string,
  offset: number,
  context: StringUse,
): string[] {
  const tokens = miniTokens(body);
  const token = tokens.find((t) => offset >= t.from && offset < t.to);
  if (!token) return [];
  const euclid = euclidAround(body, token.from);
  if (token.type === "euclid" || (euclid && token.type === "atom"))
    return euclid ? [euclidLine(euclid.text)] : [];
  const factor = (t: MiniToken) =>
    t.text.slice(1) || bracketAt(body, t.to) || "?";
  switch (token.type) {
    case "open":
    case "close": {
      const pair = {
        "[": "[ … ]",
        "]": "[ … ]",
        "<": "< … >",
        ">": "< … >",
        "{": "{ … }",
        "}": "{ … }",
      }[token.text]!;
      if (pair === "[ … ]")
        return [`${pair}  分组：其中的各步共同占据外层序列中的一步。`];
      if (pair === "< … >")
        return [
          `${pair}  轮换：每个周期取一步，轮流播放："<a b>"在一个周期播放a，在下一个周期播放b。`,
        ];
      // `%n` follows the closing brace.
      let close = token.to;
      if (token.text === "{") {
        const group = bracketAt(body, token.from);
        close = group ? token.from + group.length : body.length;
      }
      const after = body.slice(close);
      const steps = after.startsWith("%")
        ? (/^%(-?[\d.]+)/.exec(after)?.[1] ?? bracketAt(after, 1))
        : undefined;
      return [
        `${pair}  复节拍：各层（用","分隔）都按${steps ? `每周期${steps}步` : "第一层"}的速率前进，因此长度不同的层会与之错开。`,
      ];
    }
    case "layer":
      return [",  叠层：两侧的部分同时播放。"];
    case "choice":
      return [
        "|  随机选择：每个周期播放其中一个备选项（使用固定种子，因此歌曲每次都一样）。",
      ];
    case "group":
      return ['.  分隔分组："a b . c d e"即"[a b] [c d e]"。'];
    case "range":
      return ['..  范围："0 .. 3"把0 1 2 3作为各自独立的步来播放。'];
    case "elongate":
      return ["_  把前一步再延长一步。"];
    case "rest":
      return [`${token.text}  休止：静音一步。`];
    case "replicate": {
      const n = token.text.slice(1);
      return [
        n
          ? `!${n}  把该步总共重复${n}次，每次重复各占一步。`
          : "!  把前一步再重复一次，单独占一步。",
      ];
    }
    case "weight": {
      const n = token.text.slice(1) || "2";
      return [
        `@${n}  权重：此步持续${n}个单位，而不是1个${insideAlternation(tokens, token.from) ? `（在< >中即${n}个周期）` : ""}。`,
      ];
    }
    case "degrade": {
      const p = token.text.slice(1);
      return [
        p
          ? `?${p}  以${p}的概率随机略去该事件（使用固定种子）。`
          : "?  随机略去该事件，概率为一半（使用固定种子）。",
      ];
    }
    case "fast": {
      const n = factor(token);
      return [
        n.startsWith("<") || n.startsWith("[")
          ? `*${n}  按模式加速：在它所占的一步内播放${n}次，倍数随该模式变化。`
          : `*${n}  加速：在它所占的一步内播放${n}次。`,
      ];
    }
    case "slow": {
      const n = factor(token);
      return [
        n.startsWith("<") || n.startsWith("[")
          ? `/${n}  按模式减速：播放一遍需要${n}步，随该模式变化。`
          : `/${n}  减速：播放一遍需要${n}步（在< >中为${n}个周期）。`,
      ];
    }
    case "steps":
      return [`%${factor(token)}  前面的复节拍{ }每周期的步数。`];
    case "atom": {
      if (token.text.endsWith(":"))
        return [
          `${token.text}  冒号把这个值与其后的模式连接起来：${token.text}<1 2>先播放${token.text}1，再播放${token.text}2。`,
        ];
      return valueLines(token.text, context);
    }
  }
  return [];
}

/* ---------- Step grid ---------- */

export interface GridCell {
  /** What the cell shows: the value, or the note it stands for. */
  label: string;
  /** The value as written, when the label differs. */
  value: string;
  off: boolean;
  from: number;
  to: number;
  continued: boolean;
}
export interface GridRow {
  /** First cycle shown in the row, and how many cycles it spans. */
  start: number;
  span: number;
  lanes: GridCell[][];
}
export interface Grid {
  rows: GridRow[];
  period?: number;
  /** A note under the grid ("Degrees shown as notes in C:minor."). */
  note?: string;
}

const round = (value: number) => Math.round(value * 1e6) / 1e6 + 0;

/** How a value is shown in the grid where the string is used. */
function display(value: unknown, context: StringUse): string {
  const text = String(value);
  const kind = kindOf(context.use);
  const chain = context.chain ?? {};
  try {
    if ((kind === "note" || kind === "anchor") && /^-?\d+(\.\d+)?$/.test(text))
      return noteName(Number(text));
    if (kind === "n" && !chain.chord && typeof chain.scale === "string") {
      const scale = getScale(chain.scale);
      const degree = Number(text.split(":")[0]);
      if (scale && Number.isFinite(degree))
        return noteName(scaleDegree(scale, degree).midi);
    }
  } catch {
    // Shown as written.
  }
  return text;
}

/**
 * What a pattern string plays, from the pattern engine: one row per cycle (at most 8), or,
 * when steps last longer than a cycle or the pattern repeats after more than 8 cycles, one
 * timeline row over the whole repeat. Throws the parser's error for invalid strings.
 */
export function patternGrid(
  text: string,
  context: StringUse = { use: "" },
): Grid {
  const pattern = mini(text);
  const kind = kindOf(context.use);
  const query = (from: number, to: number) =>
    pattern
      .queryArc(from, to)
      .filter((hap) => hap.whole)
      .map((hap) => ({
        start: hap.whole!.begin.valueOf(),
        end: hap.whole!.end.valueOf(),
        partStart: hap.part.begin.valueOf(),
        partEnd: hap.part.end.valueOf(),
        value: hap.value as unknown,
      }));
  const sample = 64,
    signatures: string[] = [];
  let long = false;
  for (let cycle = 0; cycle < sample; cycle++) {
    const haps = query(cycle, cycle + 1);
    long ||= haps.some((h) => h.end - h.start > 1 + 1e-9);
    signatures.push(
      haps
        .map(
          (h) =>
            `${round(h.start - cycle)}:${round(h.end - h.start)}:${String(h.value)}`,
        )
        .sort()
        .join("|"),
    );
  }
  let period: number | undefined;
  for (let p = 1; p <= sample / 2 && period === undefined; p++)
    if (signatures.every((s, k) => k < p || s === signatures[k - p]))
      period = p;
  const timeline = long || (period ?? 9) > 8;
  const span = timeline ? Math.min(period ?? 16, 32) : 1;
  const count = timeline ? 1 : Math.min(period ?? 4, 8);
  const rows: GridRow[] = [];
  for (let r = 0; r < count; r++) {
    const start = r * span,
      lanes: GridCell[][] = [];
    const seen = new Set<string>();
    for (const hap of query(start, start + span)) {
      // A long event split at cycle boundaries is drawn once.
      const key = `${hap.start}:${hap.end}:${String(hap.value)}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const from = (Math.max(hap.start, start) - start) / span,
        to = (Math.min(hap.end, start + span) - start) / span;
      if (to - from < 1e-9) continue;
      const value = String(hap.value);
      const label = display(hap.value, context);
      const cell: GridCell = {
        label,
        value,
        off: BOOLEAN_USES.has(kind) && (FALSE.test(value) || value === ""),
        from,
        to,
        continued: hap.start < start - 1e-9,
      };
      const lane = lanes.find((l) => l.at(-1)!.to <= from + 1e-9);
      if (lane) lane.push(cell);
      else if (lanes.length < 6) lanes.push([cell]);
    }
    rows.push({ start, span, lanes });
  }
  const chain = context.chain ?? {};
  const note =
    kind === "n" && !chain.chord && typeof chain.scale === "string"
      ? `音阶级数按${chain.scale}显示为音符。`
      : kind === "note" && /\d/.test(text) && /(^|[\s<[{,])-?\d/.test(text)
        ? "MIDI数字显示为音名。"
        : undefined;
  return { rows, period, ...(note ? { note } : {}) };
}

/** Whether a string's use plays a step grid (bar windows and names do not). */
export function hasGrid(context: StringUse): boolean {
  const kind = kindOf(context.use);
  return !["during", "scale", "bank", "dictionary", "samples"].includes(kind);
}

/* ---------- Completions ---------- */

const signature = (f: FunctionHelp, member: boolean) =>
  f.form === "value" ? "" : member ? f.args : f.args;
const applyText = (label: string, args: string) =>
  args === "" ? label : args === "()" ? `${label}()` : `${label}(`;

export interface Completions {
  globals: Completion[];
  methods: Completion[];
  /** Sound names that play without an opt-in. */
  sounds: Completion[];
  /** Dirt-Samples names: offered only once the document loads that pack. */
  dirtSounds: Completion[];
  /** The drum machines pack's banks: offered only once the document loads that pack. */
  banks: Completion[];
  scales: Completion[];
  chords: Completion[];
  dictionaries: Completion[];
  modes: Completion[];
  vowels: Completion[];
}

let built: Completions | undefined;

/** The sound names to offer in a document that loads the opt-in packs `optIns`. */
export function soundOptions(
  lists: Completions,
  optIns: ReadonlySet<GatedPack>,
): Completion[] {
  return optIns.has("dirt")
    ? [...lists.sounds, ...lists.dirtSounds]
    : lists.sounds;
}

/** The banks to offer: the drum machines pack's only in documents that load it. */
export function bankOptions(
  lists: Completions,
  optIns: ReadonlySet<GatedPack>,
): Completion[] {
  return optIns.has("machines") ? lists.banks : [];
}

/** Everything the editor completes, built once from the help tables and the library. */
export function completions(): Completions {
  if (built) return built;
  const globals: Completion[] = [],
    methods: Completion[] = [];
  const seen = new Set<string>();
  for (const f of FUNCTIONS)
    for (const label of [f.name, ...f.aliases]) {
      const key = `${label}:${f.form}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const alias = label === f.name ? "" : ` (= ${f.name})`;
      const item = (member: boolean): Completion => ({
        label,
        type: f.form === "value" ? "variable" : member ? "method" : "function",
        detail: `${signature(f, member)}${alias}`,
        info: tagged(f.info, coreFunction(f)),
        apply: applyText(label, f.args),
        boost: label === f.name ? 1 : 0,
      });
      if (f.form !== "method") globals.push(item(false));
      // An alias that is also a control completes as the control after a dot.
      const control = label !== f.name && controlHelp(label);
      if ((f.form === "both" || f.form === "method") && !control)
        methods.push(item(true));
    }
  for (const name of controlNames) {
    const c = controlHelp(name);
    if (!c || seen.has(`${name}:control`)) continue;
    seen.add(`${name}:control`);
    const alias = name === c.canonical ? "" : ` (= ${c.canonical})`;
    const item = (type: string): Completion => ({
      label: name,
      type,
      detail: `${controlArgs(c.help.value)}${alias}`,
      info: tagged(c.help.info, coreControl(c.canonical)),
      apply: `${name}(`,
      boost: name === c.canonical ? 1 : 0,
    });
    if (!functionsByName.has(name)) globals.push(item("function"));
    methods.push(item("property"));
  }
  for (const c of CONTROL_HELP)
    if (!CONTROLS.has(c.name) && !seen.has(`${c.name}:control`)) {
      globals.push({
        label: c.name,
        type: "function",
        detail: controlArgs(c.value),
        info: tagged(c.info, coreControl(c.name)),
        apply: `${c.name}(`,
      });
      methods.push({
        label: c.name,
        type: "property",
        detail: controlArgs(c.value),
        info: tagged(c.info, coreControl(c.name)),
        apply: `${c.name}(`,
      });
    }
  const from: Record<SoundAvailability, string> = {
    synth: "合成器",
    bundled: "内置",
    "on-demand": "按需下载",
    runtime: "运行时获取，合集无统一许可证",
  };
  const catalog = soundCatalog();
  const soundOption = (s: (typeof catalog)[number]): Completion => ({
    label: s.name,
    type: "constant",
    detail: `${s.from} · ${from[s.availability]}`,
    info: `${AVAILABILITY[s.availability]}${s.license ? `许可证：${s.license}。` : ""}`,
    boost: s.availability === "bundled" || s.availability === "synth" ? 1 : 0,
  });
  const sounds = catalog.filter((s) => !s.gated).map(soundOption);
  // Offered only in documents that load Dirt-Samples (see `soundOptions`).
  const dirtSounds = catalog.filter((s) => s.gated === "dirt").map(soundOption);
  // Offered only in documents that load the drum machines pack.
  const banks = bankNames().map((b): Completion => ({
    label: b.name,
    type: "constant",
    detail: `${b.sounds.length}个音色 · 鼓机音色包，未公布许可证`,
    info: `${b.sounds.join(" ")}。${AVAILABILITY.runtime}`,
  }));
  const scales = scaleNames.map((label): Completion => ({
    label,
    type: "enum",
    detail: "音阶",
  }));
  const chords = CHORD_SYMBOLS.map((label): Completion => ({
    label,
    type: "enum",
    detail: QUALITY[label] ? `${QUALITY[label]}和弦` : "和弦",
  }));
  const dictionaries = voicingDictionaries.map((label): Completion => ({
    label,
    type: "enum",
    detail: "和弦排列风格",
    info: VOICING_STYLE_HELP[label],
  }));
  const modes = ["below", "above", "duck", "root"].map((label): Completion => ({
    label,
    type: "enum",
    detail: "和弦排列模式",
  }));
  const vowels = "a e i o u ae aa oe ue y uh un en an on"
    .split(" ")
    .map((label): Completion => ({ label, type: "enum", detail: "元音" }));
  built = {
    globals,
    methods,
    sounds,
    dirtSounds,
    banks,
    scales,
    chords,
    dictionaries,
    modes,
    vowels,
  };
  return built;
}
