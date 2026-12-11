import crypto from "crypto";
import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import type { SseUserSummary } from "./types";

export const SSE_SESSION_COOKIE = "sse_science_session";
export const SSE_OAUTH_STATE_COOKIE = "sse_science_oauth_state";

export interface StoredSseSession {
  user: SseUserSummary;
  accessToken: string;
  refreshToken?: string | null;
  expiresAt: number;
}

function normalizeUrl(raw?: string | null): string {
  const cleaned = (raw || "").trim().replace(/\/+$/, "");
  if (!cleaned) return "";
  return /^https?:\/\//i.test(cleaned) ? cleaned : `https://${cleaned}`;
}

export function sanitizeNextPath(
  raw: string | null | undefined,
  fallback = "/"
): string {
  if (!raw) return fallback;
  const trimmed = raw.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) return fallback;
  if (trimmed.includes("\\") || /[\u0000-\u001f]/.test(trimmed)) return fallback;
  if (trimmed.startsWith("/api/auth")) return fallback;
  return trimmed;
}

export function getAppBaseUrl(req?: NextRequest | Request): string {
  if (req) {
    try {
      const proto = (req.headers.get("x-forwarded-proto") || "https")
        .split(",")[0]
        .trim();
      const host = (req.headers.get("x-forwarded-host") || "")
        .split(",")[0]
        .trim();
      if (host) return `${proto}://${host}`.replace(/\/+$/, "");
      const u = new URL(req.url);
      if (u.origin && u.origin !== "null") return u.origin.replace(/\/+$/, "");
    } catch {
      /* fall back to env */
    }
  }
  return (
    normalizeUrl(process.env.NEXT_PUBLIC_APP_URL) ||
    normalizeUrl(process.env.VERCEL_PROJECT_PRODUCTION_URL) ||
    normalizeUrl(process.env.VERCEL_URL) ||
    "http://localhost:3000"
  );
}

export function getAccountsBaseUrl(): string {
  return (
    normalizeUrl(process.env.SSE_ISSUER_URL) ||
    normalizeUrl(process.env.SSE_ACCOUNTS_URL) ||
    normalizeUrl(process.env.NEXT_PUBLIC_SSE_ACCOUNTS_URL) ||
    "https://sse-account.vercel.app"
  );
}

export function getSseClientId(): string {
  return (
    process.env.SSE_CLIENT_ID ||
    process.env.SSE_OAUTH_CLIENT_ID ||
    ""
  ).trim();
}

export function getSseClientSecret(): string {
  return (
    process.env.SSE_CLIENT_SECRET ||
    process.env.SSE_OAUTH_CLIENT_SECRET ||
    ""
  ).trim();
}

export function isSseOAuthConfigured(): boolean {
  return Boolean(getSseClientId());
}

function getEncryptionKey(): Buffer {
  const raw =
    (process.env.SESSION_SECRET || "").trim() ||
    getSseClientSecret() ||
    "sse-science-dev-fallback-secret-change-in-production";
  return crypto.createHash("sha256").update(raw, "utf8").digest();
}

export function encryptCookie(data: unknown): string {
  const key = getEncryptionKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const plaintext = Buffer.from(JSON.stringify(data), "utf8");
  const encrypted = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, encrypted]).toString("base64url");
}

export function decryptCookie<T>(raw: string): T | null {
  try {
    const buf = Buffer.from(raw, "base64url");
    if (buf.length < 29) return null;
    const iv = buf.subarray(0, 12);
    const tag = buf.subarray(12, 28);
    const data = buf.subarray(28);
    const decipher = crypto.createDecipheriv(
      "aes-256-gcm",
      getEncryptionKey(),
      iv
    );
    decipher.setAuthTag(tag);
    const out = Buffer.concat([decipher.update(data), decipher.final()]);
    return JSON.parse(out.toString("utf8")) as T;
  } catch {
    return null;
  }
}

export function createPkcePair(): { verifier: string; challenge: string } {
  const verifier = crypto.randomBytes(32).toString("base64url");
  const challenge = crypto
    .createHash("sha256")
    .update(verifier, "utf8")
    .digest("base64url");
  return { verifier, challenge };
}

export function getCookieOptions(maxAgeSeconds: number, req?: NextRequest | Request) {
  const isHttps =
    process.env.NODE_ENV === "production" ||
    getAppBaseUrl(req).startsWith("https://");
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: isHttps,
    path: "/",
    maxAge: maxAgeSeconds,
  };
}

export function resolveIsAdmin(user: {
  email?: string | null;
  username?: string | null;
  sseRole?: string | null;
  sseRoles?: string[];
  ssePermissions?: string[];
}): boolean {
  const role = (user.sseRole || "").toLowerCase();
  const roles = (user.sseRoles || []).map((r) => r.toLowerCase());
  const perms = (user.ssePermissions || []).map((p) => p.toLowerCase());

  if (
    role === "admin" ||
    role === "head" ||
    roles.includes("admin") ||
    roles.includes("head") ||
    perms.includes("*") ||
    perms.includes("accounts:admin")
  ) {
    return true;
  }

  const adminEmails = new Set(
    (process.env.ADMIN_EMAILS || "")
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean)
  );
  if (user.email && adminEmails.has(user.email.trim().toLowerCase())) {
    return true;
  }

  const adminUsernames = new Set(
    (process.env.ADMIN_USERNAMES || "")
      .split(",")
      .map((s) => s.trim().toLowerCase().replace(/^@+/, ""))
      .filter(Boolean)
  );
  if (user.username && adminUsernames.has(user.username.trim().toLowerCase())) {
    return true;
  }

  return false;
}

export async function getSseSession(): Promise<StoredSseSession | null> {
  const jar = await cookies();
  const raw = jar.get(SSE_SESSION_COOKIE)?.value;
  if (!raw) return null;
  const parsed = decryptCookie<StoredSseSession>(raw);
  if (!parsed?.user?.sub) return null;
  if (parsed.expiresAt && Date.now() >= parsed.expiresAt) return null;

  // Re-evaluate admin dynamically so env var updates apply immediately
  parsed.user.isAdmin = resolveIsAdmin(parsed.user);
  return parsed;
}
