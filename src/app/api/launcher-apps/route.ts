import { NextResponse } from "next/server";
import { getAccountsBaseUrl } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export interface LauncherAppItem {
  id: string;
  name: string;
  href: string;
  domain: string;
  description: string;
  badge: string | null;
  icon: string | null;
  iconSvg: string | null;
  accent: string;
}

interface CacheEntry {
  apps: LauncherAppItem[];
  totalCount: number;
  accountsUrl: string;
  directoryUrl: string;
  expiresAt: number;
}

declare global {
  // eslint-disable-next-line no-var
  var _sseScienceLauncherCache: CacheEntry | undefined;
}

function sanitizeSvg(raw: string): string | null {
  const t = raw.trim();
  if (!/<svg[\s>]/i.test(t) || !/<\/svg>/i.test(t)) return null;
  return t
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, "")
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "");
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const fresh = searchParams.get("fresh") === "1";

  if (
    !fresh &&
    globalThis._sseScienceLauncherCache &&
    Date.now() < globalThis._sseScienceLauncherCache.expiresAt
  ) {
    return NextResponse.json(globalThis._sseScienceLauncherCache, {
      headers: {
        "Cache-Control": "public, max-age=60, s-maxage=300, stale-while-revalidate=300",
      },
    });
  }

  const accountsUrl = getAccountsBaseUrl();
  const directoryUrl = `${accountsUrl}/apps`;

  try {
    const res = await fetch(`${accountsUrl}/api/apps`, {
      cache: "no-store",
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(7_000),
    });
    if (res.ok) {
      const json = (await res.json()) as {
        launcherApps?: Array<Record<string, unknown>>;
        apps?: Array<Record<string, unknown>>;
        totalApps?: number;
      };
      const raw = Array.isArray(json.launcherApps)
        ? json.launcherApps
        : Array.isArray(json.apps)
          ? json.apps
          : [];
      const apps: LauncherAppItem[] = raw.slice(0, 6).map((r, i) => ({
        id: String(r.slug || r.id || `app-${i}`),
        name: String(r.name || "SSE App"),
        href: String(r.href || accountsUrl),
        domain: String(r.domain || ""),
        description: String(r.description || ""),
        badge: typeof r.badge === "string" ? r.badge : null,
        icon: typeof r.icon === "string" && /^https?:\/\//i.test(r.icon) ? r.icon : null,
        iconSvg:
          typeof r.iconSvg === "string" ? sanitizeSvg(r.iconSvg) : null,
        accent:
          typeof r.accent === "string" && /^#[0-9a-f]{6}$/i.test(r.accent)
            ? r.accent
            : "#3aefb6",
      }));

      const entry: CacheEntry = {
        apps,
        totalCount: Number(json.totalApps || apps.length),
        accountsUrl,
        directoryUrl,
        expiresAt: Date.now() + 300_000,
      };
      globalThis._sseScienceLauncherCache = entry;
      return NextResponse.json(entry, {
        headers: {
          "Cache-Control": "public, max-age=60, s-maxage=300, stale-while-revalidate=300",
        },
      });
    }
  } catch {
    /* graceful fallback */
  }

  return NextResponse.json(
    {
      apps: [
        {
          id: "sse-accounts",
          name: "SSE Accounts",
          href: accountsUrl,
          domain: new URL(accountsUrl).hostname,
          description: "Central SSE Identity & OAuth SSO",
          badge: "Identity",
          icon: null,
          iconSvg: null,
          accent: "#22c55e",
        },
      ],
      totalCount: 1,
      accountsUrl,
      directoryUrl,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
