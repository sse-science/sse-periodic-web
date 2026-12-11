"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { GitCompare } from "lucide-react";
import {
  CATEGORY_MAP,
  buildElectronSequence,
  computeMagnetism,
  computeSubshells,
  formatShorthandConfig,
  formatTemp,
} from "@/lib/quantum";
import type { ElementRecord } from "@/lib/types";

export function CompareClient({ elements }: { elements: ElementRecord[] }) {
  const sp = useSearchParams();
  const initialA = Number(sp.get("a")) || 24; // Chromium
  const initialB = Number(sp.get("b")) || 29; // Copper

  const [zA, setZA] = useState(
    initialA >= 1 && initialA <= 118 ? initialA : 24
  );
  const [zB, setZB] = useState(
    initialB >= 1 && initialB <= 118 ? initialB : 29
  );
  const [zC, setZC] = useState<number>(0);

  const byZ = useMemo(() => new Map(elements.map((e) => [e.z, e])), [elements]);
  const selected = [zA, zB, ...(zC ? [zC] : [])]
    .map((z) => byZ.get(z))
    .filter((e): e is ElementRecord => Boolean(e));

  const enriched = selected.map((el) => {
    const subs = computeSubshells(el);
    const seq = buildElectronSequence(subs);
    const lastE = seq[seq.length - 1];
    const mag = computeMagnetism(subs);
    return {
      el,
      color: CATEGORY_MAP[el.category].color,
      catLabel: CATEGORY_MAP[el.category].label,
      shortCfg: formatShorthandConfig(el, subs),
      lastE,
      mag,
    };
  });

  const rows: Array<{
    label: string;
    render: (item: (typeof enriched)[number]) => string;
  }> = [
    { label: "Atomic Number (Z)", render: (x) => String(x.el.z) },
    { label: "Atomic Mass", render: (x) => `${x.el.mass} u` },
    { label: "Category", render: (x) => x.catLabel },
    {
      label: "Period / Group / Block",
      render: (x) =>
        `P${x.el.period} · ${x.el.group ? `G${x.el.group}` : "f-series"} · ${x.el.block}-block`,
    },
    { label: "Shorthand Config", render: (x) => x.shortCfg },
    {
      label: "Last e⁻ Quantum (n,l,m,s)",
      render: (x) =>
        `n=${x.lastE.n}, l=${x.lastE.l}, mₗ=${x.lastE.ml > 0 ? `+${x.lastE.ml}` : x.lastE.ml}, mₛ=${x.lastE.ms > 0 ? "+½" : "-½"}`,
    },
    {
      label: "Magnetism & μ",
      render: (x) =>
        `${x.mag.nature} (${x.mag.unpaired} unpaired · ${x.mag.mu} BM)`,
    },
    { label: "Standard State (298 K)", render: (x) => x.el.phase },
    { label: "Electronegativity", render: (x) => (x.el.en !== null ? String(x.el.en) : "N/A") },
    { label: "1st Ionization Energy", render: (x) => (x.el.ie !== null ? `${x.el.ie} kJ/mol` : "Unknown") },
    { label: "Atomic Radius", render: (x) => (x.el.radius !== null ? `${x.el.radius} pm` : "Unknown") },
    { label: "Melting Point", render: (x) => formatTemp(x.el.meltK) },
    { label: "Boiling Point", render: (x) => formatTemp(x.el.boilK) },
    { label: "Density", render: (x) => x.el.density },
    { label: "Oxidation States", render: (x) => x.el.ox },
    { label: "Discovered", render: (x) => `${x.el.discoveredBy} (${x.el.year})` },
    { label: "Where Discovered", render: (x) => x.el.whereDiscovered },
    { label: "Found In", render: (x) => x.el.foundIn },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <section className="rounded-3xl border border-slate-800 bg-[#0e1422] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="flex items-center gap-2 text-xl font-black text-white">
              <GitCompare className="h-5 w-5 text-sky-400" />
              Side-by-Side Element Comparator
            </h1>
            <p className="mt-1 text-xs text-slate-400">
              Compare electronic configurations, quantum numbers, periodic
              trends, and discovery data across 2 or 3 elements.
            </p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-[11px] font-bold text-slate-400">
              Element 1
            </label>
            <select
              value={zA}
              onChange={(e) => setZA(Number(e.target.value))}
              className="w-full rounded-xl border border-slate-800 bg-[#080c14] px-3 py-2.5 text-xs font-semibold text-white"
            >
              {elements.map((e) => (
                <option key={e.z} value={e.z}>
                  {e.z}. {e.name} ({e.symbol})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-bold text-slate-400">
              Element 2
            </label>
            <select
              value={zB}
              onChange={(e) => setZB(Number(e.target.value))}
              className="w-full rounded-xl border border-slate-800 bg-[#080c14] px-3 py-2.5 text-xs font-semibold text-white"
            >
              {elements.map((e) => (
                <option key={e.z} value={e.z}>
                  {e.z}. {e.name} ({e.symbol})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-bold text-slate-400">
              Element 3 (optional)
            </label>
            <select
              value={zC}
              onChange={(e) => setZC(Number(e.target.value))}
              className="w-full rounded-xl border border-slate-800 bg-[#080c14] px-3 py-2.5 text-xs font-semibold text-white"
            >
              <option value={0}>— None —</option>
              {elements.map((e) => (
                <option key={e.z} value={e.z}>
                  {e.z}. {e.name} ({e.symbol})
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      <section className="overflow-x-auto rounded-3xl border border-slate-800 bg-[#0e1422] p-4 sm:p-5">
        <table className="w-full min-w-[600px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-slate-800">
              <th className="w-48 py-3 pr-4 text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                Property
              </th>
              {enriched.map((item) => (
                <th key={item.el.z} className="px-3 py-3">
                  <Link
                    href={`/elements/${item.el.symbol}`}
                    className="inline-flex items-center gap-2.5 rounded-xl border border-slate-800 bg-[#080c14] px-3 py-2 transition hover:border-slate-600"
                  >
                    <span
                      className="flex h-9 w-9 items-center justify-center rounded-lg border text-sm font-black"
                      style={{
                        borderColor: item.color,
                        color: item.color,
                      }}
                    >
                      {item.el.symbol}
                    </span>
                    <div>
                      <div className="font-extrabold text-white">
                        {item.el.name}
                      </div>
                      <div className="font-mono text-[10px] text-slate-400">
                        Z = {item.el.z}
                      </div>
                    </div>
                  </Link>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/70">
            {rows.map((row) => (
              <tr key={row.label} className="hover:bg-slate-900/40">
                <td className="py-3 pr-4 font-semibold text-slate-400">
                  {row.label}
                </td>
                {enriched.map((item) => (
                  <td
                    key={item.el.z}
                    className="px-3 py-3 font-medium text-slate-100"
                  >
                    {row.render(item)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
