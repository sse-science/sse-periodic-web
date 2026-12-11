import { NextResponse } from "next/server";
import { getDb, isMongoConfigured } from "@/lib/mongodb";
import { listAllElements } from "@/lib/elements-store";
import { listAllMnemonics } from "@/lib/mnemonics-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  if (!isMongoConfigured()) {
    return NextResponse.json(
      {
        ok: true,
        service: "SSE Science",
        version: "1.0.0",
        database: "seed_fallback_mode",
        elementsCount: 118,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  }
  try {
    const db = await getDb();
    await db.command({ ping: 1 });
    const [elements, mnemonics] = await Promise.all([
      listAllElements(),
      listAllMnemonics(),
    ]);
    return NextResponse.json(
      {
        ok: true,
        service: "SSE Science",
        version: "1.0.0",
        database: "connected",
        elementsCount: elements.length,
        mnemonicsCount: mnemonics.length,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        service: "SSE Science",
        database: "error",
        error: err instanceof Error ? err.message : "Database error",
      },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    );
  }
}
