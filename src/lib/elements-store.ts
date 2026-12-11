import type { Document } from "mongodb";
import { getScienceCollections, isMongoConfigured } from "./mongodb";
import { SEED_ELEMENTS, SEED_ELEMENT_BY_Z } from "./seed-elements";
import type {
  ElementBlock,
  ElementCategory,
  ElementPhase,
  ElementRecord,
} from "./types";

const ELEMENTS_CACHE_TTL_MS = 60_000;

declare global {
  // eslint-disable-next-line no-var
  var _sseScienceElementsSeedPromise: Promise<void> | undefined;
  // eslint-disable-next-line no-var
  var _sseScienceElementsCache:
    | { data: ElementRecord[]; expiresAt: number }
    | undefined;
}

export function invalidateElementsCache(): void {
  globalThis._sseScienceElementsCache = undefined;
}

function serializeElementDoc(doc: Document): ElementRecord {
  const z = Number(doc.z);
  const seedFallback = SEED_ELEMENT_BY_Z.get(z);
  return {
    z,
    symbol: String(doc.symbol || seedFallback?.symbol || ""),
    name: String(doc.name || seedFallback?.name || ""),
    mass: String(doc.mass || seedFallback?.mass || ""),
    category: (doc.category || seedFallback?.category || "unknown") as ElementCategory,
    col: Number(doc.col ?? seedFallback?.col ?? 1),
    row: Number(doc.row ?? seedFallback?.row ?? 1),
    period: Number(doc.period ?? seedFallback?.period ?? 1),
    group:
      doc.group === null || doc.group === undefined
        ? null
        : Number(doc.group),
    block: (doc.block || seedFallback?.block || "s") as ElementBlock,
    phase: (doc.phase || seedFallback?.phase || "Unknown") as ElementPhase,
    meltK:
      doc.meltK === null || doc.meltK === undefined || doc.meltK === ""
        ? null
        : Number(doc.meltK),
    boilK:
      doc.boilK === null || doc.boilK === undefined || doc.boilK === ""
        ? null
        : Number(doc.boilK),
    density: String(doc.density ?? seedFallback?.density ?? "Unknown"),
    en:
      doc.en === null || doc.en === undefined || doc.en === ""
        ? null
        : Number(doc.en),
    ie:
      doc.ie === null || doc.ie === undefined || doc.ie === ""
        ? null
        : Number(doc.ie),
    radius:
      doc.radius === null || doc.radius === undefined || doc.radius === ""
        ? null
        : Number(doc.radius),
    ox: String(doc.ox ?? seedFallback?.ox ?? "0"),
    discoveredBy: String(doc.discoveredBy ?? seedFallback?.discoveredBy ?? "Unknown"),
    year: String(doc.year ?? seedFallback?.year ?? "Unknown"),
    whereDiscovered: String(doc.whereDiscovered ?? seedFallback?.whereDiscovered ?? "Unknown"),
    foundIn: String(doc.foundIn ?? seedFallback?.foundIn ?? "Unknown"),
    etymology: String(doc.etymology ?? seedFallback?.etymology ?? ""),
    appearance: String(doc.appearance ?? seedFallback?.appearance ?? ""),
    uses: String(doc.uses ?? seedFallback?.uses ?? ""),
    fact: String(doc.fact ?? seedFallback?.fact ?? ""),
    exception:
      doc.exception && typeof doc.exception === "object"
        ? (doc.exception as Record<string, number>)
        : seedFallback?.exception ?? null,
    exceptionNote:
      typeof doc.exceptionNote === "string"
        ? doc.exceptionNote
        : seedFallback?.exceptionNote ?? null,
    updatedAt: doc.updatedAt
      ? new Date(doc.updatedAt as string | Date).toISOString()
      : null,
    updatedBy: typeof doc.updatedBy === "string" ? doc.updatedBy : null,
  };
}

/**
 * Seeds all 118 elements into MongoDB once using `$setOnInsert`, so any edits
 * made by an Admin in MongoDB are NEVER overwritten.
 */
export async function ensureElementsSeeded(force = false): Promise<{ seededCount: number }> {
  if (!isMongoConfigured()) return { seededCount: 0 };

  if (force) {
    globalThis._sseScienceElementsSeedPromise = undefined;
  }

  let seededCount = 0;
  if (!globalThis._sseScienceElementsSeedPromise) {
    globalThis._sseScienceElementsSeedPromise = (async () => {
      const { elements } = await getScienceCollections();
      if (!force) {
        const existingCount = await elements.estimatedDocumentCount();
        if (existingCount >= 118) return;
      }
      const now = new Date();
      const res = await elements.bulkWrite(
        SEED_ELEMENTS.map((el) => ({
          updateOne: {
            filter: { z: el.z },
            update: {
              $setOnInsert: {
                ...el,
                symbolLower: el.symbol.toLowerCase(),
                nameLower: el.name.toLowerCase(),
                createdAt: now,
                updatedAt: now,
                updatedBy: "system-seed",
              },
            },
            upsert: true,
          },
        })),
        { ordered: false }
      );
      seededCount = res.upsertedCount || 0;
    })().catch((err) => {
      globalThis._sseScienceElementsSeedPromise = undefined;
      throw err;
    });
  }

  await globalThis._sseScienceElementsSeedPromise;
  if (force) invalidateElementsCache();
  return { seededCount };
}

export async function listAllElements(): Promise<ElementRecord[]> {
  const cached = globalThis._sseScienceElementsCache;
  if (cached && Date.now() < cached.expiresAt) {
    return cached.data;
  }

  if (!isMongoConfigured()) {
    return SEED_ELEMENTS;
  }

  try {
    await ensureElementsSeeded();
    const { elements } = await getScienceCollections();
    const docs = await elements.find({}).sort({ z: 1 }).toArray();
    const data = docs.length > 0 ? docs.map(serializeElementDoc) : SEED_ELEMENTS;
    globalThis._sseScienceElementsCache = {
      data,
      expiresAt: Date.now() + ELEMENTS_CACHE_TTL_MS,
    };
    return data;
  } catch (err) {
    console.error("[elements-store] falling back to seed elements:", err);
    return SEED_ELEMENTS;
  }
}

/**
 * Resolves an element from a URL segment: atomic number ("26"), symbol ("Fe" / "fe"),
 * or element name ("iron").
 */
export async function getElementByIdentifier(
  rawId: string
): Promise<ElementRecord | null> {
  const cleaned = decodeURIComponent(rawId || "").trim();
  if (!cleaned) return null;

  const all = await listAllElements();

  // 1. Atomic number lookup (1..118)
  if (/^\d{1,3}$/.test(cleaned)) {
    const z = Number(cleaned);
    return all.find((e) => e.z === z) || null;
  }

  const lower = cleaned.toLowerCase();
  // 2. Symbol lookup (exact case-insensitive)
  const bySymbol = all.find((e) => e.symbol.toLowerCase() === lower);
  if (bySymbol) return bySymbol;

  // 3. Name lookup (case-insensitive)
  return all.find((e) => e.name.toLowerCase() === lower) || null;
}

export async function updateElementInDb(
  z: number,
  updates: Partial<ElementRecord>,
  adminLabel: string
): Promise<ElementRecord | null> {
  if (!isMongoConfigured()) {
    throw new Error("MONGODB_URI is required to save admin edits.");
  }
  await ensureElementsSeeded();
  const { elements } = await getScienceCollections();

  const safeUpdates: Record<string, unknown> = {
    updatedAt: new Date(),
    updatedBy: adminLabel,
  };

  const allowedKeys: Array<keyof ElementRecord> = [
    "name",
    "symbol",
    "mass",
    "category",
    "phase",
    "meltK",
    "boilK",
    "density",
    "en",
    "ie",
    "radius",
    "ox",
    "discoveredBy",
    "year",
    "whereDiscovered",
    "foundIn",
    "etymology",
    "appearance",
    "uses",
    "fact",
    "exceptionNote",
  ];

  for (const k of allowedKeys) {
    if (updates[k] !== undefined) {
      safeUpdates[k] = updates[k];
    }
  }
  if (typeof updates.symbol === "string" && updates.symbol.trim()) {
    safeUpdates.symbol = updates.symbol.trim();
    safeUpdates.symbolLower = updates.symbol.trim().toLowerCase();
  }
  if (typeof updates.name === "string" && updates.name.trim()) {
    safeUpdates.name = updates.name.trim();
    safeUpdates.nameLower = updates.name.trim().toLowerCase();
  }

  await elements.updateOne({ z }, { $set: safeUpdates });
  invalidateElementsCache();

  const fresh = await elements.findOne({ z });
  return fresh ? serializeElementDoc(fresh) : null;
}

export async function resetElementToSeed(
  z: number,
  adminLabel: string
): Promise<ElementRecord | null> {
  if (!isMongoConfigured()) {
    throw new Error("MONGODB_URI is required to reset elements.");
  }
  const seed = SEED_ELEMENT_BY_Z.get(z);
  if (!seed) return null;

  const { elements } = await getScienceCollections();
  const now = new Date();
  await elements.updateOne(
    { z },
    {
      $set: {
        ...seed,
        symbolLower: seed.symbol.toLowerCase(),
        nameLower: seed.name.toLowerCase(),
        updatedAt: now,
        updatedBy: `${adminLabel} (reset)`,
      },
    },
    { upsert: true }
  );
  invalidateElementsCache();

  const fresh = await elements.findOne({ z });
  return fresh ? serializeElementDoc(fresh) : seed;
}
