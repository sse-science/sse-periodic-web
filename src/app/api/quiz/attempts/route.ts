import { NextResponse } from "next/server";
import { z } from "zod";
import { getSseSession } from "@/lib/auth";
import {
  getUserProgress,
  listUserQuizAttempts,
  recordQuizAttempt,
} from "@/lib/progress-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_CACHE = { "Cache-Control": "private, no-store" };

const submitSchema = z.object({
  topic: z.enum([
    "mixed",
    "symbol_name",
    "atomic_number",
    "config",
    "quantum",
    "exceptions",
    "block_group",
    "discovery",
  ]),
  scope: z.enum(["first30", "sp_block", "df_block", "exceptions", "all118"]),
  totalQuestions: z.number().int().min(1).max(50),
  correctCount: z.number().int().min(0).max(50),
  durationSec: z.number().int().min(0).max(7200).default(0),
  wrongZs: z.array(z.number().int().min(1).max(118)).max(50).default([]),
  correctZs: z.array(z.number().int().min(1).max(118)).max(50).default([]),
});

export async function GET() {
  const session = await getSseSession();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401, headers: NO_CACHE });
  }
  const [attempts, progress] = await Promise.all([
    listUserQuizAttempts(session.user.sub, 20),
    getUserProgress(session.user.sub),
  ]);
  return NextResponse.json({ attempts, progress }, { status: 200, headers: NO_CACHE });
}

export async function POST(req: Request) {
  const session = await getSseSession();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401, headers: NO_CACHE });
  }

  const body = await req.json().catch(() => null);
  const parsed = submitSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid quiz submission." },
      { status: 400, headers: NO_CACHE }
    );
  }

  const { attempt, progress } = await recordQuizAttempt({
    userId: session.user.sub,
    userName: session.user.name,
    ...parsed.data,
  });

  return NextResponse.json(
    { ok: true, attempt, progress },
    { status: 201, headers: NO_CACHE }
  );
}
