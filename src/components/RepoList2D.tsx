"use client";

import { ArrowRight, ExternalLink, Globe, Star } from "lucide-react";
import { formatShortDate } from "@/lib/github";
import type { RepoItem } from "@/lib/types";

interface RepoList2DProps {
  repos: RepoItem[];
  newlyAddedIds: Set<number>;
  onSelectRepo: (repo: RepoItem) => void;
}

export function RepoList2D({
  repos,
  newlyAddedIds,
  onSelectRepo,
}: RepoList2DProps) {
  if (repos.length === 0) {
    return (
      <div className="bbox-panel p-8 text-center">
        <p className="font-mono-hud text-xs text-[#98b0ad]">
          No repositories match the current filter.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {repos.map((repo) => {
        const isFresh = repo.isNew || newlyAddedIds.has(repo.id);
        return (
          <article
            key={repo.id}
            className={`bbox-panel bbox-panel-hover flex flex-col justify-between p-5 ${
              newlyAddedIds.has(repo.id) ? "animate-node-enter" : ""
            } ${repo.isFeatured ? "border-[#39ff14]/45" : ""}`}
          >
            <div>
              <div className="flex items-start justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  {repo.isFeatured && (
                    <span className="font-mono-hud bg-[#39ff14] px-1.5 py-0.5 text-[10px] font-bold tracking-[0.1em] text-[#05070a]">
                      FEATURED
                    </span>
                  )}
                  <span className="font-mono-hud border border-[#00e5ff]/30 bg-[#05070a]/70 px-2 py-0.5 text-[10px] text-[#00e5ff]">
                    {repo.language || "Unlabeled"}
                  </span>
                  {isFresh && (
                    <span className="font-mono-hud bg-[#00e5ff] px-1.5 py-0.5 text-[10px] font-bold tracking-[0.1em] text-[#05070a]">
                      NEW
                    </span>
                  )}
                </div>

                <span className="font-mono-hud flex items-center gap-1 text-[11px] text-[#98b0ad]">
                  <Star className="h-3 w-3 text-[#39ff14]" aria-hidden="true" />
                  {repo.stars}
                </span>
              </div>

              <h3 className="font-display mt-3 text-lg font-bold tracking-tight text-[#e6f2f0]">
                <button
                  type="button"
                  onClick={() => onSelectRepo(repo)}
                  className="text-left transition-colors hover:text-[#39ff14]"
                >
                  {repo.name}
                </button>
              </h3>

              <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-[#a6bbb8]">
                {repo.description ||
                  "No description provided for this repository."}
              </p>

              {repo.topics.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {repo.topics.slice(0, 5).map((topic) => (
                    <span
                      key={topic}
                      className="font-mono-hud border border-[#00e5ff]/18 bg-[#05070a]/60 px-1.5 py-0.5 text-[10px] text-[#98b0ad]"
                    >
                      #{topic}
                    </span>
                  ))}
                  {repo.topics.length > 5 && (
                    <span className="font-mono-hud px-1 py-0.5 text-[10px] text-[#98b0ad]">
                      +{repo.topics.length - 5}
                    </span>
                  )}
                </div>
              )}
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#00e5ff]/12 pt-3">
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={() => onSelectRepo(repo)}
                  className="font-mono-hud inline-flex items-center gap-1 text-[11px] font-medium tracking-[0.08em] text-[#00e5ff] transition-colors hover:text-[#39ff14]"
                >
                  <span>Inspect Details</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <span className="font-mono-hud text-[10px] text-[#98b0ad]">
                  {formatShortDate(repo.pushedAt || repo.updatedAt)}
                </span>
              </div>

              <div className="flex items-center gap-3">
                {repo.demoUrl && (
                  <a
                    href={repo.demoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-mono-hud inline-flex items-center gap-1 border border-[#00e5ff]/45 bg-[#00e5ff]/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-[#00e5ff] transition-colors hover:bg-[#00e5ff] hover:text-[#05070a]"
                  >
                    <Globe className="h-3 w-3" aria-hidden="true" />
                    <span>Demo</span>
                  </a>
                )}
                <a
                  href={repo.htmlUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-mono-hud inline-flex items-center gap-1 text-[11px] text-[#98b0ad] transition-colors hover:text-[#39ff14]"
                >
                  <span>Code</span>
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
