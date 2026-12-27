"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  CACHE_TTL_MS,
  DEFAULT_GITHUB_USERNAME,
  normalizeRepos,
  parseNextLink,
  stripMarkdownToSummary,
  type RawGitHubRepo,
} from "@/lib/github";
import type { RepoItem, ReposResponse } from "@/lib/types";

const STORAGE_KEY = "sidtyagi001_repos_snapshot_v1";
const POLL_INTERVAL_MS = 60_000;
const FOCUS_THROTTLE_MS = 10_000;

function readCachedSnapshot(): ReposResponse | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ReposResponse;
    if (parsed && Array.isArray(parsed.repos)) {
      return parsed;
    }
  } catch {
    // Ignore storage errors
  }
  return null;
}

function writeCachedSnapshot(snapshot: ReposResponse): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
  } catch {
    // Ignore storage quota errors
  }
}

async function fetchDirectFromGitHub(
  username: string
): Promise<ReposResponse> {
  const all: RawGitHubRepo[] = [];
  let url: string | null =
    `https://api.github.com/users/${encodeURIComponent(username)}/repos?per_page=100&sort=updated&type=owner`;
  let page = 0;

  while (url && page < 5) {
    page += 1;
    const res = await fetch(url, {
      headers: {
        Accept: "application/vnd.github+json",
      },
      cache: "no-store",
    });

    if (!res.ok) {
      const remaining = res.headers.get("x-ratelimit-remaining");
      const msg =
        res.status === 403 && remaining === "0"
          ? "GitHub API rate limit reached (60/hr unauthenticated)"
          : `GitHub API returned HTTP ${res.status}`;
      throw new Error(msg);
    }

    const batch = (await res.json()) as RawGitHubRepo[];
    if (!Array.isArray(batch) || batch.length === 0) break;
    all.push(...batch);
    url = parseNextLink(res.headers.get("link"));
  }

  const repos = normalizeRepos(all, new Map(), username);
  return {
    username,
    repos,
    total: repos.length,
    fetchedAt: new Date().toISOString(),
    source: "client-github-api",
    stale: false,
  };
}

export async function fetchRawReadmeSummary(
  repo: RepoItem
): Promise<string | null> {
  const candidates = [
    `https://raw.githubusercontent.com/${repo.fullName}/${repo.defaultBranch}/README.md`,
    `https://raw.githubusercontent.com/${repo.fullName}/${repo.defaultBranch}/readme.md`,
  ];

  for (const url of candidates) {
    try {
      const res = await fetch(url, { cache: "no-store" });
      if (res.ok) {
        const text = await res.text();
        return stripMarkdownToSummary(text, 340);
      }
    } catch {
      // Try next candidate
    }
  }
  return null;
}

export function useRepos(username = DEFAULT_GITHUB_USERNAME) {
  const [repos, setRepos] = useState<RepoItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [syncing, setSyncing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [stale, setStale] = useState<boolean>(false);
  const [source, setSource] = useState<ReposResponse["source"]>("server-api");
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [newlyAddedIds, setNewlyAddedIds] = useState<Set<number>>(new Set());

  const prevIdsRef = useRef<Set<number> | null>(null);
  const lastFetchTimeRef = useRef<number>(0);
  const inFlightRef = useRef<boolean>(false);

  const applySnapshot = useCallback((snapshot: ReposResponse) => {
    const nextIds = new Set(snapshot.repos.map((r) => r.id));

    if (prevIdsRef.current !== null) {
      const added = new Set<number>();
      for (const id of nextIds) {
        if (!prevIdsRef.current.has(id)) {
          added.add(id);
        }
      }
      if (added.size > 0) {
        setNewlyAddedIds(added);
        // Clear entrance highlight after 6 seconds
        window.setTimeout(() => {
          setNewlyAddedIds((curr) => {
            const copy = new Set(curr);
            for (const id of added) copy.delete(id);
            return copy;
          });
        }, 6000);
      }
    }

    prevIdsRef.current = nextIds;
    setRepos(snapshot.repos);
    setSource(snapshot.source);
    setStale(snapshot.stale);
    setLastSyncedAt(snapshot.fetchedAt);
    setError(snapshot.warning ?? null);

    if (snapshot.repos.length > 0 && !snapshot.stale) {
      writeCachedSnapshot(snapshot);
    }
  }, []);

  const sync = useCallback(
    async (options?: { force?: boolean; silent?: boolean }) => {
      if (inFlightRef.current) return;
      const now = Date.now();
      if (!options?.force && now - lastFetchTimeRef.current < FOCUS_THROTTLE_MS) {
        return;
      }

      inFlightRef.current = true;
      lastFetchTimeRef.current = now;
      if (!options?.silent) setSyncing(true);

      const configuredUrl = process.env.NEXT_PUBLIC_REPOS_API_URL?.trim();
      const isStaticNoBackend =
        process.env.NEXT_PUBLIC_STATIC_EXPORT === "1" && !configuredUrl;

      if (isStaticNoBackend) {
        try {
          const direct = await fetchDirectFromGitHub(username);
          applySnapshot(direct);
        } catch (ghErr) {
          const message =
            ghErr instanceof Error
              ? ghErr.message
              : "Unable to sync GitHub repositories";
          setError(`${message}. Showing last good data.`);
          setStale(true);
          setSource("stale-fallback");
        } finally {
          inFlightRef.current = false;
          setLoading(false);
          setSyncing(false);
        }
        return;
      }

      const apiEndpoint = configuredUrl || "/api/repos";
      const fetchUrl = options?.force
        ? `${apiEndpoint}${apiEndpoint.includes("?") ? "&" : "?"}refresh=1`
        : apiEndpoint;

      try {
        // 1. Try server route (/api/repos or configured remote /api/repos)
        const res = await fetch(fetchUrl, { cache: "no-store" });
        const contentType = res.headers.get("content-type") || "";
        if (res.ok && contentType.includes("application/json")) {
          const data = (await res.json()) as ReposResponse;
          if (Array.isArray(data.repos)) {
            applySnapshot(data);
            return;
          }
        }
        // Fallback if static export host (GitHub Pages) returns 404/HTML for /api/repos
        throw new Error(`API endpoint unavailable (${res.status})`);
      } catch {
        // 2. Fallback to public GitHub REST API (no token shipped to browser)
        try {
          const direct = await fetchDirectFromGitHub(username);
          applySnapshot(direct);
        } catch (ghErr) {
          const message =
            ghErr instanceof Error
              ? ghErr.message
              : "Unable to sync GitHub repositories";
          setError(`${message}. Showing last good data.`);
          setStale(true);
          setSource("stale-fallback");
        }
      } finally {
        inFlightRef.current = false;
        setLoading(false);
        setSyncing(false);
      }
    },
    [applySnapshot, username]
  );

  // Hydrate immediately from last good localStorage snapshot if present
  useEffect(() => {
    const cached = readCachedSnapshot();
    if (cached) {
      applySnapshot({
        ...cached,
        stale: Date.now() - Date.parse(cached.fetchedAt) > CACHE_TTL_MS,
      });
      setLoading(false);
    }
    void sync({ force: false, silent: Boolean(cached) });
  }, [applySnapshot, sync]);

  // Poll every 60 seconds
  useEffect(() => {
    const id = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void sync({ force: false, silent: true });
      }
    }, POLL_INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [sync]);

  // Re-fetch when tab regains focus
  useEffect(() => {
    const onFocus = () => void sync({ force: false, silent: true });
    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        void sync({ force: false, silent: true });
      }
    };
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [sync]);

  const updateRepoReadme = useCallback((repoId: number, summary: string) => {
    setRepos((prev) =>
      prev.map((r) => (r.id === repoId ? { ...r, readmeSummary: summary } : r))
    );
  }, []);

  return {
    repos,
    loading,
    syncing,
    error,
    stale,
    source,
    lastSyncedAt,
    newlyAddedIds,
    syncNow: () => sync({ force: true, silent: false }),
    updateRepoReadme,
  };
}
