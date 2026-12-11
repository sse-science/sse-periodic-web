"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Database,
  ExternalLink,
  Loader2,
  Lock,
  LogIn,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Shield,
  Trash2,
} from "lucide-react";
import { CATEGORIES, CATEGORY_MAP } from "@/lib/quantum";
import { useScienceAuth } from "@/components/AuthProvider";
import type {
  ElementCategory,
  ElementPhase,
  ElementRecord,
  MnemonicRecord,
} from "@/lib/types";

export function AdminDashboardClient() {
  const sp = useSearchParams();
  const initialEditZ = Number(sp.get("edit")) || 1;
  const { auth, loading: authLoading } = useScienceAuth();

  const [tab, setTab] = useState<"elements" | "mnemonics">("elements");
  const [elements, setElements] = useState<ElementRecord[]>([]);
  const [mnemonics, setMnemonics] = useState<MnemonicRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [mongoConfigured, setMongoConfigured] = useState(true);

  const [search, setSearch] = useState("");
  const [selectedZ, setSelectedZ] = useState<number>(
    initialEditZ >= 1 && initialEditZ <= 118 ? initialEditZ : 1
  );
  const [draft, setDraft] = useState<ElementRecord | null>(null);

  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Mnemonic editor state
  const [editingMnemonicSlug, setEditingMnemonicSlug] = useState<string | null>(
    null
  );
  const [mTitle, setMTitle] = useState("");
  const [mSubtitle, setMSubtitle] = useState("");
  const [mGroupTag, setMGroupTag] =
    useState<MnemonicRecord["groupTag"]>("s-block");
  const [mColor, setMColor] = useState("#3aefb6");
  const [mHinglish, setMHinglish] = useState("");
  const [mEnglish, setMEnglish] = useState("");
  const [mTip, setMTip] = useState("");
  const [mPartsText, setMPartsText] = useState("1:H:Ha:Highly\n3:Li:Li:Likely");

  const flash = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3500);
  };

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [elRes, mnRes] = await Promise.all([
        fetch("/api/admin/elements", { cache: "no-store", credentials: "include" }),
        fetch("/api/admin/mnemonics", { cache: "no-store", credentials: "include" }),
      ]);
      if (elRes.ok) {
        const j = await elRes.json();
        const list = (j.elements || []) as ElementRecord[];
        setElements(list);
        setMongoConfigured(Boolean(j.mongoConfigured));
      } else {
        const j = await elRes.json().catch(() => ({}));
        setError(j.error || "Forbidden.");
      }
      if (mnRes.ok) {
        const j = await mnRes.json();
        setMnemonics((j.mnemonics || []) as MnemonicRecord[]);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (auth?.isAdmin) {
      void loadAll();
    }
  }, [auth?.isAdmin, loadAll]);

  useEffect(() => {
    const found = elements.find((e) => e.z === selectedZ);
    if (found) setDraft({ ...found });
  }, [elements, selectedZ]);

  const filteredElements = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return elements;
    return elements.filter(
      (e) =>
        String(e.z) === q ||
        e.symbol.toLowerCase().includes(q) ||
        e.name.toLowerCase().includes(q) ||
        e.category.toLowerCase().includes(q)
    );
  }, [elements, search]);

  async function handleSaveElement(e: React.FormEvent) {
    e.preventDefault();
    if (!draft) return;
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/elements", {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          z: draft.z,
          name: draft.name,
          symbol: draft.symbol,
          mass: draft.mass,
          category: draft.category,
          phase: draft.phase,
          meltK: draft.meltK,
          boilK: draft.boilK,
          density: draft.density,
          en: draft.en,
          ie: draft.ie,
          radius: draft.radius,
          ox: draft.ox,
          discoveredBy: draft.discoveredBy,
          year: draft.year,
          whereDiscovered: draft.whereDiscovered,
          foundIn: draft.foundIn,
          etymology: draft.etymology,
          appearance: draft.appearance,
          uses: draft.uses,
          fact: draft.fact,
          exceptionNote: draft.exceptionNote ?? null,
        }),
      });
      const j = await res.json();
      if (!res.ok) {
        setError(j.error || "Could not save element.");
        return;
      }
      if (j.element) {
        setElements((prev) =>
          prev.map((x) => (x.z === j.element.z ? j.element : x))
        );
      }
      flash(`Saved changes to ${draft.name} (${draft.symbol}) in MongoDB!`);
    } finally {
      setSaving(false);
    }
  }

  async function handleResetElement() {
    if (!draft) return;
    if (
      !confirm(
        `Reset ${draft.name} (Z=${draft.z}) back to its built-in default dataset values?`
      )
    ) {
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/elements", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "reset_element", z: draft.z }),
      });
      const j = await res.json();
      if (!res.ok) {
        setError(j.error || "Could not reset element.");
        return;
      }
      if (j.element) {
        setElements((prev) =>
          prev.map((x) => (x.z === j.element.z ? j.element : x))
        );
      }
      flash(`Reset ${draft.name} (Z=${draft.z}) to default.`);
    } finally {
      setSaving(false);
    }
  }

  async function handleSeedMissing() {
    setSeeding(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/elements", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "seed_missing" }),
      });
      const j = await res.json();
      if (!res.ok) {
        setError(j.error || "Seed failed.");
        return;
      }
      flash(
        `MongoDB synced cleanly (${j.seededCount || 0} missing elements inserted; existing admin edits preserved).`
      );
      await loadAll();
    } finally {
      setSeeding(false);
    }
  }

  function startEditMnemonic(m: MnemonicRecord) {
    setEditingMnemonicSlug(m.slug);
    setMTitle(m.title);
    setMSubtitle(m.subtitle);
    setMGroupTag(m.groupTag);
    setMColor(m.color);
    setMHinglish(m.hinglishPhrase);
    setMEnglish(m.englishPhrase);
    setMTip(m.tip);
    setMPartsText(
      m.parts
        .map((p) => `${p.z}:${p.symbol}:${p.cue}${p.englishCue ? `:${p.englishCue}` : ""}`)
        .join("\n")
    );
  }

  function startNewMnemonic() {
    setEditingMnemonicSlug(null);
    setMTitle("");
    setMSubtitle("");
    setMGroupTag("s-block");
    setMColor("#3aefb6");
    setMHinglish("");
    setMEnglish("");
    setMTip("");
    setMPartsText("1:H:Ha:Highly\n3:Li:Li:Likely");
  }

  async function saveMnemonic(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const parts = mPartsText
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line) => {
          const [zStr, symbol, cue, englishCue] = line.split(":");
          return {
            z: Number(zStr),
            symbol: (symbol || "").trim(),
            cue: (cue || "").trim(),
            ...(englishCue ? { englishCue: englishCue.trim() } : {}),
          };
        })
        .filter((p) => Number.isFinite(p.z) && p.z >= 1 && p.z <= 118 && p.symbol && p.cue);

      if (parts.length === 0) {
        setError("Add at least one valid element line in format Z:Symbol:Cue (e.g. 1:H:Ha).");
        return;
      }

      const res = await fetch("/api/admin/mnemonics", {
        method: editingMnemonicSlug ? "PATCH" : "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(editingMnemonicSlug ? { slug: editingMnemonicSlug } : {}),
          title: mTitle.trim(),
          subtitle: mSubtitle.trim(),
          groupTag: mGroupTag,
          color: mColor,
          hinglishPhrase: mHinglish.trim(),
          englishPhrase: mEnglish.trim(),
          tip: mTip.trim(),
          parts,
        }),
      });
      const j = await res.json();
      if (!res.ok) {
        setError(j.error || "Could not save mnemonic.");
        return;
      }
      flash(editingMnemonicSlug ? "Updated mnemonic in MongoDB!" : "Created new mnemonic!");
      startNewMnemonic();
      await loadAll();
    } finally {
      setSaving(false);
    }
  }

  async function deleteMnemonic(slug: string) {
    if (!confirm(`Delete mnemonic "${slug}"?`)) return;
    const res = await fetch(
      `/api/admin/mnemonics?slug=${encodeURIComponent(slug)}`,
      { method: "DELETE", credentials: "include" }
    );
    if (res.ok) {
      flash(`Deleted mnemonic "${slug}".`);
      await loadAll();
    }
  }

  if (authLoading) {
    return (
      <div className="py-20 text-center text-xs text-slate-400">
        Verifying admin session...
      </div>
    );
  }

  if (!auth?.loggedIn) {
    return (
      <div className="mx-auto mt-12 max-w-md rounded-3xl border border-slate-800 bg-[#0e1422] p-8 text-center">
        <Shield className="mx-auto mb-3 h-10 w-10 text-amber-400" />
        <h1 className="text-xl font-black text-white">Admin Sign-In Required</h1>
        <p className="mt-2 text-xs text-slate-400">
          Sign in with an authorised SSE Admin account to edit seeded element
          records and mnemonics in MongoDB.
        </p>
        <Link
          href="/sign-in?next=/admin"
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-xs font-extrabold text-slate-950"
        >
          <LogIn className="h-4 w-4" />
          Sign In with SSE Accounts
        </Link>
      </div>
    );
  }

  if (!auth.isAdmin) {
    return (
      <div className="mx-auto mt-12 max-w-md rounded-3xl border border-rose-500/35 bg-[#0e1422] p-8 text-center">
        <Lock className="mx-auto mb-3 h-10 w-10 text-rose-400" />
        <h1 className="text-xl font-black text-white">Admin Access Required</h1>
        <p className="mt-2 text-xs text-slate-400">
          Your account ({auth.user?.email}) does not hold an SSE Admin / Head
          role. Assign the Admin role in SSE Accounts or add your email/username
          to <code>ADMIN_EMAILS</code> / <code>ADMIN_USERNAMES</code>.
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      {/* Header */}
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-slate-800 bg-[#0e1422] p-5">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/35 bg-amber-500/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-300">
            <Database className="h-3 w-3" />
            MongoDB Seeded Science Admin
          </div>
          <h1 className="mt-1 text-xl font-black text-white sm:text-2xl">
            Elements &amp; Mnemonics Database Manager
          </h1>
          <p className="mt-0.5 text-xs text-slate-400">
            All 118 elements &amp; 14 mnemonic groups auto-seed into MongoDB.
            Changes you save here go live immediately across the Periodic Table,
            /elements pages, and Random Quizzes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-slate-800 bg-[#080c14] p-1">
            <button
              type="button"
              onClick={() => setTab("elements")}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                tab === "elements"
                  ? "bg-emerald-500/20 text-emerald-200"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              Elements ({elements.length})
            </button>
            <button
              type="button"
              onClick={() => setTab("mnemonics")}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                tab === "mnemonics"
                  ? "bg-emerald-500/20 text-emerald-200"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              Mnemonics ({mnemonics.length})
            </button>
          </div>

          <button
            type="button"
            disabled={seeding || !mongoConfigured}
            onClick={() => void handleSeedMissing()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-bold text-slate-200 hover:border-emerald-400 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${seeding ? "animate-spin" : ""}`} />
            Sync Seed DB
          </button>
        </div>
      </section>

      {!mongoConfigured && (
        <div className="flex items-start gap-2 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-3.5 text-xs text-amber-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
          <span>
            <code>MONGODB_URI</code> is not set yet. The app is currently
            running in read-only seed fallback mode — add{" "}
            <code>MONGODB_URI</code> in Vercel Environment Variables to enable
            persistent Admin edits and user quiz history.
          </span>
        </div>
      )}

      {toast && (
        <div className="flex items-center gap-2 rounded-2xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-3 text-xs font-bold text-emerald-200">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
          <span>{toast}</span>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 rounded-2xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs text-rose-300">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="py-16 text-center text-xs text-slate-400">
          Loading MongoDB records...
        </div>
      ) : tab === "elements" ? (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Left Picker List */}
          <aside className="flex max-h-[75vh] flex-col rounded-3xl border border-slate-800 bg-[#0e1422] p-4 lg:col-span-4">
            <div className="relative mb-3">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-500" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter by Z, symbol, name..."
                className="w-full rounded-xl border border-slate-800 bg-[#080c14] py-2 pl-8 pr-3 text-xs text-white focus:border-emerald-400 focus:outline-none"
              />
            </div>

            <div className="flex-1 space-y-1 overflow-y-auto pr-1">
              {filteredElements.map((el) => {
                const active = el.z === selectedZ;
                const col = CATEGORY_MAP[el.category].color;
                return (
                  <button
                    key={el.z}
                    type="button"
                    onClick={() => setSelectedZ(el.z)}
                    className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs transition ${
                      active
                        ? "border-emerald-400/60 bg-emerald-500/15 text-white"
                        : "border-transparent bg-[#080c14]/70 text-slate-300 hover:border-slate-700"
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border text-[11px] font-black"
                        style={{ borderColor: col, color: col }}
                      >
                        {el.symbol}
                      </span>
                      <div className="min-w-0">
                        <div className="truncate font-bold">{el.name}</div>
                        <div className="font-mono text-[10px] text-slate-500">
                          Z = {el.z} · {el.mass}
                        </div>
                      </div>
                    </div>
                    {el.updatedBy && el.updatedBy !== "system-seed" && (
                      <span className="shrink-0 rounded bg-amber-500/20 px-1.5 py-0.5 text-[9px] font-bold text-amber-300">
                        Edited
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Right Element Editor Form */}
          <section className="rounded-3xl border border-slate-800 bg-[#0e1422] p-5 lg:col-span-8">
            {draft && (
              <form onSubmit={handleSaveElement} className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
                  <div>
                    <h2 className="text-lg font-black text-white">
                      Editing #{draft.z} {draft.name} ({draft.symbol})
                    </h2>
                    <p className="text-[11px] text-slate-400">
                      Last updated by: {draft.updatedBy || "system-seed"}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Link
                      href={`/elements/${draft.symbol}`}
                      target="_blank"
                      className="inline-flex items-center gap-1 rounded-xl border border-slate-700 px-3 py-1.5 text-xs font-bold text-sky-300 hover:border-sky-400"
                    >
                      View Page
                      <ExternalLink className="h-3 w-3" />
                    </Link>
                    <button
                      type="button"
                      disabled={saving || !mongoConfigured}
                      onClick={() => void handleResetElement()}
                      className="inline-flex items-center gap-1 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-1.5 text-xs font-bold text-rose-300 hover:bg-rose-500/20 disabled:opacity-50"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Reset Default
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-slate-400">
                      Element Name
                    </label>
                    <input
                      required
                      value={draft.name}
                      onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                      className="w-full rounded-xl border border-slate-800 bg-[#080c14] px-3 py-2 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-slate-400">
                      Symbol
                    </label>
                    <input
                      required
                      maxLength={4}
                      value={draft.symbol}
                      onChange={(e) => setDraft({ ...draft, symbol: e.target.value })}
                      className="w-full rounded-xl border border-slate-800 bg-[#080c14] px-3 py-2 font-mono text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-slate-400">
                      Atomic Mass
                    </label>
                    <input
                      required
                      value={draft.mass}
                      onChange={(e) => setDraft({ ...draft, mass: e.target.value })}
                      className="w-full rounded-xl border border-slate-800 bg-[#080c14] px-3 py-2 font-mono text-xs text-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-slate-400">
                      Category
                    </label>
                    <select
                      value={draft.category}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          category: e.target.value as ElementCategory,
                        })
                      }
                      className="w-full rounded-xl border border-slate-800 bg-[#080c14] px-3 py-2 text-xs text-white"
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-slate-400">
                      Standard Phase (298 K)
                    </label>
                    <select
                      value={draft.phase}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          phase: e.target.value as ElementPhase,
                        })
                      }
                      className="w-full rounded-xl border border-slate-800 bg-[#080c14] px-3 py-2 text-xs text-white"
                    >
                      <option value="Solid">Solid</option>
                      <option value="Liquid">Liquid</option>
                      <option value="Gas">Gas</option>
                      <option value="Unknown">Unknown / Synthetic</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-slate-400">
                      Oxidation States
                    </label>
                    <input
                      value={draft.ox}
                      onChange={(e) => setDraft({ ...draft, ox: e.target.value })}
                      className="w-full rounded-xl border border-slate-800 bg-[#080c14] px-3 py-2 font-mono text-xs text-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-slate-400">
                      Melt (K)
                    </label>
                    <input
                      type="number"
                      step="any"
                      value={draft.meltK ?? ""}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          meltK: e.target.value === "" ? null : Number(e.target.value),
                        })
                      }
                      className="w-full rounded-xl border border-slate-800 bg-[#080c14] px-3 py-2 font-mono text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-slate-400">
                      Boil (K)
                    </label>
                    <input
                      type="number"
                      step="any"
                      value={draft.boilK ?? ""}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          boilK: e.target.value === "" ? null : Number(e.target.value),
                        })
                      }
                      className="w-full rounded-xl border border-slate-800 bg-[#080c14] px-3 py-2 font-mono text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-slate-400">
                      EN (Pauling)
                    </label>
                    <input
                      type="number"
                      step="any"
                      value={draft.en ?? ""}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          en: e.target.value === "" ? null : Number(e.target.value),
                        })
                      }
                      className="w-full rounded-xl border border-slate-800 bg-[#080c14] px-3 py-2 font-mono text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-slate-400">
                      1st IE (kJ)
                    </label>
                    <input
                      type="number"
                      step="any"
                      value={draft.ie ?? ""}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          ie: e.target.value === "" ? null : Number(e.target.value),
                        })
                      }
                      className="w-full rounded-xl border border-slate-800 bg-[#080c14] px-3 py-2 font-mono text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-slate-400">
                      Radius (pm)
                    </label>
                    <input
                      type="number"
                      step="any"
                      value={draft.radius ?? ""}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          radius: e.target.value === "" ? null : Number(e.target.value),
                        })
                      }
                      className="w-full rounded-xl border border-slate-800 bg-[#080c14] px-3 py-2 font-mono text-xs text-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-slate-400">
                      Discovered By
                    </label>
                    <input
                      value={draft.discoveredBy}
                      onChange={(e) =>
                        setDraft({ ...draft, discoveredBy: e.target.value })
                      }
                      className="w-full rounded-xl border border-slate-800 bg-[#080c14] px-3 py-2 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-slate-400">
                      Discovery Year
                    </label>
                    <input
                      value={draft.year}
                      onChange={(e) => setDraft({ ...draft, year: e.target.value })}
                      className="w-full rounded-xl border border-slate-800 bg-[#080c14] px-3 py-2 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-slate-400">
                      Where Discovered
                    </label>
                    <input
                      value={draft.whereDiscovered}
                      onChange={(e) =>
                        setDraft({ ...draft, whereDiscovered: e.target.value })
                      }
                      className="w-full rounded-xl border border-slate-800 bg-[#080c14] px-3 py-2 text-xs text-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-slate-400">
                      Density
                    </label>
                    <input
                      value={draft.density}
                      onChange={(e) =>
                        setDraft({ ...draft, density: e.target.value })
                      }
                      className="w-full rounded-xl border border-slate-800 bg-[#080c14] px-3 py-2 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-slate-400">
                      Appearance
                    </label>
                    <input
                      value={draft.appearance}
                      onChange={(e) =>
                        setDraft({ ...draft, appearance: e.target.value })
                      }
                      className="w-full rounded-xl border border-slate-800 bg-[#080c14] px-3 py-2 text-xs text-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-bold text-slate-400">
                    Where Found in Nature / Ores
                  </label>
                  <textarea
                    rows={2}
                    value={draft.foundIn}
                    onChange={(e) => setDraft({ ...draft, foundIn: e.target.value })}
                    className="w-full rounded-xl border border-slate-800 bg-[#080c14] px-3 py-2 text-xs text-white"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-bold text-slate-400">
                    Name Origin (Etymology)
                  </label>
                  <input
                    value={draft.etymology}
                    onChange={(e) =>
                      setDraft({ ...draft, etymology: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-800 bg-[#080c14] px-3 py-2 text-xs text-white"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-bold text-slate-400">
                    Uses (comma-separated)
                  </label>
                  <textarea
                    rows={2}
                    value={draft.uses}
                    onChange={(e) => setDraft({ ...draft, uses: e.target.value })}
                    className="w-full rounded-xl border border-slate-800 bg-[#080c14] px-3 py-2 text-xs text-white"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-bold text-slate-400">
                    Science Highlight / Fact
                  </label>
                  <textarea
                    rows={2}
                    value={draft.fact}
                    onChange={(e) => setDraft({ ...draft, fact: e.target.value })}
                    className="w-full rounded-xl border border-slate-800 bg-[#080c14] px-3 py-2 text-xs text-white"
                  />
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    type="submit"
                    disabled={saving || !mongoConfigured}
                    className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-sky-500 px-6 py-2.5 text-xs font-black text-slate-950 shadow-lg shadow-emerald-500/20 disabled:opacity-50"
                  >
                    {saving ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Save className="h-4 w-4" />
                    )}
                    {saving ? "Saving..." : "Save Element to MongoDB"}
                  </button>
                </div>
              </form>
            )}
          </section>
        </div>
      ) : (
        /* TAB 2: MNEMONICS MANAGER */
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <aside className="space-y-2 rounded-3xl border border-slate-800 bg-[#0e1422] p-4 lg:col-span-5">
            <div className="flex items-center justify-between pb-2">
              <h2 className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-slate-300">
                <BookOpen className="h-4 w-4 text-emerald-400" />
                Seeded &amp; Custom Mnemonics
              </h2>
              <button
                type="button"
                onClick={startNewMnemonic}
                className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/20 px-2.5 py-1 text-[11px] font-bold text-emerald-300"
              >
                <Plus className="h-3.5 w-3.5" /> New
              </button>
            </div>
            <div className="max-h-[65vh] space-y-2 overflow-y-auto pr-1">
              {mnemonics.map((m) => (
                <div
                  key={m.slug}
                  className="flex items-center justify-between gap-2 rounded-2xl border border-slate-800 bg-[#080c14] p-3 text-xs"
                >
                  <button
                    type="button"
                    onClick={() => startEditMnemonic(m)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <div className="truncate font-bold text-white">{m.title}</div>
                    <div className="truncate text-[10px] text-slate-400">
                      {m.hinglishPhrase}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => void deleteMnemonic(m.slug)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/15 hover:text-rose-300"
                    title="Delete mnemonic"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </aside>

          <section className="rounded-3xl border border-slate-800 bg-[#0e1422] p-5 lg:col-span-7">
            <form onSubmit={saveMnemonic} className="space-y-3.5">
              <h2 className="text-base font-black text-white">
                {editingMnemonicSlug
                  ? `Edit Mnemonic · ${editingMnemonicSlug}`
                  : "Create New Mnemonic Group"}
              </h2>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-slate-400">
                    Title *
                  </label>
                  <input
                    required
                    value={mTitle}
                    onChange={(e) => setMTitle(e.target.value)}
                    placeholder="e.g. Group 1 — Alkali Metals"
                    className="w-full rounded-xl border border-slate-800 bg-[#080c14] px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-slate-400">
                    Block / Category
                  </label>
                  <select
                    value={mGroupTag}
                    onChange={(e) =>
                      setMGroupTag(e.target.value as MnemonicRecord["groupTag"])
                    }
                    className="w-full rounded-xl border border-slate-800 bg-[#080c14] px-3 py-2 text-xs text-white"
                  >
                    <option value="s-block">s-Block</option>
                    <option value="p-block">p-Block</option>
                    <option value="d-block">d-Block</option>
                    <option value="f-block">f-Block</option>
                    <option value="exceptions">Aufbau Exceptions</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-[11px] font-bold text-slate-400">
                    Subtitle
                  </label>
                  <input
                    value={mSubtitle}
                    onChange={(e) => setMSubtitle(e.target.value)}
                    className="w-full rounded-xl border border-slate-800 bg-[#080c14] px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-slate-400">
                    Accent Color
                  </label>
                  <input
                    type="color"
                    value={mColor}
                    onChange={(e) => setMColor(e.target.value)}
                    className="h-9 w-full rounded-xl border border-slate-800 bg-[#080c14] p-1"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-bold text-slate-400">
                  Hinglish Phrase *
                </label>
                <input
                  required
                  value={mHinglish}
                  onChange={(e) => setMHinglish(e.target.value)}
                  className="w-full rounded-xl border border-slate-800 bg-[#080c14] px-3 py-2 text-xs text-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-bold text-slate-400">
                  English Phrase *
                </label>
                <input
                  required
                  value={mEnglish}
                  onChange={(e) => setMEnglish(e.target.value)}
                  className="w-full rounded-xl border border-slate-800 bg-[#080c14] px-3 py-2 text-xs text-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-bold text-slate-400">
                  Exam Tip
                </label>
                <textarea
                  rows={2}
                  value={mTip}
                  onChange={(e) => setMTip(e.target.value)}
                  className="w-full rounded-xl border border-slate-800 bg-[#080c14] px-3 py-2 text-xs text-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-bold text-slate-400">
                  Element Breakdown (one per line: Z:Symbol:HinglishCue:EnglishCue)
                </label>
                <textarea
                  rows={6}
                  value={mPartsText}
                  onChange={(e) => setMPartsText(e.target.value)}
                  className="w-full rounded-xl border border-slate-800 bg-[#080c14] px-3 py-2 font-mono text-xs text-white"
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={saving || !mongoConfigured}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-sky-500 px-5 py-2.5 text-xs font-black text-slate-950 disabled:opacity-50"
                >
                  <Save className="h-4 w-4" />
                  {editingMnemonicSlug ? "Update Mnemonic" : "Create Mnemonic"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
