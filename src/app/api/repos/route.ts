import { NextResponse } from "next/server";
import {
  CACHE_TTL_MS,
  DEFAULT_GITHUB_USERNAME,
  normalizeRepos,
  parseNextLink,
  stripMarkdownToSummary,
  type RawGitHubRepo,
} from "@/lib/github";
import type { RepoItem, ReposResponse } from "@/lib/types";

export const dynamic = "force-dynamic";

interface ServerCache {
  data: ReposResponse;
  expiresAt: number;
}

interface ReadmeCacheEntry {
  pushedAt: string;
  summary: string | null;
}

let cachedResponse: ServerCache | null = null;
const readmeCache = new Map<string, ReadmeCacheEntry>();

const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

function buildHeaders(): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": "Sidtyagi001-Annotation-Studio/1.0",
  };
  const token = process.env.GITHUB_TOKEN?.trim();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

async function fetchAllRepos(
  username: string,
  headers: Record<string, string>
): Promise<RawGitHubRepo[]> {
  const all: RawGitHubRepo[] = [];
  let url: string | null =
    `https://api.github.com/users/${encodeURIComponent(username)}/repos?per_page=100&sort=updated&type=owner`;

  let page = 0;
  const maxPages = 10;

  while (url && page < maxPages) {
    page += 1;
    const res = await fetch(url, {
      headers,
      cache: "no-store",
    });

    if (!res.ok) {
      const remaining = res.headers.get("x-ratelimit-remaining");
      const message =
        res.status === 403 && remaining === "0"
          ? "GitHub API rate limit exceeded"
          : `GitHub API returned HTTP ${res.status}`;
      throw new Error(message);
    }

    const batch = (await res.json()) as RawGitHubRepo[];
    if (!Array.isArray(batch) || batch.length === 0) break;
    all.push(...batch);
    url = parseNextLink(res.headers.get("link"));
  }

  return all;
}

async function fetchReadmeSummary(
  repo: RawGitHubRepo,
  headers: Record<string, string>
): Promise<string | null> {
  const cached = readmeCache.get(repo.full_name);
  if (cached && cached.pushedAt === repo.pushed_at) {
    return cached.summary;
  }

  try {
    const res = await fetch(
      `https://api.github.com/repos/${repo.full_name}/readme`,
      {
        headers: {
          ...headers,
          Accept: "application/vnd.github.raw+json",
        },
        cache: "no-store",
      }
    );

    if (res.status === 404) {
      readmeCache.set(repo.full_name, {
        pushedAt: repo.pushed_at,
        summary: null,
      });
      return null;
    }

    if (!res.ok) {
      return cached?.summary ?? null;
    }

    const markdown = await res.text();
    const summary = stripMarkdownToSummary(markdown, 320);
    readmeCache.set(repo.full_name, {
      pushedAt: repo.pushed_at,
      summary,
    });
    return summary;
  } catch {
    return cached?.summary ?? null;
  }
}

async function mapWithConcurrency<T, R>(
  items: T[],
  limit: number,
  fn: (item: T) => Promise<R>
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let index = 0;

  async function worker() {
    while (index < items.length) {
      const current = index++;
      results[current] = await fn(items[current]);
    }
  }

  const workers = Array.from(
    { length: Math.min(limit, items.length) },
    () => worker()
  );
  await Promise.all(workers);
  return results;
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function GET(request: Request) {
  const username =
    process.env.GITHUB_USERNAME?.trim() || DEFAULT_GITHUB_USERNAME;
  const url = new URL(request.url);
  const forceRefresh = url.searchParams.get("refresh") === "1";

  const now = Date.now();
  if (!forceRefresh && cachedResponse && cachedResponse.expiresAt > now) {
    return NextResponse.json(
      {
        ...cachedResponse.data,
        source: "cache",
      } satisfies ReposResponse,
      {
        headers: {
          ...CORS_HEADERS,
          "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120",
        },
      }
    );
  }

  try {
    const headers = buildHeaders();
    const rawRepos = await fetchAllRepos(username, headers);

    // Fetch README summaries with bounded concurrency (skipping forks/archived/hidden)
    const visibleRaw = rawRepos.filter(
      (r) =>
        !r.fork &&
        !r.archived &&
        !r.disabled &&
        !(r.topics ?? []).some((t) => t.toLowerCase() === "hide")
    );

    const readmeMap = new Map<string, string | null>();
    const hasToken = Boolean(process.env.GITHUB_TOKEN?.trim());
    // When unauthenticated, only fetch READMEs for cached or top 6 repos to stay safe within 60 req/hr
    const readmeTargets = hasToken ? visibleRaw : visibleRaw.slice(0, 6);

    await mapWithConcurrency(readmeTargets, 5, async (repo) => {
      const summary = await fetchReadmeSummary(repo, headers);
      readmeMap.set(repo.full_name, summary);
    });

    const repos: RepoItem[] = normalizeRepos(rawRepos, readmeMap, username);
    const payload: ReposResponse = {
      username,
      repos,
      total: repos.length,
      fetchedAt: new Date().toISOString(),
      source: "server-api",
      stale: false,
    };

    cachedResponse = {
      data: payload,
      expiresAt: now + CACHE_TTL_MS,
    };

    return NextResponse.json(payload, {
      headers: {
        ...CORS_HEADERS,
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120",
      },
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to sync with GitHub API";

    if (cachedResponse) {
      return NextResponse.json(
        {
          ...cachedResponse.data,
          source: "stale-fallback",
          stale: true,
          warning: `${message}. Showing last good snapshot.`,
        } satisfies ReposResponse,
        {
          status: 200,
          headers: {
            ...CORS_HEADERS,
            "Cache-Control": "public, s-maxage=15, stale-while-revalidate=60",
          },
        }
      );
    }

    return NextResponse.json(
      {
        username,
        repos: [],
        total: 0,
        fetchedAt: new Date().toISOString(),
        source: "stale-fallback",
        stale: true,
        warning: message,
      } satisfies ReposResponse,
      {
        status: 502,
        headers: CORS_HEADERS,
      }
    );
  }
}
