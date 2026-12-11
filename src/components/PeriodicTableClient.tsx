"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Bookmark,
  Check,
  Flame,
  RotateCcw,
  Search,
  Sparkles,
  Thermometer,
  X,
} from "lucide-react";
import {
  CATEGORIES,
  CATEGORY_MAP,
  computeShells,
  computeSubshells,
  formatShorthandConfig,
  getPhaseAtTemperature,
} from "@/lib/quantum";
import { useScienceAuth } from "@/components/AuthProvider";
import type { ElementCategory, ElementRecord } from "@/lib/types";

type HeatmapMode = "neon" | "en" | "ie" | "radius" | "melt";

function heatColor(ratio: number): string {
  // Smooth cyan -> emerald -> amber -> rose heatmap
  const clamped = Math.max(0, Math.min(1, ratio));
  const hue = Math.round(200 - clamped * 195);
  return `hsl(${hue}, 90%, 62%)`;
}

export function PeriodicTableClient({
  elements,
}: {
  elements: ElementRecord[];
}) {
  const { auth } = useScienceAuth();

  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<ElementCategory | null>(null);
  const [block, setBlock] = useState<"all" | "s" | "p" | "d" | "f">("all");
  const [phaseFilter, setPhaseFilter] = useState<
    "all" | "Solid" | "Liquid" | "Gas" | "Unknown"
  >("all");
  const [exceptionsOnly, setExceptionsOnly] = useState(false);
  const [learnedOnly, setLearnedOnly] = useState(false);
  const [heatmap, setHeatmap] = useState<HeatmapMode>("neon");
  const [simTemp, setSimTemp] = useState<number>(298);
  const [tempActive, setTempActive] = useState(false);
  const [hovered, setHovered] = useState<ElementRecord | null>(null);

  const learnedSet = useMemo(
    () => new Set(auth?.progress?.learnedZs ?? []),
    [auth?.progress?.learnedZs]
  );
  const bookmarkedSet = useMemo(
    () => new Set(auth?.progress?.bookmarkedZs ?? []),
    [auth?.progress?.bookmarkedZs]
  );

  const heatBounds = useMemo(() => {
    const pick = (fn: (e: ElementRecord) => number | null) => {
      const vals = elements
        .map(fn)
        .filter((v): v is number => v !== null && Number.isFinite(v));
      return {
        min: Math.min(...vals),
        max: Math.max(...vals),
      };
    };
    return {
      en: pick((e) => e.en),
      ie: pick((e) => e.ie),
      radius: pick((e) => e.radius),
      melt: pick((e) => e.meltK),
    };
  }, [elements]);

  const matchingSet = useMemo(() => {
    const q = query.trim().toLowerCase();
    const matched = new Set<number>();

    for (const el of elements) {
      if (category && el.category !== category) continue;
      if (block !== "all" && el.block !== block) continue;
      const effectivePhase = tempActive
        ? getPhaseAtTemperature(el, simTemp)
        : el.phase;
      if (phaseFilter !== "all" && effectivePhase !== phaseFilter) continue;
      if (exceptionsOnly && !el.exception) continue;
      if (learnedOnly && !learnedSet.has(el.z)) continue;

      if (q) {
        const hay =
          `${el.z} ${el.symbol} ${el.name} ${el.category} ${el.block}-block ${el.whereDiscovered} ${el.foundIn} ${el.discoveredBy} ${el.uses}`.toLowerCase();
        if (!hay.includes(q)) continue;
      }
      matched.add(el.z);
    }
    return matched;
  }, [
    elements,
    category,
    block,
    phaseFilter,
    exceptionsOnly,
    learnedOnly,
    learnedSet,
    query,
    tempActive,
    simTemp,
  ]);

  const hasFilters = Boolean(
    query.trim() ||
      category ||
      block !== "all" ||
      phaseFilter !== "all" ||
      exceptionsOnly ||
      learnedOnly ||
      heatmap !== "neon" ||
      tempActive
  );

  function resetAll() {
    setQuery("");
    setCategory(null);
    setBlock("all");
    setPhaseFilter("all");
    setExceptionsOnly(false);
    setLearnedOnly(false);
    setHeatmap("neon");
    setTempActive(false);
    setSimTemp(298);
  }

  function getHeatMetric(el: ElementRecord): {
    color: string | null;
    label: string | null;
  } {
    if (heatmap === "neon") return { color: null, label: null };
    const val =
      heatmap === "en"
        ? el.en
        : heatmap === "ie"
          ? el.ie
          : heatmap === "radius"
            ? el.radius
            : el.meltK;
    if (val === null) return { color: "#475569", label: "N/A" };
    const bounds = heatBounds[heatmap];
    const ratio =
      bounds.max > bounds.min ? (val - bounds.min) / (bounds.max - bounds.min) : 0.5;
    const label =
      heatmap === "en"
        ? String(val)
        : heatmap === "ie"
          ? `${val}`
          : heatmap === "radius"
            ? `${val}pm`
            : `${Math.round(val)}K`;
    return { color: heatColor(ratio), label };
  }

  const previewEl = hovered ?? elements[0];
  const previewSubs = useMemo(
    () => (previewEl ? computeSubshells(previewEl) : []),
    [previewEl]
  );
  const previewShells = useMemo(() => computeShells(previewSubs), [previewSubs]);
  const previewCfg = useMemo(
    () => (previewEl ? formatShorthandConfig(previewEl, previewSubs) : ""),
    [previewEl, previewSubs]
  );

  return (
    <div className="space-y-4">
      {/* Compact Hero + Quick Controls */}
      <section className="rounded-2xl border border-slate-800/90 bg-[#0d1320]/90 p-3.5 shadow-xl sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Search */}
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search symbol, name, Z, ore, place..."
              aria-label="Search elements"
              className="w-full rounded-xl border border-slate-800 bg-[#080c14] py-2 pl-9 pr-8 text-xs text-white placeholder:text-slate-500 focus:border-emerald-400/70 focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                className="absolute right-2 top-2 rounded p-0.5 text-slate-400 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Block Filter */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-0.5 rounded-xl border border-slate-800 bg-[#080c14] p-1">
              <span className="px-2 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Block
              </span>
              {(["all", "s", "p", "d", "f"] as const).map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => setBlock(b)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                    block === b
                      ? "bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/50"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  {b === "all" ? "All" : `${b}`}
                </button>
              ))}
            </div>

            {/* Phase Filter */}
            <div className="inline-flex items-center gap-0.5 rounded-xl border border-slate-800 bg-[#080c14] p-1">
              <span className="px-2 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                State
              </span>
              {(
                [
                  { id: "all", label: "All" },
                  { id: "Solid", label: "Solid" },
                  { id: "Liquid", label: "Liquid" },
                  { id: "Gas", label: "Gas" },
                  { id: "Unknown", label: "Synthetic" },
                ] as const
              ).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPhaseFilter(p.id)}
                  className={`rounded-lg px-2 py-1 text-[11px] font-bold transition ${
                    phaseFilter === p.id
                      ? "bg-sky-500/20 text-sky-300 ring-1 ring-sky-400/50"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>

            {/* Aufbau Exceptions */}
            <button
              type="button"
              onClick={() => setExceptionsOnly((v) => !v)}
              className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-[11px] font-bold transition ${
                exceptionsOnly
                  ? "border-amber-400/70 bg-amber-500/20 text-amber-200"
                  : "border-slate-800 bg-[#080c14] text-amber-300/90 hover:border-amber-400/40"
              }`}
            >
              <Sparkles className="h-3 w-3" />
              Aufbau Exceptions (20)
            </button>

            {auth?.loggedIn && (
              <button
                type="button"
                onClick={() => setLearnedOnly((v) => !v)}
                className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-[11px] font-bold transition ${
                  learnedOnly
                    ? "border-emerald-400/70 bg-emerald-500/20 text-emerald-200"
                    : "border-slate-800 bg-[#080c14] text-emerald-300/90 hover:border-emerald-400/40"
                }`}
              >
                <Check className="h-3 w-3" />
                Learned ({learnedSet.size})
              </button>
            )}

            {hasFilters && (
              <button
                type="button"
                onClick={resetAll}
                className="inline-flex items-center gap-1 rounded-xl border border-rose-500/40 bg-rose-500/15 px-3 py-1.5 text-[11px] font-bold text-rose-300 hover:bg-rose-500/25"
              >
                <RotateCcw className="h-3 w-3" />
                Reset
              </button>
            )}
          </div>
        </div>

        {/* Second Row: Heatmap Mode + Whole-Table Temperature Simulator */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/80 pt-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              <Flame className="h-3.5 w-3.5 text-orange-400" />
              Heatmap:
            </span>
            {(
              [
                { id: "neon", label: "Category Neon" },
                { id: "en", label: "Electronegativity" },
                { id: "ie", label: "Ionization Energy" },
                { id: "radius", label: "Atomic Radius" },
                { id: "melt", label: "Melting Point" },
              ] as const
            ).map((h) => (
              <button
                key={h.id}
                type="button"
                onClick={() => setHeatmap(h.id)}
                className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                  heatmap === h.id
                    ? "border-indigo-400/60 bg-indigo-500/20 text-indigo-200"
                    : "border-slate-800 bg-[#080c14] text-slate-400 hover:text-white"
                }`}
              >
                {h.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setTempActive((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-bold transition ${
                tempActive
                  ? "border-cyan-400/60 bg-cyan-500/20 text-cyan-200"
                  : "border-slate-800 bg-[#080c14] text-slate-300 hover:border-cyan-400/40"
              }`}
            >
              <Thermometer className="h-3.5 w-3.5 text-cyan-400" />
              {tempActive
                ? `Table Temp: ${simTemp} K (${Math.round(simTemp - 273.15)} °C)`
                : "Simulate Temperature"}
            </button>

            {tempActive && (
              <input
                type="range"
                min={0}
                max={6500}
                value={simTemp}
                onChange={(e) => setSimTemp(Number(e.target.value))}
                className="w-36 accent-cyan-400 sm:w-48"
                aria-label="Simulate periodic table temperature in Kelvin"
              />
            )}
          </div>
        </div>
      </section>

      {/* Mobile Category Pills */}
      <div className="flex flex-wrap gap-1.5 lg:hidden">
        {CATEGORIES.map((cat) => {
          const active = category === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(active ? null : cat.id)}
              style={{ color: cat.color }}
              className={`rounded-lg border px-2 py-1 text-[11px] font-bold transition ${
                active
                  ? "border-current bg-white/10"
                  : category
                    ? "border-transparent opacity-40"
                    : "border-slate-800 bg-[#0d1320]"
              }`}
            >
              {cat.label}
            </button>
          );
        })}
      </div>

      {/* Main 18-Column Periodic Table Grid */}
      <section className="overflow-x-auto rounded-2xl border border-slate-800/80 bg-[#0b0f18]/90 p-3 shadow-2xl sm:p-4">
        <div className="pt-grid">
          {/* Desktop Inline Category Legend (Row 1, Cols 3-17) */}
          <div
            className="hidden items-center px-2 lg:flex"
            style={{ gridRow: 1, gridColumn: "3 / 18" }}
          >
            <div className="flex w-full flex-wrap items-center justify-between gap-1.5">
              {CATEGORIES.map((cat) => {
                const active = category === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategory(active ? null : cat.id)}
                    style={{
                      color: cat.color,
                      textShadow: `0 0 10px ${cat.color}88`,
                    }}
                    className={`cursor-pointer rounded-md border px-2 py-1 text-[11px] font-extrabold transition ${
                      active
                        ? "border-current bg-white/10"
                        : category
                          ? "border-transparent opacity-35 hover:opacity-80"
                          : "border-transparent opacity-85 hover:bg-white/5 hover:opacity-100"
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Live Quick Inspector Mini-Card inside the d-block gap (Rows 2-3, Cols 4-12) */}
          {previewEl && (
            <div
              className="hidden items-center justify-between gap-3 rounded-xl border border-slate-800/90 bg-[#0d1320]/95 px-4 py-2 lg:flex"
              style={{
                gridRow: "2 / 4",
                gridColumn: "4 / 13",
                borderColor: `${CATEGORY_MAP[previewEl.category].color}44`,
              }}
            >
              <div className="flex min-w-0 items-center gap-3">
                <div
                  className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-xl border-2 bg-[#080c14]"
                  style={{
                    borderColor: CATEGORY_MAP[previewEl.category].color,
                    color: CATEGORY_MAP[previewEl.category].color,
                    boxShadow: `0 0 18px ${CATEGORY_MAP[previewEl.category].color}33`,
                  }}
                >
                  <span className="text-[9px] font-bold leading-none">
                    {previewEl.z}
                  </span>
                  <span className="text-xl font-black leading-tight">
                    {previewEl.symbol}
                  </span>
                  <span className="text-[8px] opacity-80">{previewEl.mass}</span>
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="truncate text-sm font-extrabold text-white">
                      {previewEl.name}
                    </span>
                    <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-bold text-slate-300">
                      {previewEl.block}-block
                    </span>
                    {previewEl.exception && (
                      <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[9px] font-bold text-amber-300">
                        ★ Exception
                      </span>
                    )}
                  </div>
                  <div className="mt-0.5 truncate font-mono text-[11px] font-bold text-emerald-300">
                    {previewCfg}{" "}
                    <span className="text-slate-400">
                      · Shells: {previewShells.join(", ")}
                    </span>
                  </div>
                  <div className="mt-0.5 truncate text-[11px] text-slate-400">
                    {previewEl.whereDiscovered} ({previewEl.year}) · Click any tile to open{" "}
                    <span className="font-mono text-sky-300">
                      /elements/{previewEl.symbol}
                    </span>
                  </div>
                </div>
              </div>
              <Link
                href={`/elements/${previewEl.symbol}`}
                className="shrink-0 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-[11px] font-bold text-white transition hover:border-emerald-400 hover:text-emerald-300"
              >
                Open →
              </Link>
            </div>
          )}

          {/* All 118 Element Tiles */}
          {elements.map((el) => {
            const matched = matchingSet.has(el.z);
            const heat = getHeatMetric(el);
            const livePhase = tempActive
              ? getPhaseAtTemperature(el, simTemp)
              : el.phase;
            const isLearned = learnedSet.has(el.z);
            const isBookmarked = bookmarkedSet.has(el.z);

            return (
              <Link
                key={el.z}
                href={`/elements/${el.symbol}`}
                onMouseEnter={() => setHovered(el)}
                onFocus={() => setHovered(el)}
                className={`pt-tile cat-${el.category} ${matched ? "" : "dimmed"}`}
                style={{
                  gridColumn: el.col,
                  gridRow: el.row,
                  ...(heat.color ? { color: heat.color } : {}),
                }}
                title={`${el.z} ${el.name} (${el.symbol}) — Open details at /elements/${el.symbol}`}
              >
                <div className="pt-tile-square">
                  <span className="absolute left-1 top-0.5 text-[9px] font-extrabold leading-none">
                    {el.z}
                  </span>

                  <span className="absolute right-1 top-0.5 flex items-center gap-0.5 text-[8px] font-bold leading-none opacity-80">
                    {isLearned && <Check className="h-2.5 w-2.5 text-emerald-400" />}
                    {isBookmarked && (
                      <Bookmark className="h-2.5 w-2.5 fill-amber-400 text-amber-400" />
                    )}
                    {tempActive ? (
                      <span className="rounded bg-black/50 px-0.5 text-[8px] text-white">
                        {livePhase[0]}
                      </span>
                    ) : (
                      <span>{el.block}</span>
                    )}
                  </span>

                  <div className="px-0.5 text-center leading-none">
                    <div className="text-[15px] font-black tracking-tight sm:text-[18px] xl:text-[21px]">
                      {el.symbol}
                    </div>
                    <div className="mt-0.5 max-w-[44px] truncate text-[8px] font-medium opacity-90 xl:max-w-[60px] xl:text-[9px]">
                      {el.name}
                    </div>
                  </div>

                  <span className="absolute bottom-0.5 left-0 right-0 truncate px-0.5 text-center text-[8px] opacity-80">
                    {heat.label ?? el.mass}
                  </span>

                  {el.exception && (
                    <span
                      className="absolute bottom-0.5 right-1 text-[8px] text-amber-300"
                      title="Aufbau Exception"
                    >
                      ★
                    </span>
                  )}
                </div>
              </Link>
            );
          })}

          {/* Lanthanoid & Actinoid Placeholders */}
          <button
            type="button"
            onClick={() =>
              setCategory(category === "lanthanoid" ? null : "lanthanoid")
            }
            className="pt-placeholder cat-lanthanoid cursor-pointer border-0 bg-transparent p-0"
            style={{ gridColumn: 3, gridRow: 6 }}
            title="Filter Lanthanoids (57–71)"
          >
            <div className="pt-placeholder-box">57–71</div>
          </button>

          <button
            type="button"
            onClick={() =>
              setCategory(category === "actinoid" ? null : "actinoid")
            }
            className="pt-placeholder cat-actinoid cursor-pointer border-0 bg-transparent p-0"
            style={{ gridColumn: 3, gridRow: 7 }}
            title="Filter Actinoids (89–103)"
          >
            <div className="pt-placeholder-box">89–103</div>
          </button>

          <div className="pt-gap" style={{ gridColumn: 3, gridRow: 8 }} />
        </div>
      </section>

      {/* Bottom Status Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-slate-400">
        <span>
          Showing <strong className="text-white">{matchingSet.size}</strong> of{" "}
          {elements.length} elements
        </span>
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/mnemonics"
            className="font-semibold text-emerald-300 hover:underline"
          >
            Learn with Hinglish &amp; English Mnemonics →
          </Link>
          <Link
            href="/quiz"
            className="font-semibold text-sky-300 hover:underline"
          >
            Generate Random Quiz →
          </Link>
        </div>
      </div>
    </div>
  );
}
