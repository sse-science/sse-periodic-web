"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  Atom,
  LogIn,
  ShieldCheck,
} from "lucide-react";

function SignInInner() {
  const sp = useSearchParams();
  const error = sp.get("error");
  const next = sp.get("next") || "/";

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md flex-col items-center justify-center py-8">
      <div className="w-full space-y-5 rounded-3xl border border-slate-800 bg-[#0e1422] p-7 text-center shadow-2xl">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400 to-sky-500 text-slate-950 shadow-[0_0_24px_rgba(58,239,182,0.35)]">
          <Atom className="h-7 w-7" />
        </div>

        <div className="space-y-1.5">
          <h1 className="text-2xl font-black text-white">
            Sign in to SSE Science
          </h1>
          <p className="text-xs leading-relaxed text-slate-400">
            Browse all 118 elements and mnemonics freely. Sign in with{" "}
            <strong className="text-slate-200">SSE Accounts</strong> to generate
            random quizzes, track learned elements &amp; XP, and access the
            Admin Elements Database.
          </p>
        </div>

        {error && (
          <div className="flex items-start gap-2 rounded-2xl border border-rose-500/40 bg-rose-500/10 p-3 text-left text-xs text-rose-300">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <a
          href={`/api/auth/sse/login?next=${encodeURIComponent(next)}`}
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-500 to-sky-500 py-3.5 text-xs font-black text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:brightness-110"
        >
          <LogIn className="h-4 w-4" />
          Continue with SSE Accounts
        </a>

        <div className="flex items-center justify-center gap-2 rounded-2xl border border-slate-800 bg-[#080c14] px-3 py-2.5 text-[11px] text-slate-400">
          <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400" />
          <span>OAuth 2.1 PKCE · Encrypted AES-256-GCM Session</span>
        </div>

        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-300 hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Periodic Table
        </Link>
      </div>
    </div>
  );
}

export default function SignInPage() {
  return (
    <Suspense
      fallback={
        <div className="py-20 text-center text-xs text-slate-400">
          Loading sign-in...
        </div>
      }
    >
      <SignInInner />
    </Suspense>
  );
}
