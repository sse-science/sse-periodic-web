import { NextResponse } from "next/server";
import { listAllMnemonics } from "@/lib/mnemonics-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const mnemonics = await listAllMnemonics();
  return NextResponse.json(
    { mnemonics, count: mnemonics.length },
    {
      status: 200,
      headers: {
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
      },
    }
  );
}
