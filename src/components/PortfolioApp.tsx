"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowDown,
  AlertTriangle,
  Cpu,
  ExternalLink,
  FileText,
  Github,
  Globe,
  GraduationCap,
  Linkedin,
  Mail,
  RefreshCw,
  ScanEye,
  Sparkles,
  Users,
  Wrench,
} from "lucide-react";
import { PROFILE } from "@/data/profile";
import { useRepos } from "@/hooks/useRepos";
import {
  useIsMobile,
  useReducedMotion,
  useWebGLAvailable,
} from "@/hooks/useReducedMotionAndWebGL";
import { formatSyncTime } from "@/lib/github";
import type { RepoItem, ViewMode } from "@/lib/types";
import { CanvasErrorBoundary } from "./CanvasErrorBoundary";
import { Navbar } from "./Navbar";
import { RepoInspectorDrawer } from "./RepoInspectorDrawer";
import { RepoList2D } from "./RepoList2D";

const HeroScene3D = dynamic(() => import("./HeroScene3D"), {
  ssr: false,
  loading: () => <HeroFallbackStatic />,
});

const RepoConstellation3D = dynamic(() => import("./RepoConstellation3D"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full min-h-[380px] items-center justify-center">
      <p className="font-mono-hud text-xs tracking-[0.16em] text-[#00e5ff]">
        INITIALIZING 3D CONSTELLATION...
      </p>
    </div>
  ),
});

function HeroFallbackStatic() {
  return (
    <div className="flex h-full w-full items-center justify-center px-4">
      <div className="relative border border-[#39ff14]/55 px-8 py-7 sm:px-14 sm:py-10">
        {/* Corner brackets */}
        <span className="pointer-events-none absolute -top-[1px] -left-[1px] h-5 w-5 border-t-2 border-l-2 border-[#39ff14]" />
        <span className="pointer-events-none absolute -top-[1px] -right-[1px] h-5 w-5 border-t-2 border-r-2 border-[#39ff14]" />
        <span className="pointer-events-none absolute -bottom-[1px] -left-[1px] h-5 w-5 border-b-2 border-l-2 border-[#39ff14]" />
        <span className="pointer-events-none absolute -bottom-[1px] -right-[1px] h-5 w-5 border-b-2 border-r-2 border-[#39ff14]" />
        <div className="font-mono-hud absolute -top-7 left-0 bg-[#39ff14] px-2.5 py-0.5 text-xs font-bold tracking-[0.08em] text-[#05070a]">
          person: 0.99
        </div>
        <h1 className="font-display text-center text-4xl font-extrabold leading-[1.05] tracking-[0.08em] text-[#b8fff0] sm:text-6xl md:text-7xl">
          <span className="block bg-gradient-to-r from-[#00e5ff] via-[#b8fff0] to-[#39ff14] bg-clip-text text-transparent">
            {PROFILE.heroLines[0]}
          </span>
          <span className="block bg-gradient-to-r from-[#b8fff0] via-[#00e5ff] to-[#39ff14] bg-clip-text text-transparent">
            {PROFILE.heroLines[1]}
          </span>
        </h1>
      </div>
    </div>
  );
}

const SKILL_ICONS = {
  cls_vision: ScanEye,
  cls_tools: Wrench,
  cls_lead: Users,
} as const;

export function PortfolioApp() {
  const {
    repos,
    loading,
    syncing,
    error,
    stale,
    lastSyncedAt,
    newlyAddedIds,
    syncNow,
    updateRepoReadme,
  } = useRepos(PROFILE.handle);

  const reducedMotion = useReducedMotion();
  const webglState = useWebGLAvailable();
  const isMobile = useIsMobile(768);

  const webglAvailable = webglState !== false;
  const [userViewMode, setUserViewMode] = useState<ViewMode | null>(null);
  const viewMode: ViewMode = !webglAvailable
    ? "2d"
    : (userViewMode ?? "3d");

  const [activeSection, setActiveSection] = useState("hero");
  const [camZ, setCamZ] = useState(11.5);
  const [selectedLang, setSelectedLang] = useState<string>("All");
  const [selectedTopic, setSelectedTopic] = useState<string>("All");
  const [onlyWithDemo, setOnlyWithDemo] = useState<boolean>(false);
  const [selectedRepo, setSelectedRepo] = useState<RepoItem | null>(null);

  // Track active section and dynamic camera Z readout
  useEffect(() => {
    const sections = ["hero", "projects", "experience", "skills", "contact"];
    const onScroll = () => {
      const y = window.scrollY;
      const docHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      const ratio = docHeight > 0 ? y / docHeight : 0;
      setCamZ(Number((11.5 - ratio * 24.5).toFixed(1)));

      const marker = y + window.innerHeight * 0.35;
      for (let i = sections.length - 1; i >= 0; i--) {
        const el = document.getElementById(sections[i]);
        if (el && el.offsetTop <= marker) {
          setActiveSection(sections[i]);
          break;
        }
      }
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Derive available languages and topics dynamically from live repos
  const languages = useMemo(() => {
    const set = new Set<string>();
    for (const r of repos) {
      if (r.language) set.add(r.language);
    }
    return ["All", ...Array.from(set).sort((a, b) => a.localeCompare(b))];
  }, [repos]);

  const topics = useMemo(() => {
    const set = new Set<string>();
    for (const r of repos) {
      for (const t of r.topics) set.add(t);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [repos]);

  const demoCount = useMemo(
    () => repos.filter((r) => Boolean(r.demoUrl)).length,
    [repos]
  );

  const filteredRepos = useMemo(() => {
    return repos.filter((repo) => {
      if (selectedLang !== "All" && repo.language !== selectedLang) {
        return false;
      }
      if (
        selectedTopic !== "All" &&
        !repo.topics.some(
          (t) => t.toLowerCase() === selectedTopic.toLowerCase()
        )
      ) {
        return false;
      }
      if (onlyWithDemo && !repo.demoUrl) {
        return false;
      }
      return true;
    });
  }, [repos, selectedLang, selectedTopic, onlyWithDemo]);

  // Keep selectedRepo fresh when background sync updates repos
  const activeSelectedRepo = useMemo(() => {
    if (!selectedRepo) return null;
    return repos.find((r) => r.id === selectedRepo.id) ?? selectedRepo;
  }, [repos, selectedRepo]);

  const handleToggleView = () => {
    if (!webglAvailable) return;
    setUserViewMode(viewMode === "3d" ? "2d" : "3d");
  };

  return (
    <div
      className={`min-h-screen bg-[#05070a] text-[#e6f2f0] ${
        viewMode === "2d" ? "cv-grid-bg" : ""
      }`}
    >
      <a
        href="#projects"
        className="sr-only focus:not-sr-only focus:fixed focus:top-16 focus:left-4 focus:z-50 focus:bg-[#39ff14] focus:px-3 focus:py-2 focus:text-xs focus:font-bold focus:text-[#05070a]"
      >
        Skip to repositories
      </a>

      <Navbar
        activeSection={activeSection}
        viewMode={viewMode}
        webglAvailable={webglAvailable}
        onToggleView={handleToggleView}
      />

      <main className="pt-14">
        {/* SECTION 00 — HERO */}
        <section
          id="hero"
          className="relative flex min-h-[calc(100svh-3.5rem)] flex-col justify-between overflow-hidden px-4 py-6 sm:px-6"
        >
          {/* Top HUD bar */}
          <div className="relative z-10 mx-auto flex w-full max-w-7xl items-center justify-between gap-2">
            <div className="font-mono-hud flex items-center gap-2 text-[11px] tracking-[0.16em] text-[#98b0ad]">
              <span
                className="pulse-dot inline-block h-2 w-2 rounded-full bg-[#39ff14]"
                aria-hidden="true"
              />
              <span>
                FRAME_000 · @{PROFILE.handle.toUpperCase()}
              </span>
            </div>
            <div className="font-mono-hud text-[11px] tracking-[0.14em] text-[#98b0ad]">
              cam_z:{" "}
              <span className="text-[#e6f2f0]">
                {viewMode === "3d" ? camZ.toFixed(1) : "2D"}
              </span>
            </div>
          </div>

          {/* Center 3D Point-Cloud Name / Static Fallback */}
          <div className="relative my-2 flex h-[340px] w-full flex-1 items-center justify-center sm:h-[440px]">
            {viewMode === "3d" ? (
              <CanvasErrorBoundary fallback={<HeroFallbackStatic />}>
                <HeroScene3D
                  lines={PROFILE.heroLines}
                  isMobile={isMobile}
                  reducedMotion={reducedMotion}
                />
              </CanvasErrorBoundary>
            ) : (
              <HeroFallbackStatic />
            )}
          </div>

          {/* Bottom Bio Card + CTAs */}
          <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-col items-stretch justify-between gap-4 pb-2 md:flex-row md:items-end">
            <div className="bbox-panel max-w-md p-4 sm:p-5">
              <p className="font-mono-hud text-[11px] font-semibold uppercase tracking-[0.18em] text-[#00e5ff]">
                {PROFILE.role}
              </p>
              <p className="mt-2 text-sm leading-relaxed text-[#d7e8e5]">
                {PROFILE.bio}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <a
                href="#projects"
                className="font-mono-hud inline-flex items-center gap-2 bg-[#39ff14] px-5 py-3 text-xs font-bold uppercase tracking-[0.14em] text-[#05070a] transition-colors hover:bg-[#52ff30]"
              >
                <span>Explore Repos</span>
                <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
              <a
                href={PROFILE.resumeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-mono-hud inline-flex items-center gap-2 border border-[#00e5ff]/45 bg-[#0a1016]/85 px-4 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-[#00e5ff] transition-colors hover:border-[#39ff14] hover:text-[#39ff14]"
              >
                <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Resume</span>
              </a>
              <a
                href={PROFILE.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-mono-hud inline-flex items-center gap-2 border border-[#00e5ff]/35 bg-[#0a1016]/85 px-4 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-[#e6f2f0] transition-colors hover:border-[#39ff14] hover:text-[#39ff14]"
              >
                <Github className="h-3.5 w-3.5" aria-hidden="true" />
                <span>GitHub</span>
              </a>
            </div>
          </div>
        </section>

        {/* SECTION 01 — LIVE GITHUB CONSTELLATION */}
        <section
          id="projects"
          className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6"
        >
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <p className="font-mono-hud text-xs font-semibold uppercase tracking-[0.2em] text-[#39ff14]">
                01 / Live GitHub Constellation
              </p>
              <h2 className="font-display mt-2 text-3xl font-bold tracking-tight text-[#e6f2f0] sm:text-4xl">
                Repositories
              </h2>
              <p className="mt-2 text-sm text-[#98b0ad]">
                Synced directly from GitHub every 60 seconds and on tab focus.
              </p>
            </div>
            <p className="font-mono-hud max-w-xs text-[11px] leading-relaxed text-[#98b0ad] md:text-right">
              Hover any floating node for its bounding box. Click to fly the
              camera and inspect README & live demo links.
            </p>
          </div>

          {/* Live Sync & Filter Bar */}
          <div className="bbox-panel mt-7 p-4">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              {/* Sync status */}
              <div className="flex flex-wrap items-center gap-3">
                <div className="font-mono-hud flex items-center gap-2 text-[11px] tracking-[0.12em] text-[#e6f2f0]">
                  <span
                    className={`inline-block h-2 w-2 rounded-full ${
                      stale ? "bg-[#ff5c7c]" : "pulse-dot bg-[#39ff14]"
                    }`}
                    aria-hidden="true"
                  />
                  <span>
                    {loading
                      ? "SYNCING..."
                      : `LIVE SYNC: ${filteredRepos.length} / ${repos.length} repos`}
                  </span>
                  {lastSyncedAt && (
                    <span className="text-[#98b0ad]">
                      · {formatSyncTime(lastSyncedAt)}
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={syncNow}
                  disabled={syncing}
                  className="font-mono-hud inline-flex items-center gap-1.5 border border-[#00e5ff]/35 bg-[#05070a]/70 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#00e5ff] transition-colors hover:border-[#39ff14] hover:text-[#39ff14] disabled:opacity-50"
                >
                  <RefreshCw
                    className={`h-3 w-3 ${syncing ? "animate-spin" : ""}`}
                    aria-hidden="true"
                  />
                  <span>Sync Now</span>
                </button>
              </div>

              {/* Topic selector & Demo filter */}
              <div className="flex flex-wrap items-center gap-3">
                {demoCount > 0 && (
                  <button
                    type="button"
                    onClick={() => setOnlyWithDemo((v) => !v)}
                    aria-pressed={onlyWithDemo}
                    className={`font-mono-hud inline-flex items-center gap-1.5 border px-2.5 py-1 text-[11px] transition-colors ${
                      onlyWithDemo
                        ? "border-[#00e5ff] bg-[#00e5ff] font-bold text-[#05070a]"
                        : "border-[#00e5ff]/30 bg-[#05070a]/70 text-[#00e5ff] hover:border-[#39ff14]"
                    }`}
                  >
                    <Globe className="h-3 w-3" aria-hidden="true" />
                    <span>Live Demo ({demoCount})</span>
                  </button>
                )}

                <label className="font-mono-hud flex items-center gap-2 text-[11px] text-[#98b0ad]">
                  <span>Topic:</span>
                  <select
                    value={selectedTopic}
                    onChange={(e) => setSelectedTopic(e.target.value)}
                    className="border border-[#00e5ff]/30 bg-[#05070a] px-2.5 py-1 text-[11px] text-[#e6f2f0] focus:border-[#39ff14]"
                  >
                    <option value="All">All topics ({topics.length})</option>
                    {topics.map((t) => (
                      <option key={t} value={t}>
                        #{t}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </div>

            {/* Language filter pills */}
            <div className="mt-4 flex flex-wrap items-center gap-1.5 border-t border-[#00e5ff]/12 pt-3">
              <span className="font-mono-hud mr-1 text-[11px] text-[#98b0ad]">
                Lang:
              </span>
              {languages.map((lang) => {
                const active = selectedLang === lang;
                return (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => setSelectedLang(lang)}
                    aria-pressed={active}
                    className={`font-mono-hud border px-2.5 py-1 text-[11px] transition-colors ${
                      active
                        ? "border-[#39ff14] bg-[#39ff14]/15 font-semibold text-[#39ff14]"
                        : "border-[#00e5ff]/20 bg-[#05070a]/60 text-[#98b0ad] hover:border-[#00e5ff]/55 hover:text-[#e6f2f0]"
                    }`}
                  >
                    {lang}
                  </button>
                );
              })}
            </div>

            {error && (
              <div
                role="status"
                className="font-mono-hud mt-3 flex items-center gap-2 border border-[#ff5c7c]/40 bg-[#ff5c7c]/10 px-3 py-2 text-[11px] text-[#ffb3c1]"
              >
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}
          </div>

          {/* Featured Highlight Card */}
          <div className="bbox-panel mt-5 p-5 sm:p-6">
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono-hud inline-flex items-center gap-1 bg-[#39ff14] px-2 py-0.5 text-[10px] font-bold tracking-[0.14em] text-[#05070a]">
                    <Sparkles className="h-3 w-3" aria-hidden="true" />
                    HIGHLIGHT
                  </span>
                  <span className="font-mono-hud text-[10px] tracking-[0.16em] text-[#00e5ff]">
                    {PROFILE.highlight.tag}
                  </span>
                </div>
                <h3 className="font-display mt-2.5 text-xl font-bold text-[#e6f2f0]">
                  {PROFILE.highlight.title}
                </h3>
                <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-[#a6bbb8]">
                  {PROFILE.highlight.description}
                </p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {PROFILE.highlight.tags.map((tag) => (
                    <span
                      key={tag}
                      className="font-mono-hud border border-[#00e5ff]/25 bg-[#05070a]/70 px-2 py-0.5 text-[10px] text-[#00e5ff]"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>

              <a
                href={PROFILE.highlight.repoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-mono-hud inline-flex shrink-0 items-center gap-2 self-start border border-[#39ff14]/60 bg-[#39ff14]/10 px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#39ff14] transition-colors hover:bg-[#39ff14] hover:text-[#05070a] md:self-center"
              >
                <span>Open Tool</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>

          {/* 3D Constellation OR 2D List View */}
          <div className="mt-6">
            {viewMode === "3d" ? (
              <>
                <div className="relative h-[420px] w-full overflow-hidden border border-[#00e5ff]/20 bg-[#05070a]/60 sm:h-[490px]">
                  <CanvasErrorBoundary
                    fallback={
                      <div className="p-4">
                        <RepoList2D
                          repos={filteredRepos}
                          newlyAddedIds={newlyAddedIds}
                          onSelectRepo={setSelectedRepo}
                        />
                      </div>
                    }
                  >
                    <RepoConstellation3D
                      repos={filteredRepos}
                      selectedRepoId={activeSelectedRepo?.id ?? null}
                      newlyAddedIds={newlyAddedIds}
                      isMobile={isMobile}
                      reducedMotion={reducedMotion}
                      onSelectRepo={setSelectedRepo}
                    />
                  </CanvasErrorBoundary>
                </div>

                {/* Keyboard / Quick Select Bar */}
                <div className="bbox-panel mt-4 p-4">
                  <div className="font-mono-hud flex items-center justify-between gap-2 text-[10px] uppercase tracking-[0.16em] text-[#98b0ad]">
                    <span>
                      Keyboard / Quick Select ({filteredRepos.length})
                    </span>
                    <span className="text-[#00e5ff]">Auto-sync: 60s</span>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {filteredRepos.map((repo) => {
                      const isSel = activeSelectedRepo?.id === repo.id;
                      const isFresh = repo.isNew || newlyAddedIds.has(repo.id);
                      return (
                        <button
                          key={repo.id}
                          type="button"
                          onClick={() => setSelectedRepo(repo)}
                          className={`font-mono-hud inline-flex items-center gap-1.5 border px-2.5 py-1.5 text-[11px] transition-colors ${
                            isSel
                              ? "border-[#39ff14] bg-[#39ff14] font-bold text-[#05070a]"
                              : repo.isFeatured
                                ? "border-[#39ff14]/55 bg-[#0a1016] text-[#e6f2f0] hover:border-[#39ff14]"
                                : "border-[#00e5ff]/25 bg-[#0a1016] text-[#d7e8e5] hover:border-[#00e5ff] hover:text-[#39ff14]"
                          }`}
                        >
                          <span>{repo.name}</span>
                          {repo.demoUrl && (
                            <Globe
                              className={`h-3 w-3 ${
                                isSel ? "text-[#05070a]" : "text-[#00e5ff]"
                              }`}
                              aria-label="Has live demo"
                            />
                          )}
                          {isFresh && (
                            <span
                              className={`px-1 py-0.5 text-[9px] font-bold ${
                                isSel
                                  ? "bg-[#05070a] text-[#39ff14]"
                                  : "bg-[#00e5ff] text-[#05070a]"
                              }`}
                            >
                              NEW
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            ) : (
              <RepoList2D
                repos={filteredRepos}
                newlyAddedIds={newlyAddedIds}
                onSelectRepo={setSelectedRepo}
              />
            )}
          </div>
        </section>

        {/* SECTION 02 — EXPERIENCE & EDUCATION */}
        <section
          id="experience"
          className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6"
        >
          <p className="font-mono-hud text-xs font-semibold uppercase tracking-[0.2em] text-[#39ff14]">
            02 / Timeline & Education
          </p>
          <h2 className="font-display mt-2 text-3xl font-bold tracking-tight text-[#e6f2f0] sm:text-4xl">
            Experience
          </h2>

          <div className="mt-8 flex flex-col gap-4">
            {PROFILE.experience.map((exp) => (
              <article key={`${exp.title}-${exp.period}`} className="bbox-panel p-6">
                <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-start">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono-hud border border-[#39ff14]/45 bg-[#39ff14]/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#39ff14]">
                        {exp.cls}
                      </span>
                      {exp.badge && (
                        <span className="font-mono-hud border border-[#00e5ff]/35 bg-[#00e5ff]/10 px-2 py-0.5 text-[10px] text-[#00e5ff]">
                          {exp.badge}
                        </span>
                      )}
                    </div>
                    <h3 className="font-display mt-3 text-xl font-bold text-[#e6f2f0]">
                      {exp.title}
                    </h3>
                    <p className="font-mono-hud mt-0.5 text-xs text-[#00e5ff]">
                      {exp.company}
                    </p>
                  </div>
                  <span className="font-mono-hud text-xs text-[#98b0ad]">
                    {exp.period}
                  </span>
                </div>

                <ul className="mt-4 space-y-2">
                  {exp.bullets.map((bullet) => (
                    <li
                      key={bullet}
                      className="flex items-start gap-2.5 text-sm leading-relaxed text-[#d7e8e5]"
                    >
                      <span
                        className="mt-2 h-1.5 w-1.5 shrink-0 bg-[#39ff14]"
                        aria-hidden="true"
                      />
                      <span>{bullet}</span>
                    </li>
                  ))}
                </ul>
              </article>
            ))}

            {/* Education card */}
            <article className="bbox-panel p-6">
              <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                <div className="flex items-start gap-3">
                  <div className="border border-[#00e5ff]/30 bg-[#05070a]/70 p-2.5 text-[#00e5ff]">
                    <GraduationCap className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="font-mono-hud text-[10px] uppercase tracking-[0.16em] text-[#39ff14]">
                      Education
                    </p>
                    <h3 className="font-display mt-0.5 text-lg font-bold text-[#e6f2f0]">
                      {PROFILE.education.degree}
                    </h3>
                    <p className="font-mono-hud mt-0.5 text-xs text-[#00e5ff]">
                      {PROFILE.education.institution}
                    </p>
                  </div>
                </div>
                <span className="font-mono-hud text-xs text-[#98b0ad]">
                  {PROFILE.education.period}
                </span>
              </div>
            </article>
          </div>
        </section>

        {/* SECTION 03 — SKILLS / LABEL TAXONOMY */}
        <section
          id="skills"
          className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6"
        >
          <p className="font-mono-hud text-xs font-semibold uppercase tracking-[0.2em] text-[#39ff14]">
            03 / Label Taxonomy
          </p>
          <h2 className="font-display mt-2 text-3xl font-bold tracking-tight text-[#e6f2f0] sm:text-4xl">
            Skills
          </h2>

          <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-3">
            {PROFILE.skills.map((group) => {
              const Icon =
                SKILL_ICONS[group.id as keyof typeof SKILL_ICONS] ?? Cpu;
              return (
                <div key={group.id} className="bbox-panel p-5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-mono-hud text-[10px] uppercase tracking-[0.16em] text-[#39ff14]">
                        {group.label}
                      </span>
                      <h3 className="font-display mt-1 text-lg font-bold text-[#e6f2f0]">
                        {group.title}
                      </h3>
                    </div>
                    <Icon
                      className="h-4 w-4 text-[#00e5ff]"
                      aria-hidden="true"
                    />
                  </div>
                  <div className="mt-4 flex flex-col gap-2">
                    {group.items.map((item) => (
                      <div
                        key={item}
                        className="font-mono-hud border border-[#00e5ff]/20 bg-[#05070a]/70 px-3 py-2 text-xs text-[#d7e8e5]"
                      >
                        {item}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* SECTION 04 — CONNECT / END FRAME */}
        <section
          id="contact"
          className="relative mx-auto max-w-7xl px-4 pt-16 pb-24 sm:px-6"
        >
          <div className="bbox-panel mx-auto max-w-3xl p-8 text-center sm:p-12">
            <p className="font-mono-hud text-xs font-semibold uppercase tracking-[0.2em] text-[#39ff14]">
              04 / End Frame
            </p>
            <h2 className="font-display mt-3 text-3xl font-bold tracking-tight text-[#e6f2f0] sm:text-4xl">
              Connect
            </h2>
            <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-[#a6bbb8]">
              Open to computer vision data pipeline projects, annotation QA
              consulting, and team leadership opportunities.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <a
                href={PROFILE.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-mono-hud inline-flex items-center gap-2 bg-[#39ff14] px-5 py-3 text-xs font-bold uppercase tracking-[0.14em] text-[#05070a] transition-colors hover:bg-[#52ff30]"
              >
                <Github className="h-4 w-4" aria-hidden="true" />
                <span>GitHub (@{PROFILE.handle})</span>
              </a>
              <a
                href={PROFILE.emailHref}
                className="font-mono-hud inline-flex items-center gap-2 border border-[#00e5ff]/45 bg-[#05070a]/80 px-5 py-3 text-xs font-semibold tracking-[0.1em] text-[#00e5ff] transition-colors hover:border-[#39ff14] hover:text-[#39ff14]"
              >
                <Mail className="h-4 w-4" aria-hidden="true" />
                <span>{PROFILE.email}</span>
              </a>
              <a
                href={PROFILE.linkedinUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-mono-hud inline-flex items-center gap-2 border border-[#00e5ff]/35 bg-[#05070a]/80 px-5 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-[#e6f2f0] transition-colors hover:border-[#39ff14] hover:text-[#39ff14]"
              >
                <Linkedin className="h-4 w-4" aria-hidden="true" />
                <span>LinkedIn</span>
              </a>
              <a
                href={PROFILE.resumeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-mono-hud inline-flex items-center gap-2 border border-[#39ff14]/45 bg-[#39ff14]/10 px-5 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-[#39ff14] transition-colors hover:bg-[#39ff14] hover:text-[#05070a]"
              >
                <FileText className="h-4 w-4" aria-hidden="true" />
                <span>Resume (PDF)</span>
              </a>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#00e5ff]/15 bg-[#05070a]/90 px-4 py-6 text-center">
        <p className="font-mono-hud text-[11px] text-[#98b0ad]">
          {PROFILE.name} · The Annotation Studio · Powered by Next.js, React
          Three Fiber & live GitHub REST API
        </p>
      </footer>

      <RepoInspectorDrawer
        repo={activeSelectedRepo}
        isRecentlySyncedNew={
          activeSelectedRepo
            ? newlyAddedIds.has(activeSelectedRepo.id)
            : false
        }
        onClose={() => setSelectedRepo(null)}
        onReadmeLoaded={updateRepoReadme}
      />
    </div>
  );
}
