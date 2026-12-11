"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Atom,
  BookOpen,
  GitCompare,
  LogIn,
  LogOut,
  Menu,
  Shield,
  Sparkles,
  Trophy,
  X,
} from "lucide-react";
import { useScienceAuth } from "@/components/AuthProvider";
import { AppLauncher } from "@/components/AppLauncher";

const NAV_ITEMS = [
  { href: "/", label: "Periodic Table", icon: Atom, exact: true },
  { href: "/mnemonics", label: "Mnemonics", icon: BookOpen, exact: false },
  { href: "/quiz", label: "Quiz Arena", icon: Trophy, exact: false },
  { href: "/compare", label: "Compare", icon: GitCompare, exact: false },
];

export function TopNav() {
  const pathname = usePathname();
  const { auth, loading, logout } = useScienceAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const user = auth?.user ?? null;
  const isAdmin = Boolean(auth?.isAdmin);
  const learnedCount = auth?.progress?.learnedZs?.length ?? 0;
  const totalXp = auth?.progress?.totalXp ?? 0;

  return (
    <header className="sticky top-0 z-50 border-b border-slate-800/80 bg-[#090d14]/88 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-[1620px] items-center justify-between gap-3 px-3 sm:px-5">
        {/* Brand */}
        <Link href="/" className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-sky-500 text-xs font-black text-slate-950 shadow-[0_0_20px_rgba(58,239,182,0.35)]">
            SSE
          </div>
          <div className="min-w-0 leading-tight">
            <div className="truncate text-sm font-extrabold tracking-tight text-white">
              SSE Science
            </div>
            <div className="hidden truncate text-[11px] text-slate-400 sm:block">
              Periodic Table · Quantum Lab · Quizzes
            </div>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-1 md:flex">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = item.exact
              ? pathname === item.href || pathname.startsWith("/elements")
              : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition ${
                  active
                    ? "border-emerald-400/45 bg-emerald-500/15 text-emerald-300"
                    : "border-transparent text-slate-300 hover:bg-slate-800/70 hover:text-white"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </Link>
            );
          })}
          {isAdmin && (
            <Link
              href="/admin"
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition ${
                pathname.startsWith("/admin")
                  ? "border-amber-400/50 bg-amber-500/15 text-amber-300"
                  : "border-transparent text-amber-300/80 hover:bg-amber-500/10 hover:text-amber-200"
              }`}
            >
              <Shield className="h-3.5 w-3.5" />
              Admin DB
            </Link>
          )}
        </nav>

        {/* Right Controls */}
        <div className="flex shrink-0 items-center gap-2">
          <AppLauncher />

          {loading ? (
            <div className="h-9 w-24 animate-pulse rounded-xl bg-slate-800/70" />
          ) : user ? (
            <div className="flex items-center gap-2">
              <div className="hidden items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/80 px-2.5 py-1.5 lg:flex">
                <Sparkles className="h-3.5 w-3.5 text-amber-400" />
                <span className="font-mono text-[11px] font-bold text-amber-300">
                  {totalXp} XP
                </span>
                <span className="text-slate-600">·</span>
                <span className="text-[11px] font-semibold text-emerald-300">
                  {learnedCount}/118
                </span>
              </div>

              <div className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/90 py-1 pl-1.5 pr-2">
                {user.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={user.image}
                    alt={user.name}
                    className="h-7 w-7 rounded-lg object-cover"
                  />
                ) : (
                  <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500/20 text-[11px] font-extrabold text-emerald-300">
                    {user.name.slice(0, 2).toUpperCase()}
                  </div>
                )}
                <div className="hidden max-w-[110px] leading-tight sm:block">
                  <div className="truncate text-[11px] font-bold text-white">
                    {user.name}
                  </div>
                  <div className="truncate text-[9px] font-semibold uppercase text-slate-400">
                    {isAdmin ? "Admin" : user.sseRole}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void logout()}
                  title="Sign out"
                  className="rounded-lg p-1 text-slate-400 transition hover:bg-rose-500/15 hover:text-rose-300"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ) : (
            <Link
              href={`/sign-in?next=${encodeURIComponent(pathname || "/")}`}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-sky-500 px-3.5 py-2 text-xs font-extrabold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:brightness-110"
            >
              <LogIn className="h-3.5 w-3.5" />
              <span>Sign In</span>
            </Link>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle Menu"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-800 bg-slate-900 text-slate-200 md:hidden"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Nav Drawer */}
      {mobileOpen && (
        <div className="border-t border-slate-800 bg-[#0c111b] px-4 py-3 md:hidden">
          <div className="flex flex-col gap-1.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = item.exact
                ? pathname === item.href || pathname.startsWith("/elements")
                : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-bold ${
                    active
                      ? "border-emerald-400/45 bg-emerald-500/15 text-emerald-300"
                      : "border-transparent text-slate-300 hover:bg-slate-800/70"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
            {isAdmin && (
              <Link
                href="/admin"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2 rounded-xl border border-amber-500/35 bg-amber-500/10 px-3 py-2.5 text-xs font-bold text-amber-300"
              >
                <Shield className="h-4 w-4" />
                Admin Database Editor
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
