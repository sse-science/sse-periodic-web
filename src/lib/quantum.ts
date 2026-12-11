import type {
  ElementCategory,
  ElementRecord,
  ElectronQuantumState,
  SubshellFill,
} from "./types";

export const AUFBAU_ORDER: Array<{
  label: string;
  n: number;
  lChar: "s" | "p" | "d" | "f";
  l: number;
  cap: number;
}> = [
  { label: "1s", n: 1, lChar: "s", l: 0, cap: 2 },
  { label: "2s", n: 2, lChar: "s", l: 0, cap: 2 },
  { label: "2p", n: 2, lChar: "p", l: 1, cap: 6 },
  { label: "3s", n: 3, lChar: "s", l: 0, cap: 2 },
  { label: "3p", n: 3, lChar: "p", l: 1, cap: 6 },
  { label: "4s", n: 4, lChar: "s", l: 0, cap: 2 },
  { label: "3d", n: 3, lChar: "d", l: 2, cap: 10 },
  { label: "4p", n: 4, lChar: "p", l: 1, cap: 6 },
  { label: "5s", n: 5, lChar: "s", l: 0, cap: 2 },
  { label: "4d", n: 4, lChar: "d", l: 2, cap: 10 },
  { label: "5p", n: 5, lChar: "p", l: 1, cap: 6 },
  { label: "6s", n: 6, lChar: "s", l: 0, cap: 2 },
  { label: "4f", n: 4, lChar: "f", l: 3, cap: 14 },
  { label: "5d", n: 5, lChar: "d", l: 2, cap: 10 },
  { label: "6p", n: 6, lChar: "p", l: 1, cap: 6 },
  { label: "7s", n: 7, lChar: "s", l: 0, cap: 2 },
  { label: "5f", n: 5, lChar: "f", l: 3, cap: 14 },
  { label: "6d", n: 6, lChar: "d", l: 2, cap: 10 },
  { label: "7p", n: 7, lChar: "p", l: 1, cap: 6 },
];

export const SHELL_NAMES = ["K", "L", "M", "N", "O", "P", "Q"] as const;

export const L_SHAPES: Record<
  number,
  { letter: string; name: string; orbitals: number }
> = {
  0: { letter: "s", name: "Spherical", orbitals: 1 },
  1: { letter: "p", name: "Dumbbell", orbitals: 3 },
  2: { letter: "d", name: "Double Dumbbell", orbitals: 5 },
  3: { letter: "f", name: "Complex (7-lobed)", orbitals: 7 },
};

export const CATEGORIES: Array<{
  id: ElementCategory;
  label: string;
  color: string;
}> = [
  { id: "alkali-metal", label: "Alkali Metals", color: "#ecbe59" },
  { id: "alkaline-earth-metal", label: "Alkaline Earth", color: "#dee955" },
  { id: "lanthanoid", label: "Lanthanoids", color: "#ec77a3" },
  { id: "actinoid", label: "Actinoids", color: "#c686cc" },
  { id: "transition-metal", label: "Transition Metals", color: "#fd8572" },
  { id: "post-transition-metal", label: "Post-Transition", color: "#4cddf3" },
  { id: "metalloid", label: "Metalloids", color: "#3aefb6" },
  { id: "other-nonmetal", label: "Nonmetals", color: "#52ee61" },
  { id: "noble-gas", label: "Noble Gases", color: "#759fff" },
  { id: "unknown", label: "Unknown / Superheavy", color: "#cccccc" },
];

export const CATEGORY_MAP: Record<
  ElementCategory,
  { id: ElementCategory; label: string; color: string }
> = CATEGORIES.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<ElementCategory, { id: ElementCategory; label: string; color: string }>
);

const NOBLE_CORES = [
  { z: 86, symbol: "Rn" },
  { z: 54, symbol: "Xe" },
  { z: 36, symbol: "Kr" },
  { z: 18, symbol: "Ar" },
  { z: 10, symbol: "Ne" },
  { z: 2, symbol: "He" },
] as const;

const SUPERSCRIPTS: Record<string, string> = {
  "0": "⁰",
  "1": "¹",
  "2": "²",
  "3": "³",
  "4": "⁴",
  "5": "⁵",
  "6": "⁶",
  "7": "⁷",
  "8": "⁸",
  "9": "⁹",
};

export function toSup(num: number): string {
  return String(num)
    .split("")
    .map((ch) => SUPERSCRIPTS[ch] || ch)
    .join("");
}

export function computeSubshells(
  el: Pick<ElementRecord, "z" | "exception">
): SubshellFill[] {
  let rem = el.z;
  const counts: Record<string, number> = {};
  for (const sub of AUFBAU_ORDER) {
    if (rem <= 0) break;
    const take = Math.min(rem, sub.cap);
    counts[sub.label] = take;
    rem -= take;
  }
  if (el.exception) {
    for (const [k, v] of Object.entries(el.exception)) {
      if (v === 0) delete counts[k];
      else counts[k] = v;
    }
  }
  const ordered: SubshellFill[] = [];
  for (const sub of AUFBAU_ORDER) {
    const count = counts[sub.label] || 0;
    if (count > 0) {
      ordered.push({ ...sub, count });
    }
  }
  return ordered;
}

export function buildElectronSequence(
  subshells: SubshellFill[]
): ElectronQuantumState[] {
  const seq: ElectronQuantumState[] = [];
  let index = 0;
  for (const sub of subshells) {
    const numOrbitals = 2 * sub.l + 1;
    const upCount = Math.min(sub.count, numOrbitals);
    for (let i = 0; i < upCount; i++) {
      index += 1;
      seq.push({
        electronIndex: index,
        subshell: sub.label,
        n: sub.n,
        l: sub.l,
        lChar: sub.lChar,
        orbitalIndex: i,
        ml: -sub.l + i,
        ms: 0.5,
      });
    }
    const downCount = Math.max(0, sub.count - numOrbitals);
    for (let i = 0; i < downCount; i++) {
      index += 1;
      seq.push({
        electronIndex: index,
        subshell: sub.label,
        n: sub.n,
        l: sub.l,
        lChar: sub.lChar,
        orbitalIndex: i,
        ml: -sub.l + i,
        ms: -0.5,
      });
    }
  }
  return seq;
}

export function computeShells(subshells: SubshellFill[]): number[] {
  const byN: Record<number, number> = {};
  let maxN = 1;
  for (const s of subshells) {
    byN[s.n] = (byN[s.n] || 0) + s.count;
    if (s.n > maxN) maxN = s.n;
  }
  const out: number[] = [];
  for (let n = 1; n <= maxN; n++) {
    out.push(byN[n] || 0);
  }
  return out;
}

export function formatFullConfig(subshells: SubshellFill[]): string {
  return subshells.map((s) => `${s.label}${toSup(s.count)}`).join(" ");
}

export function formatShorthandConfig(
  el: Pick<ElementRecord, "z" | "exception">,
  subshells?: SubshellFill[]
): string {
  const subs = subshells ?? computeSubshells(el);
  const core = NOBLE_CORES.find((c) => c.z < el.z);
  if (!core) return formatFullConfig(subs);

  const coreSubs = computeSubshells({ z: core.z, exception: null });
  const coreMap = new Map(coreSubs.map((s) => [s.label, s.count]));
  const outer = subs.filter((s) => coreMap.get(s.label) !== s.count);
  outer.sort((a, b) => a.n - b.n || a.l - b.l);
  return `[${core.symbol}] ${outer.map((s) => `${s.label}${toSup(s.count)}`).join(" ")}`;
}

export function computeMagnetism(subshells: SubshellFill[]): {
  unpaired: number;
  nature: "Paramagnetic" | "Diamagnetic";
  mu: string;
} {
  let unpaired = 0;
  for (const s of subshells) {
    const orbs = 2 * s.l + 1;
    unpaired += s.count <= orbs ? s.count : 2 * orbs - s.count;
  }
  const mu = Math.sqrt(unpaired * (unpaired + 2));
  return {
    unpaired,
    nature: unpaired > 0 ? "Paramagnetic" : "Diamagnetic",
    mu: mu.toFixed(2),
  };
}

export function computeValenceCount(
  el: Pick<ElementRecord, "block">,
  shells: number[],
  subshells: SubshellFill[]
): number {
  if (el.block === "s" || el.block === "p") {
    return shells[shells.length - 1] || 0;
  }
  const maxN = shells.length;
  let count = 0;
  for (const s of subshells) {
    if (s.n === maxN) count += s.count;
    else if (s.n === maxN - 1 && s.l === 2 && s.count < 10) count += s.count;
    else if (s.n === maxN - 2 && s.l === 3 && s.count < 14) count += s.count;
  }
  return count;
}

export function parseApproxNeutrons(
  el: Pick<ElementRecord, "z" | "mass">
): number | null {
  const cleaned = String(el.mass).replace(/[()]/g, "");
  const num = parseFloat(cleaned);
  if (Number.isNaN(num)) return null;
  return Math.max(0, Math.round(num) - el.z);
}

export function formatTemp(kelvin: number | null): string {
  if (kelvin === null || kelvin === undefined) return "Unknown";
  const c = (kelvin - 273.15).toFixed(1);
  return `${kelvin} K (${c} °C)`;
}

export function getPhaseAtTemperature(
  el: Pick<ElementRecord, "meltK" | "boilK" | "phase">,
  kelvin: number
): "Solid" | "Liquid" | "Gas" | "Unknown" {
  if (el.meltK !== null && el.boilK !== null) {
    if (kelvin < el.meltK) return "Solid";
    if (kelvin < el.boilK) return "Liquid";
    return "Gas";
  }
  if (el.meltK !== null) {
    return kelvin < el.meltK ? "Solid" : "Liquid";
  }
  return el.phase;
}
