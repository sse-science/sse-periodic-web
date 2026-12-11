"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  ArrowUpRight,
  ExternalLink,
  LayoutGrid,
  Loader2,
  RefreshCw,
} from "lucide-react";

interface LauncherAppItem {
  id: string;
  name: string;
  href: string;
  domain: string;
  description: string;
  badge: string | null;
  icon: string | null;
  iconSvg: string | null;
  accent: string;
}

interface LauncherPayload {
  apps: LauncherAppItem[];
  totalCount: number;
  accountsUrl: string;
  directoryUrl: string;
}

function getInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) return `${words[0][0]}${words[1][0]}`.toUpperCase();
  return name.slice(0, 2).toUpperCase() || "APP";
}

function TileIcon({ app }: { app: LauncherAppItem }) {
  const [failed, setFailed] = useState(false);

  if (app.iconSvg) {
    return (
      <div
        className="flex h-10 w-10 items-center justify-center rounded-xl p-2 [&>svg]:h-full [&>svg]:w-full"
        style={{
          backgroundColor: `${app.accent}1f`,
          color: app.accent,
          border: `1px solid ${app.accent}44`,
        }}
        dangerouslySetInnerHTML={{ __html: app.iconSvg }}
      />
    );
  }
  if (app.icon && !failed) {
    return (
      <div
        className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-xl p-1.5"
        style={{
          backgroundColor: `${app.accent}18`,
          border: `1px solid ${app.accent}3a`,
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={app.icon}
          alt={app.name}
          onError={() => setFailed(true)}
          className="h-full w-full rounded-lg object-contain"
        />
      </div>
    );
  }
  return (
    <div
      className="flex h-10 w-10 items-center justify-center rounded-xl text-xs font-extrabold"
      style={{
        backgroundColor: `${app.accent}1f`,
        color: app.accent,
        border: `1px solid ${app.accent}44`,
      }}
    >
      {getInitials(app.name)}
    </div>
  );
}

export function AppLauncher() {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<LauncherPayload | null>(null);
  const [coords, setCoords] = useState<{
    top: number;
    left: number;
    width: number;
  } | null>(null);

  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const fetchedRef = useRef(false);

  const loadApps = useCallback(async (fresh = false) => {
    setLoading(true);
    try {
      const res = await fetch(
        fresh ? "/api/launcher-apps?fresh=1" : "/api/launcher-apps",
        fresh ? { cache: "no-store" } : undefined
      );
      if (res.ok) {
        const json = (await res.json()) as LauncherPayload;
        setData(json);
        fetchedRef.current = true;
      }
    } finally {
      setLoading(false);
    }
  }, []);

  const updatePos = useCallback(() => {
    const btn = triggerRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const width = Math.min(324, window.innerWidth - 24);
    const left = Math.max(
      12,
      Math.min(rect.right - width, window.innerWidth - width - 12)
    );
    setCoords({ top: rect.bottom + 8, left, width });
  }, []);

  useEffect(() => {
    if (!open) return;
    updatePos();
    if (!fetchedRef.current) void loadApps(false);

    const onDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (triggerRef.current?.contains(t) || panelRef.current?.contains(t)) return;
      setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", updatePos);
    window.addEventListener("scroll", updatePos, true);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", updatePos);
      window.removeEventListener("scroll", updatePos, true);
    };
  }, [open, updatePos, loadApps]);

  const currentHost =
    typeof window !== "undefined"
      ? window.location.hostname.replace(/^www\./i, "").toLowerCase()
      : "";
  const apps = data?.apps || [];

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Open SSE App Launcher"
        aria-expanded={open}
        title="SSE Apps"
        className={`inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border transition ${
          open
            ? "border-emerald-400/70 bg-emerald-500/15 text-emerald-300"
            : "border-slate-800 bg-slate-900/90 text-slate-300 hover:border-emerald-400/50 hover:text-white"
        }`}
      >
        <LayoutGrid className="h-4 w-4" />
      </button>

      {open &&
        coords &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={panelRef}
            style={{
              position: "fixed",
              top: coords.top,
              left: coords.left,
              width: coords.width,
            }}
            className="animate-popover-in z-[1200] overflow-hidden rounded-2xl border border-slate-700/80 bg-[#0d1320] text-slate-100 shadow-[0_24px_60px_rgba(0,0,0,0.8)]"
          >
            <div className="flex items-center justify-between border-b border-slate-800 px-3.5 py-2.5">
              <div className="flex items-center gap-2">
                <span className="text-xs font-extrabold text-white">SSE Apps</span>
                {data && (
                  <span className="rounded-md bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-emerald-300">
                    {apps.length}
                  </span>
                )}
              </div>
              <button
                type="button"
                disabled={loading}
                onClick={() => void loadApps(true)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-emerald-300 disabled:opacity-45"
                title="Refresh apps"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
                />
              </button>
            </div>

            <div className="p-3">
              {loading && apps.length === 0 ? (
                <div className="flex items-center justify-center gap-2 py-8 text-xs text-slate-400">
                  <Loader2 className="h-4 w-4 animate-spin text-emerald-400" />
                  Loading apps...
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-2">
                  {apps.map((app) => {
                    const isHere =
                      Boolean(currentHost) &&
                      app.domain.replace(/^www\./i, "").toLowerCase() ===
                        currentHost;
                    return (
                      <a
                        key={app.id}
                        href={app.href}
                        target={isHere ? undefined : "_blank"}
                        rel={isHere ? undefined : "noopener noreferrer"}
                        onClick={() => setOpen(false)}
                        className={`group flex flex-col items-center gap-1.5 rounded-xl border p-2.5 text-center transition ${
                          isHere
                            ? "border-emerald-400/50 bg-emerald-500/10"
                            : "border-transparent hover:border-slate-700 hover:bg-slate-900"
                        }`}
                      >
                        <TileIcon app={app} />
                        <span className="w-full truncate text-[11px] font-bold text-white group-hover:text-emerald-300">
                          {app.name}
                        </span>
                        {isHere ? (
                          <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[8px] font-extrabold uppercase text-emerald-300">
                            Here
                          </span>
                        ) : app.badge ? (
                          <span className="max-w-full truncate rounded bg-slate-950 px-1.5 py-0.5 text-[8px] font-bold uppercase text-slate-400">
                            {app.badge}
                          </span>
                        ) : null}
                      </a>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="border-t border-slate-800 bg-slate-950/70 p-2.5">
              <a
                href={data?.directoryUrl || "https://sse-account.vercel.app/apps"}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setOpen(false)}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900 py-2 text-xs font-bold text-white transition hover:border-emerald-400/60 hover:text-emerald-300"
              >
                <span>More Apps</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
              <div className="mt-1.5 flex justify-center">
                <a
                  href={data?.accountsUrl || "https://sse-account.vercel.app"}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setOpen(false)}
                  className="inline-flex items-center gap-1 text-[10px] text-slate-400 hover:text-emerald-300"
                >
                  <span>Powered by SSE Accounts</span>
                  <ExternalLink className="h-2.5 w-2.5" />
                </a>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
