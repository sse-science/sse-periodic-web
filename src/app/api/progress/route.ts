import { NextResponse } from "next/server";
import { z } from "zod";
import { getSseSession } from "@/lib/auth";
import { getUserProgress, toggleUserProgressItem } from "@/lib/progress-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_CACHE = { "Cache-Control": "private, no-store" };

const toggleSchema = z.object({
  kind: z.enum(["learned", "bookmarked", "mnemonic"]),
  value: z.union([z.number().int().min(1).max(118), z.string().min(1).max(64)]),
});

export async function GET() {
  const session = await getSseSession();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401, headers: NO_CACHE });
  }
  const progress = await getUserProgress(session.user.sub);
  return NextResponse.json({ progress }, { status: 200, headers: NO_CACHE });
}

export async function POST(req: Request) {
  const session = await getSseSession();
  if (!session?.user) {
    return NextResponse.json(
      { error: "Sign in with SSE Accounts to save your progress." },
      { status: 401, headers: NO_CACHE }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = toggleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid progress payload." },
      { status: 400, headers: NO_CACHE }
    );
  }

  try {
    const progress = await toggleUserProgressItem({
      userId: session.user.sub,
      kind: parsed.data.kind,
      value: parsed.data.value,
    });
    return NextResponse.json({ ok: true, progress }, { status: 200, headers: NO_CACHE });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not save progress." },
      { status: 500, headers: NO_CACHE }
    );
  }
}
