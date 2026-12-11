import { NextResponse } from "next/server";
import {
  getAccountsBaseUrl,
  getSseSession,
  isSseOAuthConfigured,
} from "@/lib/auth";
import { isMongoConfigured } from "@/lib/mongodb";
import { EMPTY_PROGRESS, getUserProgress } from "@/lib/progress-store";
import type { AuthStateResponse } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getSseSession();
  const progress = session?.user?.sub
    ? await getUserProgress(session.user.sub)
    : EMPTY_PROGRESS;

  const payload: AuthStateResponse = {
    loggedIn: Boolean(session?.user),
    user: session?.user ?? null,
    isAdmin: Boolean(session?.user?.isAdmin),
    sseOAuthConfigured: isSseOAuthConfigured(),
    mongoConfigured: isMongoConfigured(),
    accountsUrl: getAccountsBaseUrl(),
    progress,
  };

  return NextResponse.json(payload, {
    status: 200,
    headers: { "Cache-Control": "private, no-store" },
  });
}
