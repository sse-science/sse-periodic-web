import { NextResponse } from "next/server";
import { z } from "zod";
import { getSseSession } from "@/lib/auth";
import {
  ensureElementsSeeded,
  listAllElements,
  resetElementToSeed,
  updateElementInDb,
} from "@/lib/elements-store";
import { isMongoConfigured } from "@/lib/mongodb";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_CACHE = { "Cache-Control": "private, no-store" };

const nullableNum = z
  .union([z.number(), z.string(), z.null()])
  .transform((v) => {
    if (v === null || v === "") return null;
    const n = Number(v);
    return Number.isFinite(n) ? n : null;
  })
  .optional();

const patchElementSchema = z.object({
  z: z.number().int().min(1).max(118),
  name: z.string().trim().min(1).max(60).optional(),
  symbol: z.string().trim().min(1).max(4).optional(),
  mass: z.string().trim().min(1).max(24).optional(),
  category: z
    .enum([
      "alkali-metal",
      "alkaline-earth-metal",
      "lanthanoid",
      "actinoid",
      "transition-metal",
      "post-transition-metal",
      "metalloid",
      "other-nonmetal",
      "noble-gas",
      "unknown",
    ])
    .optional(),
  phase: z.enum(["Solid", "Liquid", "Gas", "Unknown"]).optional(),
  meltK: nullableNum,
  boilK: nullableNum,
  density: z.string().trim().max(64).optional(),
  en: nullableNum,
  ie: nullableNum,
  radius: nullableNum,
  ox: z.string().trim().max(64).optional(),
  discoveredBy: z.string().trim().max(180).optional(),
  year: z.string().trim().max(60).optional(),
  whereDiscovered: z.string().trim().max(180).optional(),
  foundIn: z.string().trim().max(400).optional(),
  etymology: z.string().trim().max(260).optional(),
  appearance: z.string().trim().max(200).optional(),
  uses: z.string().trim().max(400).optional(),
  fact: z.string().trim().max(500).optional(),
  exceptionNote: z.string().trim().max(400).nullable().optional(),
});

const actionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("seed_missing") }),
  z.object({
    action: z.literal("reset_element"),
    z: z.number().int().min(1).max(118),
  }),
]);

export async function GET() {
  const session = await getSseSession();
  if (!session?.user?.isAdmin) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403, headers: NO_CACHE });
  }
  const elements = await listAllElements();
  return NextResponse.json(
    {
      elements,
      count: elements.length,
      mongoConfigured: isMongoConfigured(),
    },
    { status: 200, headers: NO_CACHE }
  );
}

export async function PATCH(req: Request) {
  const session = await getSseSession();
  if (!session?.user?.isAdmin) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403, headers: NO_CACHE });
  }
  if (!isMongoConfigured()) {
    return NextResponse.json(
      { error: "MONGODB_URI is not configured in environment variables." },
      { status: 503, headers: NO_CACHE }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = patchElementSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid element update." },
      { status: 400, headers: NO_CACHE }
    );
  }

  const { z: atomicNumber, ...updates } = parsed.data;
  try {
    const updated = await updateElementInDb(
      atomicNumber,
      updates,
      session.user.username || session.user.email || session.user.name
    );
    if (!updated) {
      return NextResponse.json({ error: "Element not found." }, { status: 404, headers: NO_CACHE });
    }
    return NextResponse.json({ ok: true, element: updated }, { status: 200, headers: NO_CACHE });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not update element." },
      { status: 500, headers: NO_CACHE }
    );
  }
}

export async function POST(req: Request) {
  const session = await getSseSession();
  if (!session?.user?.isAdmin) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403, headers: NO_CACHE });
  }
  if (!isMongoConfigured()) {
    return NextResponse.json(
      { error: "MONGODB_URI is not configured." },
      { status: 503, headers: NO_CACHE }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = actionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid admin action." }, { status: 400, headers: NO_CACHE });
  }

  if (parsed.data.action === "seed_missing") {
    const { seededCount } = await ensureElementsSeeded(true);
    return NextResponse.json(
      { ok: true, seededCount },
      { status: 200, headers: NO_CACHE }
    );
  }

  const reset = await resetElementToSeed(
    parsed.data.z,
    session.user.username || session.user.email || session.user.name
  );
  if (!reset) {
    return NextResponse.json({ error: "Element not found." }, { status: 404, headers: NO_CACHE });
  }
  return NextResponse.json({ ok: true, element: reset }, { status: 200, headers: NO_CACHE });
}
