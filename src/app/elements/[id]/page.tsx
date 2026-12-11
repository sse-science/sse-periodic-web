import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Atom } from "lucide-react";
import { getElementByIdentifier, listAllElements } from "@/lib/elements-store";
import { findMnemonicsForElement } from "@/lib/mnemonics-store";
import { formatShorthandConfig } from "@/lib/quantum";
import { ElementDetailClient } from "@/components/ElementDetailClient";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const el = await getElementByIdentifier(id);
  if (!el) {
    return { title: `Element Not Found — SSE Science` };
  }
  const cfg = formatShorthandConfig(el);
  return {
    title: `${el.name} (${el.symbol}, Z=${el.z}) — Subshells, Quantum Numbers & Discovery | SSE Science`,
    description: `${el.name} (${el.symbol}) atomic number ${el.z}, configuration ${cfg}, discovered in ${el.whereDiscovered} (${el.year}). Explore orbital filling, quantum numbers (n, l, ml, ms), and uses.`,
  };
}

export default async function ElementDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const element = await getElementByIdentifier(id);

  if (!element) {
    return (
      <div className="mx-auto mt-16 max-w-md rounded-3xl border border-slate-800 bg-[#0e1422] p-8 text-center shadow-2xl">
        <Atom className="mx-auto mb-3 h-10 w-10 text-rose-400" />
        <h1 className="text-xl font-extrabold text-white">Element Not Found</h1>
        <p className="mt-2 text-xs text-slate-400">
          No element matched <code className="text-slate-200">{id}</code>. Try an
          atomic number (1–118) or chemical symbol like{" "}
          <code className="text-emerald-300">/elements/Fe</code> or{" "}
          <code className="text-emerald-300">/elements/26</code>.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2.5 text-xs font-extrabold text-slate-950"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Periodic Table
        </Link>
      </div>
    );
  }

  const [allElements, mnemonics] = await Promise.all([
    listAllElements(),
    findMnemonicsForElement(element.z),
  ]);

  const prev = allElements.find((e) => e.z === element.z - 1) ?? null;
  const next = allElements.find((e) => e.z === element.z + 1) ?? null;
  const related = allElements
    .filter((e) =>
      element.group
        ? e.group === element.group && e.z !== element.z
        : e.row === element.row && e.z !== element.z
    )
    .map((e) => ({ z: e.z, symbol: e.symbol, name: e.name }));

  return (
    <ElementDetailClient
      element={element}
      prevElement={
        prev ? { z: prev.z, symbol: prev.symbol, name: prev.name } : null
      }
      nextElement={
        next ? { z: next.z, symbol: next.symbol, name: next.name } : null
      }
      relatedElements={related}
      mnemonics={mnemonics}
    />
  );
}
