"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Calendar,
  ExternalLink,
  GitBranch,
  Globe,
  Star,
  Tag,
  X,
} from "lucide-react";
import { fetchRawReadmeSummary } from "@/hooks/useRepos";
import type { RepoItem } from "@/lib/types";

interface RepoDetailPanelProps {
  repo: RepoItem | null;
  isNewlyDiscovered: boolean;
  onClose: () => void;
  onReadmeLoaded: (repoId: number, summary: string) => void;
}

function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Unknown";
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function RepoDetailPanel({
  repo,
  isNewlyDiscovered,
  onClose,
  onReadmeLoaded,
}: RepoDetailPanelProps) {
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const [loadingReadme, setLoadingReadme] = useState(false);

  useEffect(() => {
    if (!repo) return;
    closeBtnRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [repo, onClose]);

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

  const showNew = repo ? repo.isNew || isNewlyDiscovered : false;

  return (
    <AnimatePresence>
      {repo && (
        <>
          <motion.div
            key="repo-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 z-40 bg-black/45 backdrop-blur-[2px] md:bg-black/20 md:backdrop-blur-0"
            aria-hidden="true"
          />

          <motion.aside
            key={repo.id}
            role="dialog"
            aria-modal="true"
            aria-labelledby="repo-panel-title"
            initial={{ x: "100%", opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: "100%", opacity: 0 }}
            transition={{ type: "spring", stiffness: 280, damping: 28 }}
            className="fixed right-0 top-0 z-50 flex h-full w-full max-w-md flex-col border-l border-[#00e5ff]/35 bg-[#05070a]/95 p-6 shadow-[-12px_0_40px_rgba(0,0,0,0.65)] backdrop-blur-xl"
          >
            {/* Header label strip */}
            <div className="mb-4 flex items-center justify-between border-b border-[#00e5ff]/20 pb-3">
              <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] uppercase tracking-wider">
                <span className="border border-[#39ff14]/60 bg-[#39ff14]/15 px-2 py-0.5 text-[#39ff14]">
                  object: repository
                </span>
                {repo.isFeatured && (
                  <span className="border border-[#39ff14] bg-[#39ff14] px-2 py-0.5 font-bold text-[#05070a]">
                    featured
                  </span>
                )}
                {showNew && (
                  <span className="border border-[#00e5ff] bg-[#00e5ff] px-2 py-0.5 font-bold text-[#05070a]">
                    NEW
                  </span>
                )}
              </div>

              <button
                ref={closeBtnRef}
                type="button"
                onClick={onClose}
                aria-label="Close repository details"
                className="flex h-8 w-8 items-center justify-center border border-[#00e5ff]/30 text-[#cfe7e4] transition-colors hover:border-[#39ff14] hover:text-[#39ff14]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto pr-1">
              <h2
                id="repo-panel-title"
                className="break-words text-2xl font-bold tracking-tight text-[#e6f2f0]"
              >
                {repo.name}
              </h2>
              <p className="mt-1 font-mono text-xs text-[#8ea3a8]">
                {repo.fullName}
              </p>

              {/* Metadata row */}
              <div className="mt-5 grid grid-cols-3 gap-2 font-mono text-xs">
                <div className="border border-[#00e5ff]/20 bg-[#0a1016]/80 p-2.5">
                  <div className="flex items-center gap-1 text-[#8ea3a8]">
                    <Star className="h-3.5 w-3.5 text-[#39ff14]" />
                    Stars
                  </div>
                  <div className="mt-1 text-sm font-semibold text-[#e6f2f0]">
                    {repo.stars}
                  </div>
                </div>
                <div className="border border-[#00e5ff]/20 bg-[#0a1016]/80 p-2.5">
                  <div className="flex items-center gap-1 text-[#8ea3a8]">
                    <GitBranch className="h-3.5 w-3.5 text-[#00e5ff]" />
                    Language
                  </div>
                  <div className="mt-1 truncate text-sm font-semibold text-[#e6f2f0]">
                    {repo.language ?? "N/A"}
                  </div>
                </div>
                <div className="border border-[#00e5ff]/20 bg-[#0a1016]/80 p-2.5">
                  <div className="flex items-center gap-1 text-[#8ea3a8]">
                    <Calendar className="h-3.5 w-3.5 text-[#00e5ff]" />
                    Updated
                  </div>
                  <div className="mt-1 truncate text-[11px] font-semibold text-[#e6f2f0]">
                    {formatDate(repo.pushedAt)}
                  </div>
                </div>
              </div>

              {/* Description */}
              <section className="mt-6">
                <h3 className="font-mono text-[11px] uppercase tracking-widest text-[#00e5ff]">
                  Description
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#d7e8e5]">
                  {repo.description || "No description provided on GitHub."}
                </p>
              </section>

              {/* README summary */}
              <section className="mt-6">
                <h3 className="font-mono text-[11px] uppercase tracking-widest text-[#39ff14]">
                  README Summary
                </h3>
                <div className="bbox-panel mt-2 p-3.5 text-sm leading-relaxed text-[#cfe7e4]">
                  {loadingReadme
                    ? "Scanning README.md..."
                    : repo.readmeSummary ||
                      "No README summary available for this repository."}
                </div>
              </section>

              {/* Topics */}
              <section className="mt-6">
                <h3 className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-widest text-[#8ea3a8]">
                  <Tag className="h-3.5 w-3.5 text-[#00e5ff]" />
                  Topics
                </h3>
                {repo.topics.length > 0 ? (
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {repo.topics.map((topic) => (
                      <span
                        key={topic}
                        className={`border px-2 py-0.5 font-mono text-[11px] ${
                          topic.toLowerCase() === "featured"
                            ? "border-[#39ff14]/60 bg-[#39ff14]/10 text-[#39ff14]"
                            : "border-[#00e5ff]/25 bg-[#0a1016] text-[#cfe7e4]"
                        }`}
                      >
                        #{topic}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="mt-2 font-mono text-xs text-[#8ea3a8]">
                    No topics tagged.
                  </p>
                )}
              </section>
            </div>

            {/* Footer CTAs */}
            <div className="mt-6 flex flex-col gap-2.5 border-t border-[#00e5ff]/20 pt-4 sm:flex-row">
              <a
                href={repo.htmlUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex flex-1 items-center justify-center gap-2 border border-[#39ff14] bg-[#39ff14] px-4 py-2.5 font-mono text-xs font-bold uppercase tracking-wider text-[#05070a] transition-colors hover:bg-[#52ff30]"
              >
                View Code
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
              {repo.demoUrl && (
                <a
                  href={repo.demoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex flex-1 items-center justify-center gap-2 border border-[#00e5ff] bg-[#00e5ff]/10 px-4 py-2.5 font-mono text-xs font-bold uppercase tracking-wider text-[#00e5ff] transition-colors hover:bg-[#00e5ff]/20"
                >
                  <Globe className="h-3.5 w-3.5" />
                  Live Demo
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
