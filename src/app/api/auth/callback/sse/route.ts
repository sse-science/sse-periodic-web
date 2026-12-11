import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  SSE_OAUTH_STATE_COOKIE,
  SSE_SESSION_COOKIE,
  decryptCookie,
  encryptCookie,
  getAccountsBaseUrl,
  getAppBaseUrl,
  getCookieOptions,
  getSseClientId,
  getSseClientSecret,
  resolveIsAdmin,
  sanitizeNextPath,
  type StoredSseSession,
} from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface SseStatePayload {
  state: string;
  verifier: string;
  nextPath: string;
  redirectUri?: string;
}

interface TokenExchangeAttempt {
  ok: boolean;
  status: number;
  data: {
    access_token?: string;
    refresh_token?: string;
    error?: string;
    error_description?: string;
    message?: string;
  } | null;
  rawText: string;
}

async function exchangeToken(params: {
  tokenUrl: string;
  code: string;
  redirectUri: string;
  verifier: string;
  clientId: string;
  clientSecret: string;
  authMethod: "basic" | "post" | "none";
}): Promise<TokenExchangeAttempt> {
  const body = new URLSearchParams({
    grant_type: "authorization_code",
    code: params.code,
    redirect_uri: params.redirectUri,
    code_verifier: params.verifier,
  });

  const headers: Record<string, string> = {
    "Content-Type": "application/x-www-form-urlencoded",
    Accept: "application/json",
  };

  if (params.authMethod === "basic") {
    const basic = Buffer.from(
      `${encodeURIComponent(params.clientId)}:${encodeURIComponent(
        params.clientSecret
      )}`,
      "utf8"
    ).toString("base64");
    headers.Authorization = `Basic ${basic}`;
  } else if (params.authMethod === "post") {
    body.set("client_id", params.clientId);
    body.set("client_secret", params.clientSecret);
  } else {
    body.set("client_id", params.clientId);
  }

  const res = await fetch(params.tokenUrl, {
    method: "POST",
    headers,
    body: body.toString(),
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });

  const rawText = await res.text();
  let data: TokenExchangeAttempt["data"] = null;
  try {
    data = rawText
      ? (JSON.parse(rawText) as TokenExchangeAttempt["data"])
      : null;
  } catch {
    data = null;
  }
  return { ok: res.ok, status: res.status, data, rawText };
}

export async function GET(req: Request) {
  const appBase = getAppBaseUrl(req);
  const { searchParams } = new URL(req.url);
  const code = searchParams.get("code");
  const state = searchParams.get("state");
  const oauthError = searchParams.get("error");

  const jar = await cookies();
  const rawState = jar.get(SSE_OAUTH_STATE_COOKIE)?.value;
  const saved = rawState ? decryptCookie<SseStatePayload>(rawState) : null;
  const target = sanitizeNextPath(saved?.nextPath, "/");

  const fail = (msg: string) => {
    const res = NextResponse.redirect(
      new URL(`/sign-in?error=${encodeURIComponent(msg)}`, appBase)
    );
    res.headers.set("Cache-Control", "private, no-store");
    res.cookies.delete(SSE_OAUTH_STATE_COOKIE);
    return res;
  };

  if (oauthError) {
    return fail(
      searchParams.get("error_description") ||
        `SSE Accounts sign-in cancelled (${oauthError}).`
    );
  }
  if (!code || !state) {
    return fail("Missing authorization code or state from SSE Accounts.");
  }
  if (!saved || saved.state !== state) {
    return fail("Sign-in session expired. Please try again.");
  }

  const clientId = getSseClientId();
  const clientSecret = getSseClientSecret();
  if (!clientId) return fail("SSE_CLIENT_ID is not configured.");

  const redirectUri = saved.redirectUri || `${appBase}/api/auth/callback/sse`;
  const accountsBase = getAccountsBaseUrl();
  const tokenUrl = `${accountsBase}/api/auth/oauth2/token`;

  let attempt: TokenExchangeAttempt;
  try {
    attempt = await exchangeToken({
      tokenUrl,
      code,
      redirectUri,
      verifier: saved.verifier,
      clientId,
      clientSecret,
      authMethod: clientSecret ? "basic" : "none",
    });

    if (
      !attempt.ok &&
      clientSecret &&
      (attempt.status === 400 || attempt.status === 401) &&
      attempt.data?.error === "invalid_client"
    ) {
      const postAttempt = await exchangeToken({
        tokenUrl,
        code,
        redirectUri,
        verifier: saved.verifier,
        clientId,
        clientSecret,
        authMethod: "post",
      });
      if (postAttempt.ok) attempt = postAttempt;
    }
  } catch (err) {
    console.error("[sse-science-oauth] token request error:", err);
    return fail("Could not reach SSE Accounts to complete sign-in.");
  }

  if (!attempt.ok || !attempt.data?.access_token) {
    const errCode = attempt.data?.error || `HTTP_${attempt.status}`;
    const errDesc =
      attempt.data?.error_description || attempt.data?.message || "";
    return fail(
      `Could not exchange SSE Accounts code (${
        errDesc ? `${errCode}: ${errDesc}` : errCode
      }).`
    );
  }

  let userRes: Response;
  try {
    userRes = await fetch(`${accountsBase}/api/auth/oauth2/userinfo`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${attempt.data.access_token}`,
        Accept: "application/json",
      },
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    });
  } catch {
    return fail("Could not reach SSE Accounts to load your profile.");
  }

  if (!userRes.ok) {
    return fail(`Could not load SSE Accounts profile (HTTP ${userRes.status}).`);
  }

  const claims = (await userRes.json()) as Record<string, unknown>;
  const sub = String(claims.sub || "").trim();
  if (!sub) return fail("Invalid SSE Accounts user payload.");

  const email =
    typeof claims.email === "string" && claims.email.trim()
      ? claims.email.trim().toLowerCase()
      : `${sub}@sse-world.local`;
  const username =
    typeof claims.username === "string" && claims.username.trim()
      ? claims.username.trim()
      : null;
  const picture =
    typeof claims.picture === "string"
      ? claims.picture
      : typeof claims.image === "string"
        ? claims.image
        : null;
  const sseRole =
    typeof claims.sse_role === "string" ? claims.sse_role : "member";
  const sseRoles = Array.isArray(claims.sse_roles)
    ? claims.sse_roles.map(String)
    : [sseRole];
  const ssePermissions = Array.isArray(claims.sse_permissions)
    ? claims.sse_permissions.map(String)
    : [];

  const isAdmin = resolveIsAdmin({
    email,
    username,
    sseRole,
    sseRoles,
    ssePermissions,
  });

  const session: StoredSseSession = {
    user: {
      sub,
      name: String(
        claims.name || claims.preferred_username || username || email
      ),
      username,
      email,
      image: picture,
      discordId:
        typeof claims.discord_id === "string" ? claims.discord_id : null,
      sseRole,
      sseRoles,
      ssePermissions,
      isAdmin,
    },
    accessToken: attempt.data.access_token,
    refreshToken: attempt.data.refresh_token || null,
    expiresAt: Date.now() + 1000 * 60 * 60 * 24 * 30,
  };

  const res = NextResponse.redirect(new URL(target, appBase));
  res.headers.set("Cache-Control", "private, no-store");
  res.cookies.delete(SSE_OAUTH_STATE_COOKIE);
  res.cookies.set(
    SSE_SESSION_COOKIE,
    encryptCookie(session),
    getCookieOptions(60 * 60 * 24 * 30, req)
  );
  return res;
}
