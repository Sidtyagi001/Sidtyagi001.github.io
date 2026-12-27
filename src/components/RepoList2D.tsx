"use client";

import { ExternalLink, Globe, Star } from "lucide-react";
import type { RepoItem } from "@/lib/types";

interface RepoList2DProps {
  repos: RepoItem[];
  loading: boolean;
  newlyDiscoveredIds: Set<number>;
  onSelectRepo: (repo: RepoItem) => void;
}

export function RepoList2D({
  repos,
  loading,
  newlyDiscoveredIds,
  onSelectRepo,
}: RepoList2DProps) {
  if (loading && repos.length === 0) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="bbox-panel h-40 animate-pulse bg-[#0a1016]/60 p-4"
          />
        ))}
      </div>
    );
  }

  if (repos.length === 0) {
    return (
      <div className="bbox-panel p-8 text-center font-mono text-sm text-[#8ea3a8]">
        No matching public repositories found for the current filter.
      </div>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {repos.map((repo) => {
        const isNew = repo.isNew || newlyDiscoveredIds.has(repo.id);
        return (
          <article
            key={repo.id}
            className={`bbox-panel group flex flex-col justify-between p-5 transition-transform duration-200 hover:-translate-y-0.5 hover:border-[#39ff14]/70 ${
              repo.isFeatured
                ? "sm:col-span-2 lg:col-span-2 border-[#39ff14]/45"
                : ""
            }`}
          >
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10px] uppercase">
                  {repo.isFeatured && (
                    <span className="bg-[#39ff14] px-1.5 py-0.5 font-bold text-[#05070a]">
                      featured
                    </span>
                  )}
                  {isNew && (
                    <span className="bg-[#00e5ff] px-1.5 py-0.5 font-bold text-[#05070a]">
                      NEW
                    </span>
                  )}
                  {repo.language && (
                    <span className="border border-[#00e5ff]/30 px-1.5 py-0.5 text-[#00e5ff]">
                      {repo.language}
                    </span>
                  )}
                </div>

                <span className="inline-flex items-center gap-1 font-mono text-xs text-[#8ea3a8]">
                  <Star className="h-3.5 w-3.5 text-[#39ff14]" />
                  {repo.stars}
                </span>
              </div>

              <button
                type="button"
                onClick={() => onSelectRepo(repo)}
                className="mt-3 block text-left text-lg font-bold text-[#e6f2f0] transition-colors group-hover:text-[#39ff14]"
              >
                {repo.name}
              </button>

              <p className="mt-2 line-clamp-2 text-sm text-[#a6bbb8]">
                {repo.description ||
                  repo.readmeSummary ||
                  "No description provided."}
              </p>

              {repo.topics.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1">
                  {repo.topics.slice(0, 5).map((topic) => (
                    <span
                      key={topic}
                      className="border border-[#00e5ff]/20 bg-[#05070a] px-1.5 py-0.5 font-mono text-[10px] text-[#8ea3a8]"
                    >
                      #{topic}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#00e5ff]/15 pt-3 font-mono text-xs">
              <button
                type="button"
                onClick={() => onSelectRepo(repo)}
                className="text-[#00e5ff] underline-offset-4 hover:text-[#39ff14] hover:underline"
              >
                Inspect Details →
              </button>

              <div className="flex items-center gap-3">
                {repo.demoUrl && (
                  <a
                    href={repo.demoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Open live demo for ${repo.name}`}
                    className="inline-flex items-center gap-1 border border-[#00e5ff]/40 bg-[#00e5ff]/10 px-1.5 py-0.5 text-[10px] font-bold uppercase text-[#00e5ff] hover:bg-[#00e5ff] hover:text-[#05070a]"
                  >
                    <Globe className="h-3 w-3" />
                    Demo
                  </a>
                )}
                <a
                  href={repo.htmlUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Open ${repo.name} on GitHub`}
                  className="inline-flex items-center gap-1 text-[#8ea3a8] hover:text-[#e6f2f0]"
                >
                  Code
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
