"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  Flame,
  Loader2,
  LogIn,
  RefreshCw,
  Shuffle,
  Sparkles,
  Target,
  Trophy,
  XCircle,
} from "lucide-react";
import { useScienceAuth } from "@/components/AuthProvider";
import type {
  QuizAttemptRecord,
  QuizQuestion,
  QuizScope,
  QuizTopic,
} from "@/lib/types";

const TOPICS: Array<{ id: QuizTopic; label: string; desc: string }> = [
  { id: "mixed", label: "Mixed Random", desc: "All question styles shuffled" },
  { id: "symbol_name", label: "Symbols ↔ Names", desc: "Rapid recall of element symbols" },
  { id: "atomic_number", label: "Atomic Numbers (Z)", desc: "Pinpoint exact proton counts" },
  { id: "config", label: "Subshells & Config", desc: "Aufbau & noble-gas shorthand" },
  { id: "quantum", label: "Quantum (n, l, m, s)", desc: "Differentiating electron quantum set" },
  { id: "exceptions", label: "Aufbau Exceptions", desc: "Cr, Cu, Mo, Pd, Ag, Pt, Au, Lr..." },
  { id: "block_group", label: "Period, Group & Block", desc: "Table coordinates & blocks" },
  { id: "discovery", label: "Discovery & Places", desc: "Where elements were found" },
];

const SCOPES: Array<{ id: QuizScope; label: string }> = [
  { id: "first30", label: "First 30 (JEE/NCERT Core)" },
  { id: "sp_block", label: "s & p Block" },
  { id: "df_block", label: "d & f Block" },
  { id: "exceptions", label: "20 Aufbau Exceptions" },
  { id: "all118", label: "All 118 Elements" },
];

export function QuizClient() {
  const { auth, loading: authLoading, setProgress } = useScienceAuth();

  const [topic, setTopic] = useState<QuizTopic>("mixed");
  const [scope, setScope] = useState<QuizScope>("first30");
  const [count, setCount] = useState<number>(10);
  const [focusWeak, setFocusWeak] = useState(false);

  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [startedAt, setStartedAt] = useState<number>(0);
  const [elapsedSec, setElapsedSec] = useState<number>(0);
  const [finished, setFinished] = useState(false);
  const [savingResult, setSavingResult] = useState(false);
  const [lastSavedAttempt, setLastSavedAttempt] =
    useState<QuizAttemptRecord | null>(null);
  const [history, setHistory] = useState<QuizAttemptRecord[]>([]);

  const loadHistory = useCallback(async () => {
    try {
      const res = await fetch("/api/quiz/attempts", {
        cache: "no-store",
        credentials: "include",
      });
      if (res.ok) {
        const j = await res.json();
        if (Array.isArray(j.attempts)) setHistory(j.attempts);
        if (j.progress) setProgress(j.progress);
      }
    } catch {
      /* ignore */
    }
  }, [setProgress]);

  useEffect(() => {
    if (auth?.loggedIn) {
      void loadHistory();
    }
  }, [auth?.loggedIn, loadHistory]);

  // Live timer during quiz
  useEffect(() => {
    if (questions.length === 0 || finished) return;
    const t = window.setInterval(() => {
      setElapsedSec(Math.floor((Date.now() - startedAt) / 1000));
    }, 1000);
    return () => window.clearInterval(t);
  }, [questions.length, finished, startedAt]);

  async function startQuiz(overrideWeak?: boolean) {
    setGenerating(true);
    setError(null);
    setFinished(false);
    setLastSavedAttempt(null);
    try {
      const res = await fetch("/api/quiz/generate", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic,
          scope,
          count,
          focusWeak: overrideWeak ?? focusWeak,
        }),
      });
      const j = await res.json();
      if (!res.ok) {
        setError(j.error || "Could not generate quiz.");
        return;
      }
      setQuestions(j.questions || []);
      setCurrentIdx(0);
      setAnswers({});
      setStartedAt(Date.now());
      setElapsedSec(0);
    } catch {
      setError("Network error while generating quiz.");
    } finally {
      setGenerating(false);
    }
  }

  function selectOption(optIdx: number) {
    const q = questions[currentIdx];
    if (!q || answers[q.id] !== undefined) return;
    setAnswers((prev) => ({ ...prev, [q.id]: optIdx }));
  }

  async function finishQuiz() {
    const durationSec = Math.max(1, Math.floor((Date.now() - startedAt) / 1000));
    let correctCount = 0;
    const wrongZs: number[] = [];
    const correctZs: number[] = [];

    for (const q of questions) {
      const chosen = answers[q.id];
      if (chosen === q.correctIndex) {
        correctCount += 1;
        correctZs.push(q.z);
      } else {
        wrongZs.push(q.z);
      }
    }

    setFinished(true);
    setSavingResult(true);
    try {
      const res = await fetch("/api/quiz/attempts", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic,
          scope,
          totalQuestions: questions.length,
          correctCount,
          durationSec,
          wrongZs,
          correctZs,
        }),
      });
      if (res.ok) {
        const j = await res.json();
        if (j.attempt) setLastSavedAttempt(j.attempt);
        if (j.progress) setProgress(j.progress);
        void loadHistory();
      }
    } finally {
      setSavingResult(false);
    }
  }

  if (authLoading) {
    return (
      <div className="py-20 text-center text-sm text-slate-400">
        Loading Quiz Arena...
      </div>
    );
  }

  // Sign-In Gate for Random Quiz Generator
  if (!auth?.loggedIn) {
    return (
      <div className="mx-auto mt-10 max-w-lg rounded-3xl border border-slate-800 bg-[#0e1422] p-7 text-center shadow-2xl sm:p-9">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400 to-sky-500 text-slate-950 shadow-[0_0_24px_rgba(58,239,182,0.35)]">
          <Trophy className="h-7 w-7" />
        </div>
        <h1 className="text-2xl font-black text-white">
          Sign In to Enter the Quiz Arena
        </h1>
        <p className="mt-2 text-xs leading-relaxed text-slate-400 sm:text-sm">
          Sign in with your <strong>SSE Account</strong> to generate unlimited
          random Periodic Table &amp; Quantum Number quizzes, track XP &amp;
          accuracy, and automatically practice your weak elements.
        </p>

        <div className="mt-5 grid grid-cols-3 gap-2 text-[11px] font-semibold text-slate-300">
          <div className="rounded-xl border border-slate-800 bg-[#080c14] p-2.5">
            8 Quiz Topics
          </div>
          <div className="rounded-xl border border-slate-800 bg-[#080c14] p-2.5">
            Quantum (n,l,m,s)
          </div>
          <div className="rounded-xl border border-slate-800 bg-[#080c14] p-2.5">
            MongoDB XP Sync
          </div>
        </div>

        <Link
          href="/sign-in?next=/quiz"
          className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-500 to-sky-500 py-3.5 text-xs font-extrabold text-slate-950 shadow-lg shadow-emerald-500/20 hover:brightness-110"
        >
          <LogIn className="h-4 w-4" />
          Continue with SSE Accounts
        </Link>
      </div>
    );
  }

  const weakCount = auth.progress?.weakZs?.length ?? 0;

  // ACTIVE QUIZ RUNNER
  if (questions.length > 0 && !finished) {
    const q = questions[currentIdx];
    const chosen = answers[q.id];
    const answered = chosen !== undefined;
    const isCorrect = chosen === q.correctIndex;
    const isLastQ = currentIdx === questions.length - 1;

    return (
      <div className="mx-auto max-w-3xl space-y-5">
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-[#0e1422] px-4 py-3 text-xs">
          <span className="font-bold text-slate-300">
            Question{" "}
            <strong className="text-emerald-300">{currentIdx + 1}</strong> /{" "}
            {questions.length}
          </span>
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1 font-mono font-bold text-sky-300">
              <Clock className="h-3.5 w-3.5" />
              {elapsedSec}s
            </span>
            <button
              type="button"
              onClick={() => setQuestions([])}
              className="rounded-lg border border-slate-700 px-2.5 py-1 text-[11px] font-semibold text-slate-400 hover:text-white"
            >
              Exit
            </button>
          </div>
        </div>

        <div className="h-2 overflow-hidden rounded-full bg-slate-800">
          <div
            className="h-full bg-gradient-to-r from-emerald-400 to-sky-400 transition-all duration-300"
            style={{
              width: `${((currentIdx + (answered ? 1 : 0)) / questions.length) * 100}%`,
            }}
          />
        </div>

        <div className="space-y-5 rounded-3xl border border-slate-800 bg-[#0e1422] p-5 shadow-2xl sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="rounded-full bg-emerald-500/15 px-3 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-emerald-300">
              {q.topic.replace("_", " ")}
            </span>
            <span className="text-[11px] text-slate-400">{q.hint}</span>
          </div>

          <h2 className="text-lg font-extrabold leading-snug text-white sm:text-xl">
            {q.prompt}
          </h2>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {q.options.map((opt, idx) => {
              let style =
                "border-slate-800 bg-[#080c14] text-slate-100 hover:border-emerald-400/60 hover:bg-slate-900";
              if (answered) {
                if (idx === q.correctIndex) {
                  style =
                    "border-emerald-400 bg-emerald-500/20 text-emerald-100";
                } else if (idx === chosen) {
                  style = "border-rose-500 bg-rose-500/20 text-rose-100";
                } else {
                  style =
                    "border-slate-800/60 bg-[#080c14]/60 text-slate-500 opacity-65";
                }
              }

              return (
                <button
                  key={idx}
                  type="button"
                  disabled={answered}
                  onClick={() => selectOption(idx)}
                  className={`flex items-center gap-3 rounded-2xl border p-4 text-left text-xs font-bold transition sm:text-sm ${style}`}
                >
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-current/30 font-mono text-[11px]">
                    {String.fromCharCode(65 + idx)}
                  </span>
                  <span className="break-words">{opt}</span>
                </button>
              );
            })}
          </div>

          {answered && (
            <div
              className={`space-y-2 rounded-2xl border p-4 text-xs leading-relaxed ${
                isCorrect
                  ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-200"
                  : "border-rose-500/40 bg-rose-500/10 text-rose-200"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-extrabold">
                  {isCorrect ? (
                    <>
                      <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                      Correct! (+15 XP)
                    </>
                  ) : (
                    <>
                      <XCircle className="h-4 w-4 text-rose-400" />
                      Not quite — correct answer: {q.options[q.correctIndex]}
                    </>
                  )}
                </span>
                <Link
                  href={`/elements/${q.symbol}`}
                  target="_blank"
                  className="font-bold underline"
                >
                  Study {q.symbol} →
                </Link>
              </div>
              <p className="text-slate-200">{q.explanation}</p>
            </div>
          )}

          {answered && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  if (isLastQ) {
                    void finishQuiz();
                  } else {
                    setCurrentIdx((i) => i + 1);
                  }
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-sky-500 px-5 py-2.5 text-xs font-extrabold text-slate-950"
              >
                {isLastQ ? "Finish & Save Score" : "Next Question"}
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  // RESULTS SCREEN
  if (finished && questions.length > 0) {
    const correctCount = questions.filter(
      (q) => answers[q.id] === q.correctIndex
    ).length;
    const accuracy = Math.round((correctCount / questions.length) * 100);

    return (
      <div className="mx-auto max-w-3xl space-y-5">
        <section className="rounded-3xl border border-emerald-500/35 bg-[#0e1422] p-6 text-center shadow-2xl sm:p-8">
          <Award className="mx-auto mb-3 h-12 w-12 text-amber-400" />
          <h1 className="text-2xl font-black text-white">Quiz Complete!</h1>
          <p className="mt-1 text-xs text-slate-400">
            {savingResult
              ? "Saving attempt to MongoDB..."
              : lastSavedAttempt
                ? `Earned +${lastSavedAttempt.xpEarned} XP in ${lastSavedAttempt.durationSec}s`
                : `Completed in ${elapsedSec}s`}
          </p>

          <div className="mt-5 grid grid-cols-3 gap-3">
            <div className="rounded-2xl border border-slate-800 bg-[#080c14] p-4">
              <div className="text-[10px] font-bold uppercase text-slate-400">
                Score
              </div>
              <div className="mt-1 text-2xl font-black text-white">
                {correctCount}/{questions.length}
              </div>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-[#080c14] p-4">
              <div className="text-[10px] font-bold uppercase text-slate-400">
                Accuracy
              </div>
              <div className="mt-1 text-2xl font-black text-emerald-400">
                {accuracy}%
              </div>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-[#080c14] p-4">
              <div className="text-[10px] font-bold uppercase text-slate-400">
                XP Gained
              </div>
              <div className="mt-1 text-2xl font-black text-amber-400">
                +{lastSavedAttempt?.xpEarned ?? correctCount * 15}
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap justify-center gap-2.5">
            <button
              type="button"
              onClick={() => void startQuiz()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-sky-500 px-5 py-2.5 text-xs font-extrabold text-slate-950"
            >
              <RefreshCw className="h-4 w-4" />
              New Random Quiz
            </button>
            <button
              type="button"
              onClick={() => {
                setQuestions([]);
                setFinished(false);
              }}
              className="rounded-xl border border-slate-700 bg-slate-900 px-5 py-2.5 text-xs font-bold text-slate-200 hover:text-white"
            >
              Change Settings
            </button>
          </div>
        </section>

        {/* Answer Review */}
        <section className="space-y-2.5 rounded-3xl border border-slate-800 bg-[#0e1422] p-5">
          <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-300">
            Question-by-Question Review
          </h2>
          {questions.map((q, i) => {
            const ok = answers[q.id] === q.correctIndex;
            return (
              <div
                key={q.id}
                className="flex flex-wrap items-start justify-between gap-2 rounded-2xl border border-slate-800 bg-[#080c14] p-3.5 text-xs"
              >
                <div className="space-y-1">
                  <div className="font-bold text-white">
                    {i + 1}. {q.prompt}
                  </div>
                  <div className={ok ? "text-emerald-300" : "text-rose-300"}>
                    {ok
                      ? `✓ ${q.options[q.correctIndex]}`
                      : `✗ Your answer: ${q.options[answers[q.id]] ?? "None"} · Correct: ${q.options[q.correctIndex]}`}
                  </div>
                  <p className="text-[11px] text-slate-400">{q.explanation}</p>
                </div>
                <Link
                  href={`/elements/${q.symbol}`}
                  className="shrink-0 rounded-lg border border-slate-700 px-2.5 py-1 text-[11px] font-bold text-sky-300 hover:border-sky-400"
                >
                  Open {q.symbol}
                </Link>
              </div>
            );
          })}
        </section>
      </div>
    );
  }

  // QUIZ GENERATOR SETUP + USER STATS
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* User Stats Strip */}
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-slate-800 bg-[#0e1422] p-4">
          <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase text-slate-400">
            <Sparkles className="h-3.5 w-3.5 text-amber-400" /> Total XP
          </div>
          <div className="mt-1 text-2xl font-black text-amber-300">
            {auth.progress?.totalXp ?? 0}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-[#0e1422] p-4">
          <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase text-slate-400">
            <Trophy className="h-3.5 w-3.5 text-emerald-400" /> Quizzes Done
          </div>
          <div className="mt-1 text-2xl font-black text-white">
            {auth.progress?.quizzesCompleted ?? 0}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-[#0e1422] p-4">
          <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase text-slate-400">
            <Target className="h-3.5 w-3.5 text-sky-400" /> Best Accuracy
          </div>
          <div className="mt-1 text-2xl font-black text-sky-300">
            {auth.progress?.bestAccuracy ?? 0}%
          </div>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-[#0e1422] p-4">
          <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase text-slate-400">
            <Flame className="h-3.5 w-3.5 text-rose-400" /> Elements Learned
          </div>
          <div className="mt-1 text-2xl font-black text-emerald-300">
            {auth.progress?.learnedZs?.length ?? 0}/118
          </div>
        </div>
      </section>

      {error && (
        <div className="flex items-center gap-2 rounded-2xl border border-rose-500/40 bg-rose-500/10 p-3.5 text-xs text-rose-300">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Quiz Builder */}
        <section className="space-y-5 rounded-3xl border border-slate-800 bg-[#0e1422] p-5 sm:p-6 lg:col-span-8">
          <div>
            <h1 className="text-xl font-black text-white">
              Random Quiz Generator
            </h1>
            <p className="mt-1 text-xs text-slate-400">
              Generate fresh questions directly from the live MongoDB Periodic
              Table dataset.
            </p>
          </div>

          <div>
            <div className="mb-2 text-xs font-bold text-slate-300">
              1. Choose Topic
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {TOPICS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTopic(t.id)}
                  className={`rounded-2xl border p-3 text-left transition ${
                    topic === t.id
                      ? "border-emerald-400/70 bg-emerald-500/15"
                      : "border-slate-800 bg-[#080c14] hover:border-slate-700"
                  }`}
                >
                  <div className="text-xs font-extrabold text-white">
                    {t.label}
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-400">
                    {t.desc}
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <div className="mb-2 text-xs font-bold text-slate-300">
                2. Element Range
              </div>
              <select
                value={scope}
                onChange={(e) => setScope(e.target.value as QuizScope)}
                className="w-full rounded-xl border border-slate-800 bg-[#080c14] px-3 py-2.5 text-xs font-semibold text-white"
              >
                {SCOPES.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="mb-2 text-xs font-bold text-slate-300">
                3. Question Count
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {[5, 10, 15, 20].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setCount(n)}
                    className={`rounded-xl border py-2 text-xs font-extrabold transition ${
                      count === n
                        ? "border-sky-400 bg-sky-500/20 text-sky-200"
                        : "border-slate-800 bg-[#080c14] text-slate-400 hover:text-white"
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {weakCount >= 4 && (
            <label className="flex items-center gap-2.5 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
              <input
                type="checkbox"
                checked={focusWeak}
                onChange={(e) => setFocusWeak(e.target.checked)}
                className="h-4 w-4 accent-amber-400"
              />
              <span>
                Focus on my <strong>{weakCount} weak elements</strong> from
                previous quizzes
              </span>
            </label>
          )}

          <button
            type="button"
            disabled={generating}
            onClick={() => void startQuiz()}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-500 to-sky-500 py-3.5 text-xs font-black text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:brightness-110 disabled:opacity-60"
          >
            {generating ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Shuffle className="h-4 w-4" />
            )}
            {generating ? "Generating Quiz..." : "Generate & Start Random Quiz"}
          </button>
        </section>

        {/* Recent History */}
        <section className="space-y-3 rounded-3xl border border-slate-800 bg-[#0e1422] p-5 lg:col-span-4">
          <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-300">
            Recent Quiz History
          </h2>
          {history.length === 0 ? (
            <div className="rounded-2xl border border-slate-800 bg-[#080c14] p-6 text-center text-xs text-slate-400">
              Complete your first random quiz to track your scores and weak
              elements here!
            </div>
          ) : (
            <div className="space-y-2">
              {history.slice(0, 8).map((att) => (
                <div
                  key={att.id}
                  className="flex items-center justify-between gap-2 rounded-2xl border border-slate-800 bg-[#080c14] px-3.5 py-2.5 text-xs"
                >
                  <div className="min-w-0">
                    <div className="truncate font-bold capitalize text-white">
                      {att.topic.replace("_", " ")} · {att.scope}
                    </div>
                    <div className="text-[10px] text-slate-500">
                      {new Date(att.createdAt).toLocaleDateString()} ·{" "}
                      {att.durationSec}s
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <div className="font-mono font-extrabold text-emerald-300">
                      {att.correctCount}/{att.totalQuestions} ({att.accuracy}%)
                    </div>
                    <div className="text-[10px] font-bold text-amber-300">
                      +{att.xpEarned} XP
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
