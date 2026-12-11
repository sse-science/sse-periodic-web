import { NextResponse } from "next/server";
import { SSE_OAUTH_STATE_COOKIE, SSE_SESSION_COOKIE } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST() {
  const clearOpts = {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  };
  const res = NextResponse.json(
    { ok: true },
    { status: 200, headers: { "Cache-Control": "private, no-store" } }
  );
  res.cookies.set(SSE_SESSION_COOKIE, "", clearOpts);
  res.cookies.set(SSE_OAUTH_STATE_COOKIE, "", clearOpts);
  return res;
}
