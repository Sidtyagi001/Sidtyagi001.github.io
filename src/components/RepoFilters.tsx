"use client";

import { Globe, RefreshCw } from "lucide-react";

interface RepoFiltersProps {
  languages: string[];
  topics: string[];
  selectedLanguage: string;
  selectedTopic: string;
  onlyWithDemo: boolean;
  demoCount: number;
  totalCount: number;
  visibleCount: number;
  refreshing: boolean;
  fetchedAt: string | null;
  error: string | null;
  onLanguageChange: (lang: string) => void;
  onTopicChange: (topic: string) => void;
  onToggleDemoOnly: () => void;
  onRefresh: () => void;
}

export function RepoFilters({
  languages,
  topics,
  selectedLanguage,
  selectedTopic,
  onlyWithDemo,
  demoCount,
  totalCount,
  visibleCount,
  refreshing,
  fetchedAt,
  error,
  onLanguageChange,
  onTopicChange,
  onToggleDemoOnly,
  onRefresh,
}: RepoFiltersProps) {
  const syncTime = fetchedAt
    ? new Date(fetchedAt).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      })
    : null;

  return (
    <div className="bbox-panel p-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#00e5ff]/15 pb-3">
        <div className="flex items-center gap-2.5 font-mono text-xs">
          <span className="inline-block h-2 w-2 rounded-full bg-[#39ff14] animate-pulse-dot" />
          <span className="text-[#e6f2f0]">
            LIVE SYNC:{" "}
            <strong className="text-[#39ff14]">
              {visibleCount}/{totalCount}
            </strong>{" "}
            repos
          </span>
          {syncTime && (
            <span className="hidden text-[#8ea3a8] sm:inline">
              · {syncTime}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={refreshing}
          className="inline-flex items-center gap-1.5 border border-[#00e5ff]/35 bg-[#0a1016] px-2.5 py-1 font-mono text-[11px] uppercase tracking-wider text-[#00e5ff] transition-colors hover:border-[#39ff14] hover:text-[#39ff14] disabled:opacity-50"
        >
          <RefreshCw
            className={`h-3 w-3 ${refreshing ? "animate-spin" : ""}`}
          />
          Sync Now
        </button>
      </div>

      {error && (
        <div className="mt-3 border border-[#00e5ff]/30 bg-[#0a1016]/90 px-3 py-2 font-mono text-[11px] text-[#00e5ff]">
          {error}
        </div>
      )}

      {/* Language & topic filters */}
      <div className="mt-3 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 font-mono text-[10px] uppercase tracking-widest text-[#8ea3a8]">
            Lang:
          </span>
          <button
            type="button"
            onClick={() => onLanguageChange("ALL")}
            aria-pressed={selectedLanguage === "ALL"}
            className={`border px-2 py-0.5 font-mono text-[11px] transition-colors ${
              selectedLanguage === "ALL"
                ? "border-[#39ff14] bg-[#39ff14] font-bold text-[#05070a]"
                : "border-[#00e5ff]/25 text-[#cfe7e4] hover:border-[#00e5ff]"
            }`}
          >
            All
          </button>
          {languages.map((lang) => (
            <button
              key={lang}
              type="button"
              onClick={() => onLanguageChange(lang)}
              aria-pressed={selectedLanguage === lang}
              className={`border px-2 py-0.5 font-mono text-[11px] transition-colors ${
                selectedLanguage === lang
                  ? "border-[#39ff14] bg-[#39ff14] font-bold text-[#05070a]"
                  : "border-[#00e5ff]/25 text-[#cfe7e4] hover:border-[#00e5ff]"
              }`}
            >
              {lang}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {demoCount > 0 && (
            <button
              type="button"
              onClick={onToggleDemoOnly}
              aria-pressed={onlyWithDemo}
              className={`inline-flex items-center gap-1.5 border px-2.5 py-1 font-mono text-[11px] transition-colors ${
                onlyWithDemo
                  ? "border-[#00e5ff] bg-[#00e5ff] font-bold text-[#05070a]"
                  : "border-[#00e5ff]/35 text-[#00e5ff] hover:border-[#39ff14] hover:text-[#39ff14]"
              }`}
            >
              <Globe className="h-3 w-3" />
              <span>Demo ({demoCount})</span>
            </button>
          )}

          {topics.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 font-mono text-[10px] uppercase tracking-widest text-[#8ea3a8]">
                Topic:
              </span>
              <select
                aria-label="Filter repositories by topic"
                value={selectedTopic}
                onChange={(e) => onTopicChange(e.target.value)}
                className="border border-[#00e5ff]/35 bg-[#05070a] px-2.5 py-1 font-mono text-[11px] text-[#e6f2f0] focus:border-[#39ff14]"
              >
                <option value="ALL">All topics</option>
                {topics.map((topic) => (
                  <option key={topic} value={topic}>
                    #{topic}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
