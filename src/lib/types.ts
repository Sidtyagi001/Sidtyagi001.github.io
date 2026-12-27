export interface RepoItem {
  id: number;
  name: string;
  fullName: string;
  description: string | null;
  readmeSummary: string | null;
  htmlUrl: string;
  demoUrl: string | null;
  demoSource: "homepage" | "github-pages" | null;
  language: string | null;
  topics: string[];
  stars: number;
  forks: number;
  updatedAt: string;
  pushedAt: string;
  createdAt: string;
  isFeatured: boolean;
  isNew: boolean;
  hasPages: boolean;
  defaultBranch: string;
}

export interface ReposResponse {
  username: string;
  repos: RepoItem[];
  total: number;
  fetchedAt: string;
  source: "server-api" | "client-github-api" | "cache" | "stale-fallback";
  stale: boolean;
  warning?: string;
}

export type ViewMode = "3d" | "2d";
