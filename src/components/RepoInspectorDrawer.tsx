"use client";

import { useEffect, useState } from "react";
import {
  Calendar,
  Code2,
  ExternalLink,
  GitBranch,
  Globe,
  Star,
  Tag,
  X,
} from "lucide-react";
import { fetchRawReadmeSummary } from "@/hooks/useRepos";
import { formatShortDate } from "@/lib/github";
import type { RepoItem } from "@/lib/types";

interface RepoInspectorDrawerProps {
  repo: RepoItem | null;
  isRecentlySyncedNew: boolean;
  onClose: () => void;
  onReadmeLoaded: (repoId: number, summary: string) => void;
}

export function RepoInspectorDrawer({
  repo,
  isRecentlySyncedNew,
  onClose,
  onReadmeLoaded,
}: RepoInspectorDrawerProps) {
  const [loadingReadme, setLoadingReadme] = useState(false);

  // Close on Escape key
  useEffect(() => {
    if (!repo) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [repo, onClose]);

  // Lazy-fetch README summary from raw.githubusercontent.com if missing
  useEffect(() => {
    if (!repo || repo.readmeSummary) {
      setLoadingReadme(false);
      return;
    }
    let cancelled = false;
    setLoadingReadme(true);
    fetchRawReadmeSummary(repo)
      .then((summary) => {
        if (!cancelled && summary) {
          onReadmeLoaded(repo.id, summary);
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingReadme(false);
      });

    return () => {
      cancelled = true;
    };
  }, [repo, onReadmeLoaded]);

  if (!repo) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="repo-inspector-title"
    >
      {/* Backdrop */}
      <button
        type="button"
        onClick={onClose}
        aria-label="Close inspector"
        className="fixed inset-0 cursor-default bg-[#05070a]/70 backdrop-blur-[2px]"
      />

      {/* Drawer Panel */}
      <aside className="relative z-10 flex h-full w-full max-w-lg flex-col border-l border-[#00e5ff]/35 bg-[#060a0e]/95 shadow-2xl shadow-cyan-950/40 backdrop-blur-xl">
        {/* Top bar */}
        <div className="flex items-start justify-between gap-4 border-b border-[#00e5ff]/15 px-6 py-5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono-hud border border-[#39ff14]/60 bg-[#39ff14]/12 px-2.5 py-1 text-[10px] font-semibold tracking-[0.16em] text-[#39ff14]">
              OBJECT: REPOSITORY
            </span>
            {repo.isFeatured && (
              <span className="font-mono-hud border border-[#39ff14] bg-[#39ff14] px-2 py-1 text-[10px] font-bold tracking-[0.14em] text-[#05070a]">
                FEATURED
              </span>
            )}
            {(repo.isNew || isRecentlySyncedNew) && (
              <span className="font-mono-hud bg-[#00e5ff] px-2 py-1 text-[10px] font-bold tracking-[0.14em] text-[#05070a]">
                NEW
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close repository details"
            className="border border-[#00e5ff]/30 p-1.5 text-[#98b0ad] transition-colors hover:border-[#39ff14] hover:text-[#39ff14]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-6 py-6">
          <h2
            id="repo-inspector-title"
            className="font-display text-2xl font-bold tracking-tight text-[#e6f2f0] sm:text-3xl"
          >
            {repo.name}
          </h2>
          <p className="font-mono-hud mt-1 text-xs text-[#98b0ad]">
            {repo.fullName}
          </p>

          {/* 3 stat boxes */}
          <div className="mt-6 grid grid-cols-3 gap-2.5">
            <div className="border border-[#00e5ff]/20 bg-[#0a1016] p-3">
              <div className="font-mono-hud flex items-center gap-1.5 text-[10px] uppercase tracking-[0.12em] text-[#98b0ad]">
                <Star className="h-3 w-3 text-[#39ff14]" />
                Stars
              </div>
              <div className="font-mono-hud mt-1.5 text-sm font-semibold text-[#e6f2f0]">
                {repo.stars}
              </div>
            </div>
            <div className="border border-[#00e5ff]/20 bg-[#0a1016] p-3">
              <div className="font-mono-hud flex items-center gap-1.5 text-[10px] uppercase tracking-[0.12em] text-[#98b0ad]">
                <GitBranch className="h-3 w-3 text-[#00e5ff]" />
                Language
              </div>
              <div className="font-mono-hud mt-1.5 truncate text-sm font-semibold text-[#e6f2f0]">
                {repo.language || "N/A"}
              </div>
            </div>
            <div className="border border-[#00e5ff]/20 bg-[#0a1016] p-3">
              <div className="font-mono-hud flex items-center gap-1.5 text-[10px] uppercase tracking-[0.12em] text-[#98b0ad]">
                <Calendar className="h-3 w-3 text-[#00e5ff]" />
                Updated
              </div>
              <div className="font-mono-hud mt-1.5 text-xs font-semibold text-[#e6f2f0]">
                {formatShortDate(repo.pushedAt || repo.updatedAt)}
              </div>
            </div>
          </div>

          {/* Description */}
          <section className="mt-7">
            <h3 className="font-mono-hud text-[11px] font-semibold uppercase tracking-[0.18em] text-[#00e5ff]">
              Description
            </h3>
            <p className="mt-2.5 text-sm leading-relaxed text-[#d7e8e5]">
              {repo.description ||
                "No description provided for this repository."}
            </p>
          </section>

          {/* README Summary */}
          <section className="mt-7">
            <h3 className="font-mono-hud text-[11px] font-semibold uppercase tracking-[0.18em] text-[#39ff14]">
              README Summary
            </h3>
            <div className="bbox-panel mt-2.5 p-4">
              {loadingReadme ? (
                <p className="font-mono-hud text-xs text-[#98b0ad]">
                  Scanning README.md...
                </p>
              ) : (
                <p className="text-sm leading-relaxed text-[#d7e8e5]">
                  {repo.readmeSummary ||
                    "No README summary available for this repository."}
                </p>
              )}
            </div>
          </section>

          {/* Topics */}
          <section className="mt-7">
            <h3 className="font-mono-hud flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#98b0ad]">
              <Tag className="h-3 w-3" />
              Topics
            </h3>
            {repo.topics.length > 0 ? (
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {repo.topics.map((topic) => (
                  <span
                    key={topic}
                    className="font-mono-hud border border-[#00e5ff]/25 bg-[#0a1016] px-2 py-1 text-[11px] text-[#00e5ff]"
                  >
                    #{topic}
                  </span>
                ))}
              </div>
            ) : (
              <p className="mt-2 text-xs text-[#98b0ad]">No topics tagged.</p>
            )}
          </section>
        </div>

        {/* Footer CTAs */}
        <div className="border-t border-[#00e5ff]/20 bg-[#05070a]/90 p-5">
          <div className="flex flex-col gap-2.5 sm:flex-row">
            {repo.demoUrl && (
              <a
                href={repo.demoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-mono-hud flex flex-1 items-center justify-center gap-2 border border-[#00e5ff] bg-[#00e5ff]/12 px-4 py-3 text-xs font-bold uppercase tracking-[0.16em] text-[#00e5ff] transition-colors hover:bg-[#00e5ff] hover:text-[#05070a]"
              >
                <Globe className="h-4 w-4" />
                <span>
                  {repo.demoSource === "github-pages"
                    ? "Live Demo (Pages)"
                    : "Live Demo"}
                </span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
            <a
              href={repo.htmlUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="font-mono-hud flex flex-1 items-center justify-center gap-2 bg-[#39ff14] px-4 py-3 text-xs font-bold uppercase tracking-[0.16em] text-[#05070a] transition-colors hover:bg-[#52ff30]"
            >
              <Code2 className="h-4 w-4" />
              <span>View Code</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </aside>
    </div>
  );
}
