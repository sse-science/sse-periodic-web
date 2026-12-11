"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  CheckCircle2,
  Eye,
  EyeOff,
  Lightbulb,
  Sparkles,
  Trophy,
} from "lucide-react";
import { useScienceAuth } from "@/components/AuthProvider";
import type { ElementRecord, MnemonicRecord } from "@/lib/types";

type LangMode = "both" | "hinglish" | "english";
type GroupFilter =
  | "all"
  | "s-block"
  | "p-block"
  | "d-block"
  | "f-block"
  | "exceptions";

export function MnemonicsClient({
  mnemonics,
  elements,
}: {
  mnemonics: MnemonicRecord[];
  elements: ElementRecord[];
}) {
  const router = useRouter();
  const { auth, toggleProgress } = useScienceAuth();

  const [lang, setLang] = useState<LangMode>("both");
  const [groupFilter, setGroupFilter] = useState<GroupFilter>("all");
  const [recallMode, setRecallMode] = useState(false);
  const [revealedKeys, setRevealedKeys] = useState<Record<string, boolean>>({});
  const [busySlug, setBusySlug] = useState<string | null>(null);

  const elementByZ = useMemo(
    () => new Map(elements.map((e) => [e.z, e])),
    [elements]
  );
  const masteredSet = useMemo(
    () => new Set(auth?.progress?.masteredMnemonics ?? []),
    [auth?.progress?.masteredMnemonics]
  );

  const filtered = useMemo(
    () =>
      groupFilter === "all"
        ? mnemonics
        : mnemonics.filter((m) => m.groupTag === groupFilter),
    [mnemonics, groupFilter]
  );

  function toggleReveal(key: string) {
    setRevealedKeys((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  async function handleMasterToggle(slug: string) {
    if (!auth?.loggedIn) {
      router.push("/sign-in?next=/mnemonics");
      return;
    }
    setBusySlug(slug);
    try {
      await toggleProgress("mnemonic", slug);
    } finally {
      setBusySlug(null);
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Header Banner */}
      <section className="rounded-3xl border border-slate-800 bg-gradient-to-br from-[#101828] via-[#0e1422] to-emerald-950/30 p-6 shadow-2xl sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl space-y-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
              <BookOpen className="h-3 w-3" />
              Complete Periodic Table Memory Guide
            </span>
            <h1 className="text-2xl font-black tracking-tight text-white sm:text-3xl">
              Learn the Entire Periodic Table with Mnemonics
            </h1>
            <p className="text-xs leading-relaxed text-slate-300 sm:text-sm">
              Master all s, p, d, and f-block groups plus JEE/NEET Aufbau
              exceptions using classic Hinglish &amp; English memory tricks. Turn
              on <strong>Recall Mode</strong> to hide element symbols and test
              yourself!
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/quiz"
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-sky-500 px-4 py-2.5 text-xs font-extrabold text-slate-950 shadow-lg shadow-emerald-500/20 hover:brightness-110"
            >
              <Trophy className="h-4 w-4" />
              Test Yourself in Quiz
            </Link>
          </div>
        </div>

        {/* Controls */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/80 pt-4">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: "all", label: `All (${mnemonics.length})` },
                { id: "s-block", label: "s-Block" },
                { id: "p-block", label: "p-Block" },
                { id: "d-block", label: "d-Block" },
                { id: "f-block", label: "f-Block" },
                { id: "exceptions", label: "★ Exceptions" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setGroupFilter(tab.id)}
                className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                  groupFilter === tab.id
                    ? "border-emerald-400/60 bg-emerald-500/20 text-emerald-200"
                    : "border-slate-800 bg-[#080c14] text-slate-400 hover:text-white"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl border border-slate-800 bg-[#080c14] p-1">
              {(
                [
                  { id: "both", label: "Both" },
                  { id: "hinglish", label: "Hinglish" },
                  { id: "english", label: "English" },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setLang(m.id)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                    lang === m.id
                      ? "bg-sky-500/20 text-sky-200"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                setRecallMode((v) => !v);
                setRevealedKeys({});
              }}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                recallMode
                  ? "border-amber-400/60 bg-amber-500/20 text-amber-200"
                  : "border-slate-800 bg-[#080c14] text-slate-300 hover:border-amber-400/40"
              }`}
            >
              {recallMode ? (
                <>
                  <EyeOff className="h-3.5 w-3.5" /> Recall Mode ON
                </>
              ) : (
                <>
                  <Eye className="h-3.5 w-3.5" /> Recall Practice
                </>
              )}
            </button>
          </div>
        </div>
      </section>

      {/* Mnemonic Cards */}
      <div className="grid grid-cols-1 gap-5">
        {filtered.map((m) => {
          const mastered = masteredSet.has(m.slug);
          return (
            <article
              key={m.slug}
              className="space-y-4 rounded-3xl border bg-[#0e1422] p-5 shadow-xl transition"
              style={{
                borderColor: mastered ? `${m.color}88` : "rgba(31,42,61,0.95)",
              }}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{
                        backgroundColor: m.color,
                        boxShadow: `0 0 10px ${m.color}`,
                      }}
                    />
                    <h2 className="text-base font-extrabold text-white sm:text-lg">
                      {m.title}
                    </h2>
                    <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-300">
                      {m.groupTag}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-400">{m.subtitle}</p>
                </div>

                <button
                  type="button"
                  disabled={busySlug === m.slug}
                  onClick={() => void handleMasterToggle(m.slug)}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
                    mastered
                      ? "border-emerald-400/60 bg-emerald-500/20 text-emerald-200"
                      : "border-slate-700 bg-slate-900 text-slate-200 hover:border-emerald-400/50"
                  }`}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {mastered ? "Mastered (+25 XP)" : "Mark Mastered"}
                </button>
              </div>

              {/* Phrases */}
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {(lang === "both" || lang === "hinglish") && (
                  <div className="rounded-2xl border border-amber-400/25 bg-amber-500/10 p-3.5">
                    <div className="text-[10px] font-extrabold uppercase tracking-wider text-amber-300">
                      Hinglish / JEE Classic
                    </div>
                    <div className="mt-1 text-sm font-bold text-white">
                      &ldquo;{m.hinglishPhrase}&rdquo;
                    </div>
                  </div>
                )}
                {(lang === "both" || lang === "english") && (
                  <div className="rounded-2xl border border-sky-400/25 bg-sky-500/10 p-3.5">
                    <div className="text-[10px] font-extrabold uppercase tracking-wider text-sky-300">
                      English Memory Line
                    </div>
                    <div className="mt-1 text-sm font-bold text-white">
                      &ldquo;{m.englishPhrase}&rdquo;
                    </div>
                  </div>
                )}
              </div>

              {/* Element Breakdown Chips */}
              <div className="flex flex-wrap gap-2">
                {m.parts.map((part) => {
                  const key = `${m.slug}:${part.z}`;
                  const hidden = recallMode && !revealedKeys[key];
                  const elObj = elementByZ.get(part.z);
                  const cueText =
                    lang === "english" && part.englishCue
                      ? part.englishCue
                      : part.cue;

                  if (hidden) {
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => toggleReveal(key)}
                        className="flex min-w-[82px] flex-col items-center gap-0.5 rounded-xl border border-dashed border-amber-400/50 bg-[#080c14] px-3 py-2 text-center transition hover:border-amber-300 hover:bg-amber-500/10"
                      >
                        <span className="text-xs font-extrabold text-amber-300">
                          {cueText}
                        </span>
                        <span className="text-[10px] font-bold text-slate-500">
                          Tap to reveal
                        </span>
                      </button>
                    );
                  }

                  return (
                    <Link
                      key={key}
                      href={`/elements/${part.symbol}`}
                      className="group flex min-w-[82px] flex-col items-center gap-0.5 rounded-xl border border-slate-800 bg-[#080c14] px-3 py-2 text-center transition hover:-translate-y-0.5 hover:border-slate-600"
                      style={{
                        borderColor: `${m.color}40`,
                      }}
                    >
                      <span className="text-[10px] font-bold text-slate-400">
                        {cueText}
                      </span>
                      <div className="flex items-baseline gap-1">
                        <span className="font-mono text-[10px] text-slate-500">
                          {part.z}
                        </span>
                        <span
                          className="text-base font-black"
                          style={{ color: m.color }}
                        >
                          {part.symbol}
                        </span>
                      </div>
                      <span className="max-w-[84px] truncate text-[10px] text-slate-300 group-hover:text-white">
                        {elObj?.name || part.symbol}
                      </span>
                    </Link>
                  );
                })}
              </div>

              {m.tip && (
                <div className="flex items-start gap-2 rounded-2xl border border-slate-800 bg-[#080c14] p-3 text-xs text-slate-300">
                  <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                  <span>
                    <strong className="text-slate-100">Exam Tip:</strong>{" "}
                    {m.tip}
                  </span>
                </div>
              )}
            </article>
          );
        })}
      </div>

      {!auth?.loggedIn && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-xs text-emerald-200">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-emerald-400" />
            <span>
              Sign in with SSE Accounts to save mastered mnemonic sets and earn
              XP!
            </span>
          </div>
          <Link
            href="/sign-in?next=/mnemonics"
            className="rounded-xl bg-emerald-500 px-3.5 py-2 font-extrabold text-slate-950"
          >
            Sign In
          </Link>
        </div>
      )}
    </div>
  );
}
