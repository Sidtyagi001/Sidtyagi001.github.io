import type { RepoItem } from "./types";

export const DEFAULT_GITHUB_USERNAME = "Sidtyagi001";
export const CACHE_TTL_MS = 60_000;
export const NEW_REPO_DAYS = 14;

export interface RawGitHubRepo {
  id: number;
  name: string;
  full_name: string;
  description: string | null;
  html_url: string;
  homepage: string | null;
  language: string | null;
  topics?: string[];
  stargazers_count: number;
  forks_count: number;
  updated_at: string;
  pushed_at: string;
  created_at: string;
  fork: boolean;
  archived: boolean;
  disabled?: boolean;
  private?: boolean;
  has_pages?: boolean;
  default_branch?: string;
}

export function normalizeDemoUrl(
  repo: Pick<RawGitHubRepo, "homepage" | "has_pages" | "name">,
  username = DEFAULT_GITHUB_USERNAME
): { demoUrl: string | null; demoSource: "homepage" | "github-pages" | null } {
  const rawHome = repo.homepage?.trim();
  if (rawHome) {
    const candidate = /^https?:\/\//i.test(rawHome)
      ? rawHome
      : `https://${rawHome}`;
    try {
      const parsed = new URL(candidate);
      if (
        (parsed.protocol === "https:" || parsed.protocol === "http:") &&
        !["localhost", "127.0.0.1"].includes(parsed.hostname)
      ) {
        return { demoUrl: parsed.toString(), demoSource: "homepage" };
      }
    } catch {
      // Ignore malformed homepage URLs
    }
  }

  const lowerName = repo.name.toLowerCase();
  const isUserPagesRepo = lowerName === `${username.toLowerCase()}.github.io`;
  if (repo.has_pages && !isUserPagesRepo) {
    return {
      demoUrl: `https://${username.toLowerCase()}.github.io/${repo.name}/`,
      demoSource: "github-pages",
    };
  }

  return { demoUrl: null, demoSource: null };
}

export function isNewRepo(createdAt: string, nowMs = Date.now()): boolean {
  const created = Date.parse(createdAt);
  if (Number.isNaN(created)) return false;
  const ageMs = nowMs - created;
  return ageMs >= 0 && ageMs <= NEW_REPO_DAYS * 24 * 60 * 60 * 1000;
}

export function shouldIncludeRepo(
  repo: RawGitHubRepo,
  username = DEFAULT_GITHUB_USERNAME
): boolean {
  if (repo.fork || repo.archived || repo.disabled || repo.private) {
    return false;
  }
  const topics = (repo.topics ?? []).map((t) => t.toLowerCase());
  if (topics.includes("hide")) {
    return false;
  }
  // Keep the portfolio repo itself hidden if tagged hide; otherwise allow or show
  void username;
  return true;
}

export function stripMarkdownToSummary(
  markdown: string,
  maxLength = 300
): string | null {
  if (!markdown || !markdown.trim()) return null;

  const lines = markdown
    .replace(/\r\n/g, "\n")
    // Remove fenced code blocks
    .replace(/```[\s\S]*?```/g, " ")
    // Remove HTML comments & tags
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<[^>]+>/g, " ")
    // Remove images
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .split("\n");

  const cleanedParagraphs: string[] = [];
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;
    // Skip badges-only lines, rules, and heading-only lines at top
    if (/^[-*_]{3,}$/.test(line)) continue;
    if (/^#+\s*/.test(line)) continue;
    if (/^\[!\[/.test(line)) continue;
    if (/^\|.*\|$/.test(line)) continue;

    const stripped = line
      .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
      .replace(/[*_`~>]+/g, "")
      .replace(/\s+/g, " ")
      .trim();

    if (stripped.length >= 20) {
      cleanedParagraphs.push(stripped);
    }
    if (cleanedParagraphs.join(" ").length >= maxLength) {
      break;
    }
  }

  const combined = cleanedParagraphs.join(" ").replace(/\s+/g, " ").trim();
  if (!combined) return null;
  if (combined.length <= maxLength) return combined;

  const truncated = combined.slice(0, maxLength);
  const lastSpace = truncated.lastIndexOf(" ");
  return `${(lastSpace > 120 ? truncated.slice(0, lastSpace) : truncated).trim()}…`;
}

export function normalizeRepos(
  rawRepos: RawGitHubRepo[],
  readmeMap: Map<string, string | null> = new Map(),
  username = DEFAULT_GITHUB_USERNAME
): RepoItem[] {
  const nowMs = Date.now();
  const normalized: RepoItem[] = rawRepos
    .filter((repo) => shouldIncludeRepo(repo, username))
    .map((repo) => {
      const topics = (repo.topics ?? []).map((t) => t.toLowerCase());
      const isFeatured = topics.includes("featured");
      const { demoUrl, demoSource } = normalizeDemoUrl(repo, username);

      return {
        id: repo.id,
        name: repo.name,
        fullName: repo.full_name,
        description: repo.description?.trim() || null,
        readmeSummary: readmeMap.get(repo.full_name) ?? null,
        htmlUrl: repo.html_url,
        demoUrl,
        demoSource,
        language: repo.language || null,
        topics: repo.topics ?? [],
        stars: repo.stargazers_count ?? 0,
        forks: repo.forks_count ?? 0,
        updatedAt: repo.updated_at,
        pushedAt: repo.pushed_at,
        createdAt: repo.created_at,
        isFeatured,
        isNew: isNewRepo(repo.created_at, nowMs),
        hasPages: Boolean(repo.has_pages),
        defaultBranch: repo.default_branch || "main",
      };
    });

  // Featured repos first, then most recently pushed
  normalized.sort((a, b) => {
    if (a.isFeatured !== b.isFeatured) return a.isFeatured ? -1 : 1;
    const dateA = Date.parse(a.pushedAt || a.updatedAt) || 0;
    const dateB = Date.parse(b.pushedAt || b.updatedAt) || 0;
    return dateB - dateA;
  });

  return normalized;
}

export function parseNextLink(linkHeader: string | null): string | null {
  if (!linkHeader) return null;
  const parts = linkHeader.split(",");
  for (const part of parts) {
    const match = part.match(/<([^>]+)>;\s*rel="next"/);
    if (match) return match[1];
  }
  return null;
}

export function formatShortDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Unknown";
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function formatSyncTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
  });
}
