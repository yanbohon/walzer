// The two sample packs that play only when a program loads them explicitly: Dirt-Samples
// (`samples('github:tidalcycles/dirt-samples')`) and the drum machines pack
// (`samples('github:geikha/tidal-drum-machines')`). Neither publishes a licence for the
// whole collection, so Walzer ships only their file lists (src/score/packs/), fetches
// their audio at runtime when a song opts in, never bundles it, does not write it to its
// sample cache and requests it with `no-store`.
// Small and free of the sound tables, so the page can use it without the registry.

import { jsSampleSpecs } from "../pattern/sample-specs.ts";

/** Packs that resolve only when the program loads them with `samples('github:…')`. */
export type GatedPack = "dirt" | "machines";
export const GATED_PACKS: readonly GatedPack[] = ["dirt", "machines"];

/** Licence of each opt-in pack's audio, as sources and help report it. */
export const DIRT_LICENSE =
  "mixed/unverified: no collection-wide licence, some folders carry their own terms (fetched at runtime)";
export const MACHINES_LICENSE = "none published (fetched at runtime)";

const KIND = { sound: "音色", bank: "音色库" } as const;

export const OPT_IN: Record<
  GatedPack,
  {
    /** The collection's name, as it reads in a sentence. */
    title: string;
    /** "… sound" or "… bank" of this collection, after "是". */
    member: (kind: "sound" | "bank") => string;
    /** The `samples()` argument that loads it. */
    spec: string;
    /** Short licence note for warnings. */
    short: string;
    /** The comment the editor writes after the line it adds. */
    note: string;
  }
> = {
  dirt: {
    title: "Dirt-Samples",
    member: (kind) => `Dirt-Samples中的${KIND[kind]}`,
    spec: "github:tidalcycles/dirt-samples",
    short: "合集无统一许可证，勿随作品发布",
    note: "合集无统一许可证（部分文件夹有各自的条款）：运行时获取，勿随作品发布",
  },
  machines: {
    title: "鼓机音色包",
    member: (kind) => `鼓机音色包中的${KIND[kind]}`,
    spec: "github:geikha/tidal-drum-machines",
    short: "未公布许可证，勿随作品发布",
    note: "未公布许可证：运行时获取，勿随作品发布",
  },
};

/** The `samples()` call that loads an opt-in pack. */
export function optInCall(pack: GatedPack, callee = "samples"): string {
  return `${callee}('${OPT_IN[pack].spec}')`;
}

/**
 * The line the editor adds for a pasted program, with its licence comment. `callee` is how
 * the module names `samples` (an alias, or `w.samples` for a namespace import).
 */
export function optInLine(pack: GatedPack, callee = "samples"): string {
  return `${optInCall(pack, callee)}; // ${OPT_IN[pack].note}`;
}

/**
 * The warning for a sound or bank that only an opt-in pack holds. `what` is the quoted
 * name (`"arpy"`) or a description (`音色库"RolandTR909"`); `kind` says whether the pack
 * holds it as a sound or as a bank.
 */
export function gatedMessage(
  what: string,
  pack: GatedPack,
  kind: "sound" | "bank" = "sound",
): string {
  const { member, short } = OPT_IN[pack];
  return `${what}是${member(kind)}。添加${optInCall(pack)}后会在运行时获取它（${short}）。`;
}

/** Files of the opt-in packs' repositories (`ritchse/…` is the drum machines pack's earlier home). */
const OPT_IN_URL =
  /^https?:\/\/raw\.githubusercontent\.com\/(?:tidalcycles\/dirt-samples|(?:geikha|ritchse)\/tidal-drum-machines)\//i;

/**
 * True for audio whose licence is not verified: the opt-in packs and whatever `samples()`
 * loads. Recognised by the licence string (including `none (fetched at runtime)`, which
 * earlier builds wrote into compile results), by the asset id (`dirt/`, `tdm/`, `ext/`,
 * `smp…/`) and by the opt-in packs' repository URLs.
 */
export function isUnverifiedSource(
  source: { license?: string; url?: string },
  id?: string,
): boolean {
  return (
    /^(?:mixed\/unverified|none|unknown)/.test(source.license ?? "") ||
    (id !== undefined && /^(?:dirt|tdm|ext|smp\d*)\//.test(id)) ||
    (source.url !== undefined && OPT_IN_URL.test(source.url))
  );
}

/** The repositories that hold each opt-in pack (`ritchse/…` is the earlier home). */
export const OPT_IN_REPOS: Readonly<Record<string, GatedPack>> = {
  "tidalcycles/dirt-samples": "dirt",
  "geikha/tidal-drum-machines": "machines",
  "ritchse/tidal-drum-machines": "machines",
};

/**
 * The opt-in packs a program's source loads: `samples('github:…')` calls outside comments
 * and strings. A compile result's `needsOptIn` is more exact where there is one.
 */
export function optInsOf(source: string): Set<GatedPack> {
  const out = new Set<GatedPack>();
  for (const spec of jsSampleSpecs(source)) {
    if (!spec.startsWith("github:")) continue;
    const [user = "", repo = ""] = spec.slice(7).split("/");
    const pack = OPT_IN_REPOS[`${user}/${repo}`.toLowerCase()];
    if (pack) out.add(pack);
  }
  return out;
}
