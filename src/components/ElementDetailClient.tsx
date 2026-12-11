"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Atom,
  Bookmark,
  BookOpen,
  Check,
  CheckCircle2,
  Compass,
  Copy,
  Edit3,
  GitCompare,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Thermometer,
} from "lucide-react";
import {
  CATEGORY_MAP,
  L_SHAPES,
  SHELL_NAMES,
  buildElectronSequence,
  computeMagnetism,
  computeShells,
  computeSubshells,
  computeValenceCount,
  formatFullConfig,
  formatShorthandConfig,
  formatTemp,
  getPhaseAtTemperature,
  parseApproxNeutrons,
} from "@/lib/quantum";
import { useScienceAuth } from "@/components/AuthProvider";
import type { ElementRecord, MnemonicRecord } from "@/lib/types";

export function ElementDetailClient({
  element,
  prevElement,
  nextElement,
  relatedElements,
  mnemonics,
}: {
  element: ElementRecord;
  prevElement: { z: number; symbol: string; name: string } | null;
  nextElement: { z: number; symbol: string; name: string } | null;
  relatedElements: Array<{ z: number; symbol: string; name: string }>;
  mnemonics: MnemonicRecord[];
}) {
  const router = useRouter();
  const { auth, toggleProgress } = useScienceAuth();

  const [bohrPaused, setBohrPaused] = useState(false);
  const [fillCount, setFillCount] = useState(element.z);
  const [selectedElectronIdx, setSelectedElectronIdx] = useState(element.z);
  const [playingFill, setPlayingFill] = useState(false);
  const [simTemp, setSimTemp] = useState(298);
  const [copied, setCopied] = useState(false);
  const [progressBusy, setProgressBusy] = useState<string | null>(null);
  const fillTimerRef = useRef<number | null>(null);

  const catInfo = CATEGORY_MAP[element.category];
  const color = catInfo.color;

  const subshells = useMemo(() => computeSubshells(element), [element]);
  const electronSeq = useMemo(
    () => buildElectronSequence(subshells),
    [subshells]
  );
  const shells = useMemo(() => computeShells(subshells), [subshells]);
  const fullConfig = useMemo(() => formatFullConfig(subshells), [subshells]);
  const shortConfig = useMemo(
    () => formatShorthandConfig(element, subshells),
    [element, subshells]
  );
  const magnetism = useMemo(() => computeMagnetism(subshells), [subshells]);
  const valence = useMemo(
    () => computeValenceCount(element, shells, subshells),
    [element, shells, subshells]
  );
  const neutrons = useMemo(() => parseApproxNeutrons(element), [element]);

  const isLearned = Boolean(auth?.progress?.learnedZs?.includes(element.z));
  const isBookmarked = Boolean(
    auth?.progress?.bookmarkedZs?.includes(element.z)
  );

  // Reset state if element changes
  useEffect(() => {
    setFillCount(element.z);
    setSelectedElectronIdx(element.z);
    setPlayingFill(false);
    setSimTemp(298);
    if (fillTimerRef.current) {
      window.clearInterval(fillTimerRef.current);
      fillTimerRef.current = null;
    }
  }, [element.z]);

  // Keyboard arrow navigation between elements
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (e.key === "ArrowLeft" && prevElement) {
        router.push(`/elements/${prevElement.symbol}`);
      } else if (e.key === "ArrowRight" && nextElement) {
        router.push(`/elements/${nextElement.symbol}`);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [prevElement, nextElement, router]);

  useEffect(() => {
    return () => {
      if (fillTimerRef.current) window.clearInterval(fillTimerRef.current);
    };
  }, []);

  function stopFillAnim() {
    if (fillTimerRef.current) {
      window.clearInterval(fillTimerRef.current);
      fillTimerRef.current = null;
    }
    setPlayingFill(false);
  }

  function togglePlayFill() {
    if (playingFill) {
      stopFillAnim();
      return;
    }
    setFillCount((cur) => {
      const start = cur >= element.z ? 1 : cur;
      setSelectedElectronIdx(start);
      return start;
    });
    setPlayingFill(true);
    const speedMs = element.z > 54 ? 90 : element.z > 20 ? 145 : 240;
    fillTimerRef.current = window.setInterval(() => {
      setFillCount((prev) => {
        if (prev >= element.z) {
          stopFillAnim();
          return element.z;
        }
        const next = prev + 1;
        setSelectedElectronIdx(next);
        return next;
      });
    }, speedMs);
  }

  async function handleToggle(kind: "learned" | "bookmarked") {
    if (!auth?.loggedIn) {
      router.push(`/sign-in?next=${encodeURIComponent(`/elements/${element.symbol}`)}`);
      return;
    }
    setProgressBusy(kind);
    try {
      await toggleProgress(kind, element.z);
    } finally {
      setProgressBusy(null);
    }
  }

  async function copyUrl() {
    if (typeof window === "undefined") return;
    await navigator.clipboard.writeText(window.location.href).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

  const activeElectrons = electronSeq.slice(0, fillCount);
  const lastElectron = activeElectrons[activeElectrons.length - 1] ?? electronSeq[0];
  const inspectedElectron =
    activeElectrons[
      Math.min(selectedElectronIdx, activeElectrons.length) - 1
    ] ?? lastElectron;

  const cellMap = useMemo(() => {
    const map = new Map<string, typeof activeElectrons>();
    for (const e of activeElectrons) {
      const key = `${e.subshell}:${e.orbitalIndex}`;
      const list = map.get(key) ?? [];
      list.push(e);
      map.set(key, list);
    }
    return map;
  }, [activeElectrons]);

  const liveSimPhase = getPhaseAtTemperature(element, simTemp);
  const groupTxt = element.group
    ? `Group ${element.group}`
    : element.row === 9
      ? "Lanthanide Series"
      : "Actinide Series";

  const usesList = element.uses
    .split(",")
    .map((u) => u.trim())
    .filter(Boolean);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Top Breadcrumb & Element Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900/80 px-3 py-2 text-xs font-bold text-slate-200 transition hover:border-emerald-400/60 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Periodic Table
          </Link>
          <span className="font-mono text-xs text-slate-500">
            /elements/{element.symbol} · /elements/{element.z}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {prevElement && (
            <Link
              href={`/elements/${prevElement.symbol}`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900/80 px-3 py-2 text-xs font-bold text-slate-300 hover:border-slate-600 hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>
                {prevElement.z} {prevElement.symbol}
              </span>
            </Link>
          )}
          {nextElement && (
            <Link
              href={`/elements/${nextElement.symbol}`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900/80 px-3 py-2 text-xs font-bold text-slate-300 hover:border-slate-600 hover:text-white"
            >
              <span>
                {nextElement.z} {nextElement.symbol}
              </span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>
      </div>

      {/* Hero Banner */}
      <section
        className="relative overflow-hidden rounded-3xl border p-5 shadow-2xl sm:p-7"
        style={{
          borderColor: `${color}55`,
          background: `linear-gradient(135deg, ${color}18 0%, #0e1422 55%, #090d14 100%)`,
        }}
      >
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div className="flex items-center gap-4 sm:gap-5">
            <div
              className="relative flex h-24 w-24 shrink-0 flex-col items-center justify-center rounded-2xl border-2 bg-[#0a0f18] sm:h-28 sm:w-28"
              style={{
                borderColor: color,
                color,
                boxShadow: `0 0 32px ${color}3d`,
                textShadow: `0 0 14px ${color}77`,
              }}
            >
              <span className="absolute left-2.5 top-2 text-xs font-black">
                {element.z}
              </span>
              <span className="absolute right-2.5 top-2 text-[10px] font-bold opacity-80">
                {element.block}
              </span>
              <span className="text-4xl font-black leading-none sm:text-5xl">
                {element.symbol}
              </span>
              <span className="absolute bottom-2 text-[11px] font-semibold opacity-85">
                {element.mass}
              </span>
            </div>

            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-black tracking-tight text-white sm:text-4xl">
                  {element.name}
                </h1>
                {element.exception && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/50 bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-bold text-amber-200">
                    <Sparkles className="h-3 w-3" />
                    Aufbau Exception
                  </span>
                )}
              </div>
              <p className="text-xs font-medium text-slate-300 sm:text-sm">
                {catInfo.label} · Period {element.period} · {groupTxt} ·{" "}
                {element.block}-block
              </p>
              <div className="flex flex-wrap gap-1.5 pt-1">
                <span
                  className="rounded-full border px-2.5 py-0.5 text-[11px] font-bold"
                  style={{
                    color,
                    borderColor: `${color}55`,
                    backgroundColor: `${color}16`,
                  }}
                >
                  {element.phase === "Unknown"
                    ? "Synthetic / Predicted"
                    : `${element.phase} at 298 K`}
                </span>
                <span className="rounded-full border border-slate-700 bg-slate-900/80 px-2.5 py-0.5 text-[11px] font-bold text-slate-200">
                  {magnetism.nature} (μ = {magnetism.mu} BM)
                </span>
                <span className="rounded-full border border-slate-700 bg-slate-900/80 px-2.5 py-0.5 text-[11px] font-bold text-slate-200">
                  Oxidation: {element.ox}
                </span>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={progressBusy === "learned"}
              onClick={() => void handleToggle("learned")}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
                isLearned
                  ? "border-emerald-400/60 bg-emerald-500/20 text-emerald-200"
                  : "border-slate-700 bg-slate-900/90 text-slate-200 hover:border-emerald-400/50"
              }`}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              {isLearned ? "Learned ✓" : "Mark Learned"}
            </button>

            <button
              type="button"
              disabled={progressBusy === "bookmarked"}
              onClick={() => void handleToggle("bookmarked")}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
                isBookmarked
                  ? "border-amber-400/60 bg-amber-500/20 text-amber-200"
                  : "border-slate-700 bg-slate-900/90 text-slate-200 hover:border-amber-400/50"
              }`}
            >
              <Bookmark
                className={`h-3.5 w-3.5 ${isBookmarked ? "fill-current" : ""}`}
              />
              {isBookmarked ? "Saved" : "Save"}
            </button>

            <Link
              href={`/compare?a=${element.z}&b=${element.z < 118 ? element.z + 1 : 1}`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900/90 px-3.5 py-2 text-xs font-bold text-slate-200 hover:border-sky-400/50"
            >
              <GitCompare className="h-3.5 w-3.5 text-sky-400" />
              Compare
            </Link>

            <button
              type="button"
              onClick={() => void copyUrl()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900/90 px-3 py-2 text-xs font-bold text-slate-300 hover:text-white"
            >
              {copied ? (
                <Check className="h-3.5 w-3.5 text-emerald-400" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              {copied ? "Copied" : "Share"}
            </button>

            {auth?.isAdmin && (
              <Link
                href={`/admin?edit=${element.z}`}
                className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/50 bg-amber-500/15 px-3.5 py-2 text-xs font-bold text-amber-200 hover:bg-amber-500/25"
              >
                <Edit3 className="h-3.5 w-3.5" />
                Edit in DB
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* SECTION 1: BOHR MODEL + ELECTRONIC CONFIG + 4 QUANTUM NUMBERS */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Live Bohr Model */}
        <section className="flex flex-col items-center rounded-3xl border border-slate-800 bg-[#0e1422] p-5 lg:col-span-4">
          <div className="flex w-full items-center justify-between">
            <h2 className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-slate-300">
              <Atom className="h-4 w-4" style={{ color }} />
              Bohr Shell Model
            </h2>
            <button
              type="button"
              onClick={() => setBohrPaused((v) => !v)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 text-[11px] font-bold text-slate-200 hover:border-slate-500"
            >
              {bohrPaused ? (
                <>
                  <Play className="h-3 w-3" /> Play
                </>
              ) : (
                <>
                  <Pause className="h-3 w-3" /> Pause
                </>
              )}
            </button>
          </div>

          <div
            className={`relative my-4 flex h-56 w-56 items-center justify-center ${
              bohrPaused ? "bohr-paused" : ""
            }`}
          >
            <div
              className="relative z-10 flex h-10 w-10 items-center justify-center rounded-full text-xs font-black text-slate-950"
              style={{
                background: `radial-gradient(circle at 35% 35%, #ffffff, ${color})`,
                boxShadow: `0 0 22px ${color}`,
              }}
            >
              {element.symbol}
            </div>

            {shells.map((eCount, idx) => {
              const count = shells.length;
              const minD = 62;
              const maxD = 212;
              const diam =
                count === 1
                  ? 136
                  : minD + ((maxD - minD) / (count - 1)) * idx;
              return (
                <div
                  key={idx}
                  className="bohr-ring"
                  style={{
                    width: `${diam}px`,
                    height: `${diam}px`,
                    border: `1.5px solid ${color}55`,
                    animationDuration: `${6 + idx * 4.5}s`,
                    animationDirection: idx % 2 === 0 ? "normal" : "reverse",
                  }}
                >
                  {Array.from({ length: eCount }).map((_, eIdx) => (
                    <div
                      key={eIdx}
                      className="absolute inset-0"
                      style={{
                        transform: `rotate(${(360 / eCount) * eIdx}deg)`,
                      }}
                    >
                      <span
                        className="absolute left-[calc(50%-3.5px)] top-[-3.5px] h-[7px] w-[7px] rounded-full"
                        style={{
                          backgroundColor: color,
                          boxShadow: `0 0 8px ${color}`,
                        }}
                      />
                    </div>
                  ))}
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap justify-center gap-1.5">
            {shells.map((cnt, idx) => (
              <span
                key={idx}
                className="rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-1 font-mono text-[11px] font-bold text-slate-300"
              >
                {SHELL_NAMES[idx]}:{" "}
                <span style={{ color }}>{cnt}</span>
              </span>
            ))}
          </div>
        </section>

        {/* Electronic Configuration + 4 Quantum Numbers (n, l, ml, ms) */}
        <div className="flex flex-col gap-5 lg:col-span-8">
          <section className="rounded-3xl border border-slate-800 bg-[#0e1422] p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-300">
                Electronic Configuration
              </h2>
              <span
                className="rounded-lg border px-2.5 py-0.5 text-[11px] font-bold"
                style={{
                  color,
                  borderColor: `${color}45`,
                  backgroundColor: `${color}14`,
                }}
              >
                Valence e⁻: {valence}
              </span>
            </div>

            <div className="space-y-2.5">
              <div>
                <div className="mb-1 text-[11px] font-semibold text-slate-400">
                  Noble-Gas Shorthand
                </div>
                <code
                  className="block rounded-xl border border-slate-800 bg-[#080c14] px-3.5 py-2.5 font-mono text-sm font-bold"
                  style={{ color }}
                >
                  {shortConfig}
                </code>
              </div>
              <div>
                <div className="mb-1 text-[11px] font-semibold text-slate-400">
                  Full Subshell Configuration (Aufbau)
                </div>
                <code className="block break-words rounded-xl border border-slate-800 bg-[#080c14] px-3.5 py-2.5 font-mono text-xs text-slate-200 sm:text-sm">
                  {fullConfig}
                </code>
              </div>
            </div>

            {element.exception && element.exceptionNote && (
              <div className="mt-3 rounded-2xl border border-amber-400/40 bg-amber-500/10 p-3 text-xs leading-relaxed text-amber-200">
                <strong>★ Aufbau Exception Explained:</strong>{" "}
                {element.exceptionNote}
              </div>
            )}
          </section>

          {/* 4 Quantum Numbers (n, l, ml, ms) */}
          <section className="rounded-3xl border border-slate-800 bg-[#0e1422] p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-300">
                Quantum Numbers (n, l, m<sub>l</sub>, m<sub>s</sub>)
              </h2>
              <span
                className="rounded-lg border px-2.5 py-0.5 font-mono text-[11px] font-bold"
                style={{
                  color,
                  borderColor: `${color}45`,
                  backgroundColor: `${color}14`,
                }}
              >
                {inspectedElectron.electronIndex === fillCount
                  ? "Last e⁻"
                  : "Selected e⁻"}{" "}
                (#{inspectedElectron.electronIndex} in{" "}
                {inspectedElectron.subshell})
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-2xl border border-slate-800 bg-[#080c14] p-3 text-center">
                <div className="font-mono text-[11px] font-bold text-slate-400">
                  n (Principal)
                </div>
                <div
                  className="mt-1 text-2xl font-black"
                  style={{ color, textShadow: `0 0 12px ${color}66` }}
                >
                  {inspectedElectron.n}
                </div>
                <div className="mt-1 text-[11px] text-slate-400">
                  {SHELL_NAMES[inspectedElectron.n - 1] || `n=${inspectedElectron.n}`}{" "}
                  shell
                </div>
              </div>

              <div className="rounded-2xl border border-slate-800 bg-[#080c14] p-3 text-center">
                <div className="font-mono text-[11px] font-bold text-slate-400">
                  l (Azimuthal)
                </div>
                <div
                  className="mt-1 text-2xl font-black"
                  style={{ color, textShadow: `0 0 12px ${color}66` }}
                >
                  {inspectedElectron.l}
                </div>
                <div className="mt-1 text-[11px] text-slate-400">
                  {L_SHAPES[inspectedElectron.l]?.letter}-subshell (
                  {L_SHAPES[inspectedElectron.l]?.name})
                </div>
              </div>

              <div className="rounded-2xl border border-slate-800 bg-[#080c14] p-3 text-center">
                <div className="font-mono text-[11px] font-bold text-slate-400">
                  m<sub>l</sub> (Magnetic)
                </div>
                <div
                  className="mt-1 text-2xl font-black"
                  style={{ color, textShadow: `0 0 12px ${color}66` }}
                >
                  {inspectedElectron.ml > 0
                    ? `+${inspectedElectron.ml}`
                    : inspectedElectron.ml}
                </div>
                <div className="mt-1 text-[11px] text-slate-400">
                  Range{" "}
                  {inspectedElectron.l === 0
                    ? "0"
                    : `-${inspectedElectron.l} … +${inspectedElectron.l}`}
                </div>
              </div>

              <div className="rounded-2xl border border-slate-800 bg-[#080c14] p-3 text-center">
                <div className="font-mono text-[11px] font-bold text-slate-400">
                  m<sub>s</sub> (Spin)
                </div>
                <div
                  className="mt-1 text-2xl font-black"
                  style={{ color, textShadow: `0 0 12px ${color}66` }}
                >
                  {inspectedElectron.ms > 0 ? "+½ ↑" : "-½ ↓"}
                </div>
                <div className="mt-1 text-[11px] text-slate-400">
                  {inspectedElectron.ms > 0 ? "Spin Up (+½)" : "Spin Down (-½)"}
                </div>
              </div>
            </div>

            <p className="mt-2.5 text-[11px] text-slate-400">
              Click any orbital box below (click twice on a paired box to toggle
              ↑ / ↓) or drag the slider to inspect any electron&apos;s exact{" "}
              <span className="font-mono text-slate-200">(n, l, mₗ, mₛ)</span>.
            </p>
          </section>
        </div>
      </div>

      {/* SECTION 2: INTERACTIVE SUBSHELL & ORBITAL BOX FILLING */}
      <section className="rounded-3xl border border-slate-800 bg-[#0e1422] p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-200">
              Subshell &amp; Orbital Filling (Aufbau · Pauli · Hund&apos;s Rule)
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Subshells fill by increasing (n + l), placing parallel spin-up (↑)
              electrons across degenerate m<sub>l</sub> orbitals before pairing
              spin-down (↓).
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={togglePlayFill}
              className="inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold text-white transition"
              style={{
                borderColor: `${color}88`,
                backgroundColor: `${color}22`,
              }}
            >
              {playingFill ? (
                <>
                  <Pause className="h-3.5 w-3.5" /> Pause
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" /> Play Filling
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                stopFillAnim();
                setFillCount(element.z);
                setSelectedElectronIdx(element.z);
              }}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-bold text-slate-300 hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Full ({element.z})
            </button>
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
          <span className="text-xs font-semibold text-slate-300">
            Electrons filled:{" "}
            <strong style={{ color }}>
              {fillCount} / {element.z}
            </strong>
          </span>
          <input
            type="range"
            min={1}
            max={element.z}
            value={fillCount}
            onChange={(e) => {
              stopFillAnim();
              const next = Number(e.target.value);
              setFillCount(next);
              setSelectedElectronIdx(next);
            }}
            className="flex-1"
            style={{ accentColor: color }}
            aria-label="Number of filled electrons"
          />
        </div>

        <div className="mt-4 flex flex-wrap gap-3 rounded-2xl border border-slate-800 bg-[#080c14] p-3.5">
          {subshells.map((sub) => {
            const subFilled = activeElectrons.filter(
              (e) => e.subshell === sub.label
            ).length;
            const isActiveSub = lastElectron?.subshell === sub.label;
            const numOrbs = 2 * sub.l + 1;

            return (
              <div
                key={sub.label}
                className="flex flex-col items-center gap-1.5 rounded-xl border p-2.5"
                style={{
                  borderColor: isActiveSub
                    ? `${color}88`
                    : "rgba(255,255,255,0.07)",
                  backgroundColor: isActiveSub
                    ? `${color}12`
                    : "rgba(255,255,255,0.02)",
                }}
              >
                <div className="font-mono text-xs font-extrabold text-slate-200">
                  {sub.label}
                  <sup style={{ color }}>{subFilled}</sup>
                </div>
                <div className="flex gap-1">
                  {Array.from({ length: numOrbs }).map((_, i) => {
                    const ml = -sub.l + i;
                    const mlStr = ml > 0 ? `+${ml}` : String(ml);
                    const boxElectrons =
                      cellMap.get(`${sub.label}:${i}`) ?? [];
                    const isSelected = boxElectrons.some(
                      (e) => e.electronIndex === inspectedElectron.electronIndex
                    );
                    const isLast = boxElectrons.some(
                      (e) => e.electronIndex === lastElectron.electronIndex
                    );

                    return (
                      <div key={i} className="flex flex-col items-center gap-1">
                        <button
                          type="button"
                          disabled={boxElectrons.length === 0}
                          onClick={() => {
                            if (boxElectrons.length === 0) return;
                            if (
                              boxElectrons.length === 2 &&
                              selectedElectronIdx ===
                                boxElectrons[1].electronIndex
                            ) {
                              setSelectedElectronIdx(
                                boxElectrons[0].electronIndex
                              );
                            } else {
                              setSelectedElectronIdx(
                                boxElectrons[boxElectrons.length - 1]
                                  .electronIndex
                              );
                            }
                          }}
                          className="flex h-9 w-9 items-center justify-center gap-0.5 rounded-lg border text-base font-black transition disabled:cursor-default"
                          style={{
                            borderColor: isSelected
                              ? "#ffffff"
                              : isLast
                                ? color
                                : "#2b374d",
                            backgroundColor: isSelected
                              ? `${color}28`
                              : "#0e1422",
                            boxShadow: isSelected
                              ? `0 0 12px ${color}88`
                              : undefined,
                          }}
                          title={`${sub.label} (n=${sub.n}, l=${sub.l}, m_l=${mlStr})`}
                        >
                          {boxElectrons.length === 0 ? (
                            <span className="text-xs text-slate-700">·</span>
                          ) : (
                            boxElectrons.map((e) => (
                              <span
                                key={e.electronIndex}
                                className={
                                  e.ms > 0 ? "text-cyan-300" : "text-pink-400"
                                }
                              >
                                {e.ms > 0 ? "↑" : "↓"}
                              </span>
                            ))
                          )}
                        </button>
                        <span className="font-mono text-[9px] text-slate-500">
                          {mlStr}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* Subatomic & Magnetism Summary Pills */}
        <div className="mt-4 flex flex-wrap gap-2">
          <span className="rounded-xl border border-slate-800 bg-[#080c14] px-3 py-1.5 text-xs font-bold text-slate-300">
            Protons: <strong style={{ color }}>{element.z}</strong>
          </span>
          <span className="rounded-xl border border-slate-800 bg-[#080c14] px-3 py-1.5 text-xs font-bold text-slate-300">
            Neutrons (≈):{" "}
            <strong style={{ color }}>{neutrons ?? "—"}</strong>
          </span>
          <span className="rounded-xl border border-slate-800 bg-[#080c14] px-3 py-1.5 text-xs font-bold text-slate-300">
            Electrons: <strong style={{ color }}>{element.z}</strong>
          </span>
          <span className="rounded-xl border border-slate-800 bg-[#080c14] px-3 py-1.5 text-xs font-bold text-slate-300">
            Unpaired e⁻ (u):{" "}
            <strong style={{ color }}>{magnetism.unpaired}</strong>
          </span>
          <span className="rounded-xl border border-slate-800 bg-[#080c14] px-3 py-1.5 text-xs font-bold text-slate-300">
            Spin-Only μ = √[u(u+2)]:{" "}
            <strong style={{ color }}>{magnetism.mu} BM</strong>
          </span>
        </div>
      </section>

      {/* SECTION 3: DISCOVERY & WHERE FOUND + PHYSICAL PROPERTIES */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Discovery & Where Found */}
        <section className="space-y-4 rounded-3xl border border-slate-800 bg-[#0e1422] p-5">
          <h2 className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-slate-300">
            <Compass className="h-4 w-4" style={{ color }} />
            Discovery &amp; Where Found
          </h2>

          <dl className="divide-y divide-slate-800/80 text-xs">
            <div className="flex justify-between gap-4 py-2.5">
              <dt className="text-slate-400">Discovered By</dt>
              <dd className="text-right font-semibold text-white">
                {element.discoveredBy}
              </dd>
            </div>
            <div className="flex justify-between gap-4 py-2.5">
              <dt className="text-slate-400">Year</dt>
              <dd className="text-right font-semibold text-white">
                {element.year}
              </dd>
            </div>
            <div className="flex justify-between gap-4 py-2.5">
              <dt className="text-slate-400">Where Discovered</dt>
              <dd className="text-right font-bold" style={{ color }}>
                {element.whereDiscovered}
              </dd>
            </div>
            <div className="flex justify-between gap-4 py-2.5">
              <dt className="text-slate-400">Name Origin (Etymology)</dt>
              <dd className="text-right font-medium text-slate-200">
                {element.etymology}
              </dd>
            </div>
          </dl>

          <div className="rounded-2xl border border-slate-800 bg-[#080c14] p-3.5">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Where It Is Found in Nature / Source
            </div>
            <p className="mt-1 text-xs leading-relaxed text-slate-200">
              {element.foundIn}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-[#080c14] p-3.5">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Appearance
            </div>
            <p className="mt-1 text-xs leading-relaxed text-slate-200">
              {element.appearance}
            </p>
          </div>

          <div>
            <div className="mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Real-World Uses &amp; Applications
            </div>
            <div className="flex flex-wrap gap-1.5">
              {usesList.map((u) => (
                <span
                  key={u}
                  className="rounded-lg border border-slate-800 bg-[#080c14] px-2.5 py-1 text-xs font-medium text-slate-200"
                >
                  {u}
                </span>
              ))}
            </div>
          </div>

          <div
            className="rounded-2xl border p-3.5 text-xs leading-relaxed text-slate-100"
            style={{
              borderColor: `${color}45`,
              backgroundColor: `${color}12`,
            }}
          >
            <div
              className="mb-1 text-[10px] font-extrabold uppercase tracking-wider"
              style={{ color }}
            >
              Science Highlight
            </div>
            {element.fact}
          </div>
        </section>

        {/* Physical & Atomic Properties + Temperature Simulator */}
        <section className="space-y-4 rounded-3xl border border-slate-800 bg-[#0e1422] p-5">
          <h2 className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-slate-300">
            <Thermometer className="h-4 w-4" style={{ color }} />
            Physical &amp; Atomic Properties
          </h2>

          <dl className="divide-y divide-slate-800/80 text-xs">
            <div className="flex justify-between gap-4 py-2.5">
              <dt className="text-slate-400">Atomic Mass</dt>
              <dd className="font-mono font-bold text-white">
                {element.mass} u
              </dd>
            </div>
            <div className="flex justify-between gap-4 py-2.5">
              <dt className="text-slate-400">Electronegativity (Pauling)</dt>
              <dd className="font-mono font-bold text-white">
                {element.en !== null ? element.en : "N/A"}
              </dd>
            </div>
            <div className="flex justify-between gap-4 py-2.5">
              <dt className="text-slate-400">1st Ionization Energy</dt>
              <dd className="font-mono font-bold text-white">
                {element.ie !== null ? `${element.ie} kJ/mol` : "Unknown"}
              </dd>
            </div>
            <div className="flex justify-between gap-4 py-2.5">
              <dt className="text-slate-400">Atomic Radius</dt>
              <dd className="font-mono font-bold text-white">
                {element.radius !== null ? `${element.radius} pm` : "Unknown"}
              </dd>
            </div>
            <div className="flex justify-between gap-4 py-2.5">
              <dt className="text-slate-400">Melting Point</dt>
              <dd className="font-mono font-bold text-white">
                {formatTemp(element.meltK)}
              </dd>
            </div>
            <div className="flex justify-between gap-4 py-2.5">
              <dt className="text-slate-400">Boiling Point</dt>
              <dd className="font-mono font-bold text-white">
                {formatTemp(element.boilK)}
              </dd>
            </div>
            <div className="flex justify-between gap-4 py-2.5">
              <dt className="text-slate-400">Density</dt>
              <dd className="font-mono font-bold text-white">
                {element.density}
              </dd>
            </div>
            <div className="flex justify-between gap-4 py-2.5">
              <dt className="text-slate-400">Oxidation States</dt>
              <dd className="font-mono font-bold text-white">{element.ox}</dd>
            </div>
            <div className="flex justify-between gap-4 py-2.5">
              <dt className="text-slate-400">Shells (K–Q)</dt>
              <dd className="font-mono font-bold text-white">
                {shells.map((c, i) => `${SHELL_NAMES[i]}:${c}`).join(" · ")}
              </dd>
            </div>
          </dl>

          {/* Temperature State Simulator */}
          <div className="rounded-2xl border border-slate-800 bg-[#080c14] p-4">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-xs font-extrabold text-white">
                Temperature State Simulator
              </span>
              <span
                className="rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold text-white"
                style={{
                  borderColor: color,
                  backgroundColor: `${color}22`,
                }}
              >
                {liveSimPhase === "Unknown" ? "Predicted" : liveSimPhase}
              </span>
            </div>

            <div className="text-xs text-slate-300">
              Temperature:{" "}
              <strong style={{ color }}>
                {simTemp} K ({Math.round(simTemp - 273.15)} °C)
              </strong>
            </div>
            <input
              type="range"
              min={0}
              max={6500}
              value={simTemp}
              onChange={(e) => setSimTemp(Number(e.target.value))}
              className="mt-2 w-full"
              style={{ accentColor: color }}
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {[77, 273, 298, 373, 1500, 4000].map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setSimTemp(k)}
                  className={`rounded-lg border px-2 py-1 font-mono text-[10px] font-bold transition ${
                    simTemp === k
                      ? "border-emerald-400 bg-emerald-500/20 text-emerald-200"
                      : "border-slate-800 bg-slate-900 text-slate-400 hover:text-white"
                  }`}
                >
                  {k} K
                </button>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* SECTION 4: MNEMONIC MEMORY TRICK FOR THIS ELEMENT */}
      {mnemonics.length > 0 && (
        <section className="space-y-3 rounded-3xl border border-slate-800 bg-[#0e1422] p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-slate-300">
              <BookOpen className="h-4 w-4 text-emerald-400" />
              Memory Trick (Mnemonic) Including {element.name}
            </h2>
            <Link
              href="/mnemonics"
              className="text-xs font-bold text-emerald-300 hover:underline"
            >
              Explore All Mnemonics →
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {mnemonics.map((m) => (
              <div
                key={m.slug}
                className="space-y-2.5 rounded-2xl border border-slate-800 bg-[#080c14] p-4"
              >
                <div className="text-xs font-extrabold text-white">
                  {m.title}
                </div>
                <div className="space-y-1 text-xs">
                  <div>
                    <span className="font-bold text-amber-300">Hinglish: </span>
                    <span className="text-slate-200">{m.hinglishPhrase}</span>
                  </div>
                  <div>
                    <span className="font-bold text-sky-300">English: </span>
                    <span className="text-slate-300">{m.englishPhrase}</span>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {m.parts.map((p) => {
                    const active = p.z === element.z;
                    return (
                      <Link
                        key={p.z}
                        href={`/elements/${p.symbol}`}
                        className={`rounded-lg border px-2 py-1 text-[11px] font-bold transition ${
                          active
                            ? "border-emerald-400 bg-emerald-500/20 text-emerald-200"
                            : "border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-600"
                        }`}
                      >
                        {p.symbol}{" "}
                        <span className="font-normal opacity-75">
                          ({p.cue})
                        </span>
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* SECTION 5: SAME GROUP / FAMILY ELEMENTS */}
      {relatedElements.length > 0 && (
        <section className="rounded-3xl border border-slate-800 bg-[#0e1422] p-5">
          <h2 className="mb-3 text-xs font-extrabold uppercase tracking-wider text-slate-300">
            Other Elements in {groupTxt}
          </h2>
          <div className="flex flex-wrap gap-2">
            {relatedElements.map((rel) => (
              <Link
                key={rel.z}
                href={`/elements/${rel.symbol}`}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-800 bg-[#080c14] px-3 py-2 text-xs font-bold text-slate-200 transition hover:border-emerald-400/50 hover:text-white"
              >
                <span className="font-mono text-[10px] text-slate-500">
                  {rel.z}
                </span>
                <span style={{ color }}>{rel.symbol}</span>
                <span className="text-slate-400">{rel.name}</span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
