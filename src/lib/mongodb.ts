import { MongoClient, type Db, type Document } from "mongodb";
import { attachDatabasePool } from "@vercel/functions";

const dbName = (process.env.MONGODB_DB_NAME || "sse_science").trim();

declare global {
  // eslint-disable-next-line no-var
  var _sseScienceMongoClient: MongoClient | undefined;
  // eslint-disable-next-line no-var
  var _sseScienceMongoPromise: Promise<MongoClient> | undefined;
  // eslint-disable-next-line no-var
  var _sseScienceIndexesStarted: boolean | undefined;
}

function getNormalizedMongoUri(): string | null {
  const raw = (process.env.MONGODB_URI || "")
    .trim()
    .replace(/^MONGODB_URI=/i, "")
    .replace(/^["']|["']$/g, "")
    .trim();

  if (!raw || !/^mongodb(\+srv)?:\/\//i.test(raw)) {
    return null;
  }
  return raw;
}

export function isMongoConfigured(): boolean {
  return Boolean(getNormalizedMongoUri());
}

function getOrCreateClient(): MongoClient {
  if (!globalThis._sseScienceMongoClient) {
    const uri = getNormalizedMongoUri();
    if (!uri) {
      throw new Error(
        'MONGODB_URI is not configured or does not start with "mongodb://" or "mongodb+srv://".'
      );
    }
    const client = new MongoClient(uri, {
      maxPoolSize: 10,
      minPoolSize: 0,
      maxIdleTimeMS: 10_000,
      serverSelectionTimeoutMS: 12_000,
      connectTimeoutMS: 10_000,
      socketTimeoutMS: 25_000,
      appName: "SSE-Science-Web",
    });
    attachDatabasePool(client);
    globalThis._sseScienceMongoClient = client;
  }
  return globalThis._sseScienceMongoClient;
}

export async function getMongoClient(): Promise<MongoClient> {
  const client = getOrCreateClient();
  if (!globalThis._sseScienceMongoPromise) {
    globalThis._sseScienceMongoPromise = client.connect().catch((err) => {
      globalThis._sseScienceMongoPromise = undefined;
      throw err;
    });
  }
  return globalThis._sseScienceMongoPromise;
}

export async function getDb(): Promise<Db> {
  const client = await getMongoClient();
  return client.db(dbName);
}

function ensureIndexesBackground(db: Db): void {
  if (globalThis._sseScienceIndexesStarted) return;
  globalThis._sseScienceIndexesStarted = true;
  void Promise.all([
    db.collection("elements").createIndex({ z: 1 }, { unique: true }).catch(() => {}),
    db.collection("elements").createIndex({ symbolLower: 1 }, { unique: true }).catch(() => {}),
    db.collection("mnemonics").createIndex({ slug: 1 }, { unique: true }).catch(() => {}),
    db.collection("quiz_attempts").createIndex({ userId: 1, createdAt: -1 }).catch(() => {}),
    db.collection("user_progress").createIndex({ userId: 1 }, { unique: true }).catch(() => {}),
  ]);
}

export async function getScienceCollections() {
  const db = await getDb();
  ensureIndexesBackground(db);
  return {
    db,
    elements: db.collection<Document>("elements"),
    mnemonics: db.collection<Document>("mnemonics"),
    quizAttempts: db.collection<Document>("quiz_attempts"),
    userProgress: db.collection<Document>("user_progress"),
  };
}
