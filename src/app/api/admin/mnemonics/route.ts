import { NextResponse } from "next/server";
import { z } from "zod";
import { getSseSession } from "@/lib/auth";
import { getScienceCollections, isMongoConfigured } from "@/lib/mongodb";
import {
  ensureMnemonicsSeeded,
  invalidateMnemonicsCache,
  listAllMnemonics,
  normalizeMnemonicSlug,
} from "@/lib/mnemonics-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_CACHE = { "Cache-Control": "private, no-store" };

const partSchema = z.object({
  z: z.number().int().min(1).max(118),
  symbol: z.string().trim().min(1).max(4),
  cue: z.string().trim().min(1).max(40),
  englishCue: z.string().trim().max(40).optional(),
});

const createMnemonicSchema = z.object({
  slug: z.string().trim().min(2).max(64).optional(),
  title: z.string().trim().min(2).max(120),
  subtitle: z.string().trim().max(200).optional().default(""),
  groupTag: z.enum(["s-block", "p-block", "d-block", "f-block", "exceptions"]).default("s-block"),
  color: z.string().trim().regex(/^#[0-9a-fA-F]{6}$/).default("#3aefb6"),
  hinglishPhrase: z.string().trim().min(2).max(300),
  englishPhrase: z.string().trim().min(2).max(300),
  tip: z.string().trim().max(400).optional().default(""),
  sortOrder: z.number().int().min(1).max(999).optional().default(150),
  parts: z.array(partSchema).min(1).max(30),
});

const patchMnemonicSchema = createMnemonicSchema.partial().extend({
  slug: z.string().trim().min(1),
});

export async function GET() {
  const session = await getSseSession();
  if (!session?.user?.isAdmin) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403, headers: NO_CACHE });
  }
  const mnemonics = await listAllMnemonics();
  return NextResponse.json({ mnemonics }, { status: 200, headers: NO_CACHE });
}

export async function POST(req: Request) {
  const session = await getSseSession();
  if (!session?.user?.isAdmin) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403, headers: NO_CACHE });
  }
  if (!isMongoConfigured()) {
    return NextResponse.json({ error: "MONGODB_URI is not configured." }, { status: 503, headers: NO_CACHE });
  }

  const body = await req.json().catch(() => null);
  const parsed = createMnemonicSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid mnemonic payload." },
      { status: 400, headers: NO_CACHE }
    );
  }

  await ensureMnemonicsSeeded();
  const slug = normalizeMnemonicSlug(parsed.data.slug || parsed.data.title);
  const { mnemonics } = await getScienceCollections();
  const exists = await mnemonics.findOne({ slug });
  if (exists) {
    return NextResponse.json({ error: `Mnemonic "${slug}" already exists.` }, { status: 409, headers: NO_CACHE });
  }

  const now = new Date();
  await mnemonics.insertOne({
    ...parsed.data,
    slug,
    isSystem: false,
    createdAt: now,
    updatedAt: now,
  });
  invalidateMnemonicsCache();
  return NextResponse.json({ ok: true, slug }, { status: 201, headers: NO_CACHE });
}

export async function PATCH(req: Request) {
  const session = await getSseSession();
  if (!session?.user?.isAdmin) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403, headers: NO_CACHE });
  }
  if (!isMongoConfigured()) {
    return NextResponse.json({ error: "MONGODB_URI is not configured." }, { status: 503, headers: NO_CACHE });
  }

  const body = await req.json().catch(() => null);
  const parsed = patchMnemonicSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid mnemonic update." },
      { status: 400, headers: NO_CACHE }
    );
  }

  await ensureMnemonicsSeeded();
  const slug = normalizeMnemonicSlug(parsed.data.slug);
  const { mnemonics } = await getScienceCollections();
  const existing = await mnemonics.findOne({ slug });
  if (!existing) {
    return NextResponse.json({ error: "Mnemonic not found." }, { status: 404, headers: NO_CACHE });
  }

  const { slug: _ignore, ...rest } = parsed.data;
  void _ignore;
  await mnemonics.updateOne(
    { slug },
    { $set: { ...rest, updatedAt: new Date() } }
  );
  invalidateMnemonicsCache();
  return NextResponse.json({ ok: true, slug }, { status: 200, headers: NO_CACHE });
}

export async function DELETE(req: Request) {
  const session = await getSseSession();
  if (!session?.user?.isAdmin) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403, headers: NO_CACHE });
  }
  if (!isMongoConfigured()) {
    return NextResponse.json({ error: "MONGODB_URI is not configured." }, { status: 503, headers: NO_CACHE });
  }
  const { searchParams } = new URL(req.url);
  const slug = normalizeMnemonicSlug(searchParams.get("slug") || "");
  if (!slug) {
    return NextResponse.json({ error: "slug is required." }, { status: 400, headers: NO_CACHE });
  }
  const { mnemonics } = await getScienceCollections();
  await mnemonics.deleteOne({ slug });
  invalidateMnemonicsCache();
  return NextResponse.json({ ok: true }, { status: 200, headers: NO_CACHE });
}
