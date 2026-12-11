import crypto from "crypto";
import { NextResponse } from "next/server";
import {
  SSE_OAUTH_STATE_COOKIE,
  createPkcePair,
  encryptCookie,
  getAccountsBaseUrl,
  getAppBaseUrl,
  getCookieOptions,
  getSseClientId,
  sanitizeNextPath,
} from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const DEFAULT_SCOPES = "openid profile email offline_access sse:roles";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const nextPath = sanitizeNextPath(searchParams.get("next"), "/");
  const appBase = getAppBaseUrl(req);
  const clientId = getSseClientId();

  if (!clientId) {
    const res = NextResponse.redirect(
      new URL(
        `/sign-in?error=${encodeURIComponent(
          "SSE_CLIENT_ID is not configured yet in Vercel Environment Variables."
        )}`,
        appBase
      )
    );
    res.headers.set("Cache-Control", "private, no-store");
    return res;
  }

  const state = crypto.randomBytes(24).toString("base64url");
  const { verifier, challenge } = createPkcePair();
  const redirectUri = `${appBase}/api/auth/callback/sse`;
  const scope =
    (process.env.SSE_OAUTH_SCOPES || DEFAULT_SCOPES).trim() || DEFAULT_SCOPES;

  const authUrl = new URL(`${getAccountsBaseUrl()}/api/auth/oauth2/authorize`);
  authUrl.searchParams.set("response_type", "code");
  authUrl.searchParams.set("client_id", clientId);
  authUrl.searchParams.set("redirect_uri", redirectUri);
  authUrl.searchParams.set("scope", scope);
  authUrl.searchParams.set("state", state);
  authUrl.searchParams.set("code_challenge", challenge);
  authUrl.searchParams.set("code_challenge_method", "S256");

  const res = NextResponse.redirect(authUrl.toString());
  res.headers.set("Cache-Control", "private, no-store");
  res.cookies.set(
    SSE_OAUTH_STATE_COOKIE,
    encryptCookie({
      state,
      verifier,
      nextPath,
      redirectUri,
      createdAt: Date.now(),
    }),
    getCookieOptions(600, req)
  );
  return res;
}
