import { Suspense } from "react";
import { listAllElements } from "@/lib/elements-store";
import { CompareClient } from "@/components/CompareClient";

export const dynamic = "force-dynamic";

export default async function ComparePage() {
  const elements = await listAllElements();
  return (
    <Suspense
      fallback={
        <div className="py-16 text-center text-xs text-slate-400">
          Loading comparator...
        </div>
      }
    >
      <CompareClient elements={elements} />
    </Suspense>
  );
}
