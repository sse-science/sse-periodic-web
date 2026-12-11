import { getScienceCollections, isMongoConfigured } from "./mongodb";
import type {
  QuizAttemptRecord,
  QuizScope,
  QuizTopic,
  UserProgressSummary,
} from "./types";

export const EMPTY_PROGRESS: UserProgressSummary = {
  learnedZs: [],
  bookmarkedZs: [],
  masteredMnemonics: [],
  weakZs: [],
  totalXp: 0,
  quizzesCompleted: 0,
  bestAccuracy: 0,
};

export async function getUserProgress(
  userId: string
): Promise<UserProgressSummary> {
  if (!userId || !isMongoConfigured()) return EMPTY_PROGRESS;
  try {
    const { userProgress } = await getScienceCollections();
    const doc = await userProgress.findOne({ userId });
    if (!doc) return EMPTY_PROGRESS;
    return {
      learnedZs: Array.isArray(doc.learnedZs) ? doc.learnedZs.map(Number) : [],
      bookmarkedZs: Array.isArray(doc.bookmarkedZs)
        ? doc.bookmarkedZs.map(Number)
        : [],
      masteredMnemonics: Array.isArray(doc.masteredMnemonics)
        ? doc.masteredMnemonics.map(String)
        : [],
      weakZs: Array.isArray(doc.weakZs) ? doc.weakZs.map(Number) : [],
      totalXp: Number(doc.totalXp || 0),
      quizzesCompleted: Number(doc.quizzesCompleted || 0),
      bestAccuracy: Number(doc.bestAccuracy || 0),
    };
  } catch {
    return EMPTY_PROGRESS;
  }
}

export async function toggleUserProgressItem(params: {
  userId: string;
  kind: "learned" | "bookmarked" | "mnemonic";
  value: number | string;
}): Promise<UserProgressSummary> {
  if (!isMongoConfigured()) {
    throw new Error("MONGODB_URI is required to save learning progress.");
  }
  const { userProgress } = await getScienceCollections();
  const current = await getUserProgress(params.userId);
  const now = new Date();

  let learnedZs = [...current.learnedZs];
  let bookmarkedZs = [...current.bookmarkedZs];
  let masteredMnemonics = [...current.masteredMnemonics];
  let xpDelta = 0;

  if (params.kind === "learned") {
    const z = Number(params.value);
    if (learnedZs.includes(z)) {
      learnedZs = learnedZs.filter((n) => n !== z);
    } else {
      learnedZs.push(z);
      xpDelta = 10;
    }
  } else if (params.kind === "bookmarked") {
    const z = Number(params.value);
    if (bookmarkedZs.includes(z)) {
      bookmarkedZs = bookmarkedZs.filter((n) => n !== z);
    } else {
      bookmarkedZs.push(z);
    }
  } else if (params.kind === "mnemonic") {
    const slug = String(params.value);
    if (masteredMnemonics.includes(slug)) {
      masteredMnemonics = masteredMnemonics.filter((s) => s !== slug);
    } else {
      masteredMnemonics.push(slug);
      xpDelta = 25;
    }
  }

  const nextTotalXp = Math.max(0, current.totalXp + xpDelta);
  await userProgress.updateOne(
    { userId: params.userId },
    {
      $set: {
        learnedZs: Array.from(new Set(learnedZs)).sort((a, b) => a - b),
        bookmarkedZs: Array.from(new Set(bookmarkedZs)).sort((a, b) => a - b),
        masteredMnemonics: Array.from(new Set(masteredMnemonics)),
        totalXp: nextTotalXp,
        updatedAt: now,
      },
      $setOnInsert: {
        userId: params.userId,
        weakZs: [],
        quizzesCompleted: 0,
        bestAccuracy: 0,
        createdAt: now,
      },
    },
    { upsert: true }
  );

  return getUserProgress(params.userId);
}

export async function recordQuizAttempt(params: {
  userId: string;
  userName: string;
  topic: QuizTopic;
  scope: QuizScope;
  totalQuestions: number;
  correctCount: number;
  durationSec: number;
  wrongZs: number[];
  correctZs: number[];
}): Promise<{ attempt: QuizAttemptRecord; progress: UserProgressSummary }> {
  const accuracy =
    params.totalQuestions > 0
      ? Math.round((params.correctCount / params.totalQuestions) * 100)
      : 0;
  const xpEarned =
    params.correctCount * 15 + (accuracy === 100 ? 50 : accuracy >= 80 ? 20 : 0);
  const now = new Date();

  const attemptRecord: QuizAttemptRecord = {
    id: `local_${now.getTime()}`,
    userId: params.userId,
    topic: params.topic,
    scope: params.scope,
    totalQuestions: params.totalQuestions,
    correctCount: params.correctCount,
    accuracy,
    xpEarned,
    durationSec: params.durationSec,
    wrongZs: Array.from(new Set(params.wrongZs)),
    createdAt: now.toISOString(),
  };

  if (!isMongoConfigured()) {
    return { attempt: attemptRecord, progress: EMPTY_PROGRESS };
  }

  const { quizAttempts, userProgress } = await getScienceCollections();
  const inserted = await quizAttempts.insertOne({
    userId: params.userId,
    userName: params.userName,
    topic: params.topic,
    scope: params.scope,
    totalQuestions: params.totalQuestions,
    correctCount: params.correctCount,
    accuracy,
    xpEarned,
    durationSec: params.durationSec,
    wrongZs: attemptRecord.wrongZs,
    createdAt: now,
  });
  attemptRecord.id = String(inserted.insertedId);

  const cur = await getUserProgress(params.userId);
  const weakSet = new Set<number>(cur.weakZs);
  for (const wz of params.wrongZs) weakSet.add(wz);
  for (const cz of params.correctZs) weakSet.delete(cz);

  await userProgress.updateOne(
    { userId: params.userId },
    {
      $set: {
        weakZs: Array.from(weakSet).slice(0, 30),
        totalXp: cur.totalXp + xpEarned,
        quizzesCompleted: cur.quizzesCompleted + 1,
        bestAccuracy: Math.max(cur.bestAccuracy, accuracy),
        updatedAt: now,
      },
      $setOnInsert: {
        userId: params.userId,
        learnedZs: [],
        bookmarkedZs: [],
        masteredMnemonics: [],
        createdAt: now,
      },
    },
    { upsert: true }
  );

  const progress = await getUserProgress(params.userId);
  return { attempt: attemptRecord, progress };
}

export async function listUserQuizAttempts(
  userId: string,
  limit = 15
): Promise<QuizAttemptRecord[]> {
  if (!userId || !isMongoConfigured()) return [];
  try {
    const { quizAttempts } = await getScienceCollections();
    const docs = await quizAttempts
      .find({ userId })
      .sort({ createdAt: -1 })
      .limit(limit)
      .toArray();
    return docs.map((d) => ({
      id: String(d._id),
      userId: String(d.userId || ""),
      topic: (d.topic || "mixed") as QuizTopic,
      scope: (d.scope || "first30") as QuizScope,
      totalQuestions: Number(d.totalQuestions || 0),
      correctCount: Number(d.correctCount || 0),
      accuracy: Number(d.accuracy || 0),
      xpEarned: Number(d.xpEarned || 0),
      durationSec: Number(d.durationSec || 0),
      wrongZs: Array.isArray(d.wrongZs) ? d.wrongZs.map(Number) : [],
      createdAt: d.createdAt
        ? new Date(d.createdAt as string | Date).toISOString()
        : new Date().toISOString(),
    }));
  } catch {
    return [];
  }
}
