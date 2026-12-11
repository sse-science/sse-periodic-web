import { NextResponse } from "next/server";
import { z } from "zod";
import { getSseSession } from "@/lib/auth";
import { listAllElements } from "@/lib/elements-store";
import { getUserProgress } from "@/lib/progress-store";
import { generateRandomQuiz } from "@/lib/quiz-generator";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_CACHE = { "Cache-Control": "private, no-store" };

const generateSchema = z.object({
  topic: z
    .enum([
      "mixed",
      "symbol_name",
      "atomic_number",
      "config",
      "quantum",
      "exceptions",
      "block_group",
      "discovery",
    ])
    .default("mixed"),
  scope: z
    .enum(["first30", "sp_block", "df_block", "exceptions", "all118"])
    .default("first30"),
  count: z.number().int().min(3).max(25).default(10),
  focusWeak: z.boolean().optional().default(false),
});

export async function POST(req: Request) {
  const session = await getSseSession();
  if (!session?.user) {
    return NextResponse.json(
      { error: "Please sign in with SSE Accounts to generate random quizzes." },
      { status: 401, headers: NO_CACHE }
    );
  }

  const body = await req.json().catch(() => ({}));
  const parsed = generateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid quiz options." },
      { status: 400, headers: NO_CACHE }
    );
  }

  const [allElements, progress] = await Promise.all([
    listAllElements(),
    parsed.data.focusWeak
      ? getUserProgress(session.user.sub)
      : Promise.resolve(null),
  ]);

  const questions = generateRandomQuiz({
    allElements,
    topic: parsed.data.topic,
    scope: parsed.data.scope,
    count: parsed.data.count,
    weakZs: parsed.data.focusWeak ? progress?.weakZs : undefined,
  });

  return NextResponse.json(
    {
      questions,
      topic: parsed.data.topic,
      scope: parsed.data.scope,
      generatedAt: new Date().toISOString(),
    },
    { status: 200, headers: NO_CACHE }
  );
}
