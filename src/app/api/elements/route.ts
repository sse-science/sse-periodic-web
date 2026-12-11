import { NextResponse } from "next/server";
import { listAllElements } from "@/lib/elements-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const elements = await listAllElements();
  return NextResponse.json(
    { elements, count: elements.length },
    {
      status: 200,
      headers: {
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
      },
    }
  );
}
