import type { Document } from "mongodb";
import { getScienceCollections, isMongoConfigured } from "./mongodb";
import { SEED_MNEMONICS } from "./seed-mnemonics";
import type { MnemonicPart, MnemonicRecord } from "./types";

const MNEMONICS_CACHE_TTL_MS = 60_000;

declare global {
  // eslint-disable-next-line no-var
  var _sseScienceMnemonicsSeedPromise: Promise<void> | undefined;
  // eslint-disable-next-line no-var
  var _sseScienceMnemonicsCache:
    | { data: MnemonicRecord[]; expiresAt: number }
    | undefined;
}

export function invalidateMnemonicsCache(): void {
  globalThis._sseScienceMnemonicsCache = undefined;
}

export function normalizeMnemonicSlug(input: string): string {
  return (input || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
}

function serializeMnemonicDoc(doc: Document): MnemonicRecord {
  const validGroups = new Set([
    "s-block",
    "p-block",
    "d-block",
    "f-block",
    "exceptions",
  ]);
  const rawGroup = String(doc.groupTag || "s-block");
  const groupTag = (
    validGroups.has(rawGroup) ? rawGroup : "s-block"
  ) as MnemonicRecord["groupTag"];

  const rawParts = Array.isArray(doc.parts) ? doc.parts : [];
  const parts: MnemonicPart[] = rawParts
    .map((p: Record<string, unknown>) => ({
      z: Number(p.z || 1),
      symbol: String(p.symbol || ""),
      cue: String(p.cue || ""),
      englishCue: typeof p.englishCue === "string" ? p.englishCue : undefined,
    }))
    .filter((p) => p.z >= 1 && p.z <= 118 && p.symbol);

  return {
    id: String(doc._id || doc.slug),
    slug: String(doc.slug || ""),
    title: String(doc.title || ""),
    subtitle: String(doc.subtitle || ""),
    groupTag,
    color: String(doc.color || "#6366f1"),
    hinglishPhrase: String(doc.hinglishPhrase || ""),
    englishPhrase: String(doc.englishPhrase || ""),
    tip: String(doc.tip || ""),
    parts,
    sortOrder: Number(doc.sortOrder ?? 100),
    isSystem: Boolean(doc.isSystem),
    updatedAt: doc.updatedAt
      ? new Date(doc.updatedAt as string | Date).toISOString()
      : null,
  };
}

export async function ensureMnemonicsSeeded(force = false): Promise<void> {
  if (!isMongoConfigured()) return;
  if (force) globalThis._sseScienceMnemonicsSeedPromise = undefined;

  if (!globalThis._sseScienceMnemonicsSeedPromise) {
    globalThis._sseScienceMnemonicsSeedPromise = (async () => {
      const { mnemonics } = await getScienceCollections();
      if (!force) {
        const count = await mnemonics.estimatedDocumentCount();
        if (count >= SEED_MNEMONICS.length) return;
      }
      const now = new Date();
      await mnemonics.bulkWrite(
        SEED_MNEMONICS.map((m) => ({
          updateOne: {
            filter: { slug: m.slug },
            update: {
              $setOnInsert: {
                ...m,
                isSystem: true,
                createdAt: now,
                updatedAt: now,
              },
            },
            upsert: true,
          },
        })),
        { ordered: false }
      );
    })().catch((err) => {
      globalThis._sseScienceMnemonicsSeedPromise = undefined;
      throw err;
    });
  }

  await globalThis._sseScienceMnemonicsSeedPromise;
  if (force) invalidateMnemonicsCache();
}

export async function listAllMnemonics(): Promise<MnemonicRecord[]> {
  const cached = globalThis._sseScienceMnemonicsCache;
  if (cached && Date.now() < cached.expiresAt) {
    return cached.data;
  }

  const fallback = SEED_MNEMONICS.map((m) => ({
    ...m,
    id: m.slug,
    isSystem: true,
    updatedAt: null,
  }));

  if (!isMongoConfigured()) return fallback;

  try {
    await ensureMnemonicsSeeded();
    const { mnemonics } = await getScienceCollections();
    const docs = await mnemonics
      .find({})
      .sort({ sortOrder: 1, title: 1 })
      .toArray();
    const data = docs.length > 0 ? docs.map(serializeMnemonicDoc) : fallback;
    globalThis._sseScienceMnemonicsCache = {
      data,
      expiresAt: Date.now() + MNEMONICS_CACHE_TTL_MS,
    };
    return data;
  } catch (err) {
    console.error("[mnemonics-store] falling back to seed mnemonics:", err);
    return fallback;
  }
}

export async function findMnemonicsForElement(z: number): Promise<MnemonicRecord[]> {
  const all = await listAllMnemonics();
  return all.filter((m) => m.parts.some((p) => p.z === z));
}
