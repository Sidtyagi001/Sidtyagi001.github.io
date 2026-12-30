"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowDown,
  Box,
  Cpu,
  ExternalLink,
  FileText,
  Globe,
  GraduationCap,
  Layers,
  List,
  Mail,
  Sparkles,
} from "lucide-react";
import { PROFILE } from "@/data/profile";
import { useRepos } from "@/hooks/useRepos";
import { useWebGLAvailable } from "@/hooks/useReducedMotionAndWebGL";
import type { RepoItem } from "@/lib/types";
import { layoutRepos } from "@/components/scene/sceneConfig";
import { CanvasErrorBoundary } from "@/components/CanvasErrorBoundary";
import { RepoDetailPanel } from "@/components/RepoDetailPanel";
import { RepoFilters } from "@/components/RepoFilters";
import { RepoList2D } from "@/components/RepoList2D";

const AnnotationScene = dynamic(
  () => import("@/components/scene/AnnotationScene"),
  {
    ssr: false,
    loading: () => null,
  }
);

type SectionId = "hero" | "projects" | "experience" | "skills" | "contact";

const SECTIONS: Array<{ id: SectionId; code: string; label: string }> = [
  { id: "hero", code: "00", label: "Hero" },
  { id: "projects", code: "01", label: "Projects" },
  { id: "experience", code: "02", label: "Experience" },
  { id: "skills", code: "03", label: "Skills" },
  { id: "contact", code: "04", label: "Contact" },
];

function GitHubIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.55 0-.27-.01-1.17-.02-2.12-3.2.7-3.88-1.36-3.88-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.23-1.28-5.23-5.68 0-1.25.45-2.28 1.19-3.08-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.8 1.19 1.83 1.19 3.08 0 4.41-2.69 5.39-5.25 5.67.41.36.78 1.06.78 2.13 0 1.54-.01 2.78-.01 3.16 0 .31.21.67.8.55A11.52 11.52 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
    </svg>
  );
}

function LinkedInIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77Z" />
    </svg>
  );
}

export function StudioPortfolio() {
  const {
    repos,
    loading,
    syncing,
    error,
    lastSyncedAt,
    newlyAddedIds,
    syncNow,
    updateRepoReadme,
  } = useRepos(PROFILE.handle);

  const webglState = useWebGLAvailable();
  const webglSupported = webglState !== false;

  const [viewMode, setViewMode] = useState<"3d" | "2d">("3d");
  const [reducedMotion, setReducedMotion] = useState<boolean>(false);
  const [isMobile, setIsMobile] = useState<boolean>(false);
  const [scrollProgress, setScrollProgress] = useState<number>(0);
  const [activeSection, setActiveSection] = useState<SectionId>("hero");

  const [selectedLanguage, setSelectedLanguage] = useState<string>("ALL");
  const [selectedTopic, setSelectedTopic] = useState<string>("ALL");
  const [onlyWithDemo, setOnlyWithDemo] = useState<boolean>(false);
  const [selectedRepo, setSelectedRepo] = useState<RepoItem | null>(null);
  const [selectedWorldPos, setSelectedWorldPos] = useState<
    [number, number, number] | null
  >(null);

  useEffect(() => {
    if (webglState === false) {
      setViewMode("2d");
    }

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(motionQuery.matches);
    const onMotionChange = (e: MediaQueryListEvent) =>
      setReducedMotion(e.matches);
    motionQuery.addEventListener("change", onMotionChange);

    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener("resize", checkMobile);

    return () => {
      motionQuery.removeEventListener("change", onMotionChange);
      window.removeEventListener("resize", checkMobile);
    };
  }, [webglState]);

  useEffect(() => {
    let rafId = 0;

    const updateScroll = () => {
      const doc = document.documentElement;
      const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
      const progress = Math.max(0, Math.min(1, window.scrollY / maxScroll));
      setScrollProgress(progress);

      const viewportMid = window.scrollY + window.innerHeight * 0.4;
      let current: SectionId = "hero";
      for (const sec of SECTIONS) {
        const el = document.getElementById(sec.id);
        if (el && el.offsetTop <= viewportMid) {
          current = sec.id;
        }
      }
      setActiveSection(current);
    };

    const onScroll = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(updateScroll);
    };

    updateScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  const languages = useMemo(() => {
    const set = new Set<string>();
    for (const r of repos) {
      if (r.language) set.add(r.language);
    }
    return Array.from(set).sort();
  }, [repos]);

  const topics = useMemo(() => {
    const set = new Set<string>();
    for (const r of repos) {
      for (const t of r.topics) set.add(t);
    }
    return Array.from(set).sort();
  }, [repos]);

  const demoCount = useMemo(
    () => repos.filter((r) => Boolean(r.demoUrl)).length,
    [repos]
  );

  const filteredRepos = useMemo(() => {
    return repos.filter((r) => {
      if (selectedLanguage !== "ALL" && r.language !== selectedLanguage) {
        return false;
      }
      if (
        selectedTopic !== "ALL" &&
        !r.topics.some((t) => t.toLowerCase() === selectedTopic.toLowerCase())
      ) {
        return false;
      }
      if (onlyWithDemo && !r.demoUrl) {
        return false;
      }
      return true;
    });
  }, [repos, selectedLanguage, selectedTopic, onlyWithDemo]);

  const placedLookup = useMemo(() => {
    const map = new Map<number, [number, number, number]>();
    for (const item of layoutRepos(filteredRepos)) {
      map.set(item.repo.id, item.position);
    }
    return map;
  }, [filteredRepos]);

  const activeSelectedRepo = useMemo(() => {
    if (!selectedRepo) return null;
    return repos.find((r) => r.id === selectedRepo.id) ?? selectedRepo;
  }, [repos, selectedRepo]);

  const handleSelectRepo = useCallback(
    (repo: RepoItem, worldPos?: [number, number, number]) => {
      setSelectedRepo(repo);
      if (worldPos) {
        setSelectedWorldPos(worldPos);
      } else {
        setSelectedWorldPos(placedLookup.get(repo.id) ?? null);
      }
    },
    [placedLookup]
  );

  const handleClosePanel = useCallback(() => {
    setSelectedRepo(null);
    setSelectedWorldPos(null);
  }, []);

  const scrollToSection = (id: SectionId) => {
    handleClosePanel();
    const el = document.getElementById(id);
    el?.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth" });
  };

  const show3D = viewMode === "3d" && webglSupported;

  return (
    <div className={`relative min-h-screen ${show3D ? "" : "studio-grid"}`}>
      {/* Skip link for keyboard users */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:border focus:border-[#39ff14] focus:bg-[#05070a] focus:px-4 focus:py-2 focus:font-mono focus:text-xs focus:text-[#39ff14]"
      >
        Skip to main content
      </a>

      {/* Continuous fixed full-viewport 3D canvas */}
      {show3D && (
        <CanvasErrorBoundary fallback={null}>
          <AnnotationScene
            repos={filteredRepos}
            scrollProgress={scrollProgress}
            selectedRepoId={activeSelectedRepo?.id ?? null}
            selectedWorldPos={selectedWorldPos}
            newlyDiscoveredIds={newlyAddedIds}
            isMobile={isMobile}
            reducedMotion={reducedMotion}
            onSelectRepo={handleSelectRepo}
          />
        </CanvasErrorBoundary>
      )}

      {/* Subtle vignette so HUD text stays crisp over 3D */}
      {show3D && (
        <div
          className="pointer-events-none fixed inset-0 z-[1] bg-[radial-gradient(circle_at_center,transparent_38%,rgba(5,7,10,0.68)_100%)]"
          aria-hidden="true"
        />
      )}

      {/* Top Studio Header */}
      <header className="fixed left-0 right-0 top-0 z-30 border-b border-[#00e5ff]/20 bg-[#05070a]/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <button
            type="button"
            onClick={() => scrollToSection("hero")}
            className="flex shrink-0 items-center gap-2.5 text-left font-mono text-xs tracking-wider text-[#e6f2f0]"
          >
            <span className="inline-block h-2.5 w-2.5 shrink-0 border border-[#39ff14] bg-[#39ff14]/30" />
            <span className="whitespace-nowrap font-bold">
              The AI Operations <span className="text-[#39ff14]">Builder</span>
            </span>
          </button>

          <nav
            aria-label="Primary sections"
            className="hidden items-center gap-0.5 sm:flex md:gap-1"
          >
            {SECTIONS.map((sec) => {
              const active = activeSection === sec.id;
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => scrollToSection(sec.id)}
                  className={`border px-2.5 py-1 font-mono text-[11px] uppercase tracking-wider transition-colors ${
                    active
                      ? "border-[#39ff14] bg-[#39ff14]/15 text-[#39ff14]"
                      : "border-transparent text-[#a6bbb8] hover:border-[#00e5ff]/40 hover:text-[#00e5ff]"
                  }`}
                >
                  <span className="mr-1 opacity-60">{sec.code}</span>
                  {sec.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            {webglSupported ? (
              <button
                type="button"
                onClick={() =>
                  setViewMode((prev) => (prev === "3d" ? "2d" : "3d"))
                }
                aria-label={
                  show3D
                    ? "Switch to plain 2D list view"
                    : "Switch to 3D studio view"
                }
                className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap border border-[#00e5ff]/40 bg-[#0a1016] px-2.5 py-1.5 font-mono text-[11px] uppercase tracking-wider text-[#00e5ff] transition-colors hover:border-[#39ff14] hover:text-[#39ff14]"
              >
                {show3D ? (
                  <>
                    <List className="h-3.5 w-3.5" />
                    <span>2D List</span>
                  </>
                ) : (
                  <>
                    <Box className="h-3.5 w-3.5" />
                    <span>3D View</span>
                  </>
                )}
              </button>
            ) : (
              <span className="border border-[#00e5ff]/30 px-2.5 py-1 font-mono text-[10px] uppercase text-[#8ea3a8]">
                2D Mode (No WebGL)
              </span>
            )}
          </div>
        </div>

        {/* Scroll progress hairline */}
        <div className="h-[2px] w-full bg-[#0a1016]">
          <div
            className="h-full bg-gradient-to-r from-[#39ff14] to-[#00e5ff] transition-[width] duration-75"
            style={{ width: `${Math.round(scrollProgress * 100)}%` }}
          />
        </div>
      </header>

      {/* Main Scroll Content */}
      <main id="main-content" className="relative z-20">
        {/* 00 HERO */}
        <section
          id="hero"
          className="relative flex min-h-screen flex-col justify-between px-4 pb-10 pt-24 sm:px-6"
        >
          <div className="mx-auto flex w-full max-w-7xl items-start justify-between">
            <div className="font-mono text-[11px] uppercase tracking-widest text-[#8ea3a8]">
              <span className="text-[#39ff14]">●</span> frame_000 · @
              {PROFILE.handle}
            </div>
            <div className="hidden font-mono text-[11px] text-[#8ea3a8] sm:block">
              cam_z: {show3D ? (11.5 - scrollProgress * 87.5).toFixed(1) : "2D"}
            </div>
          </div>

          {/* 2D fallback hero title */}
          {!show3D && (
            <div className="mx-auto my-12 w-full max-w-4xl text-center">
              <div className="bbox-panel mx-auto inline-block border-[#39ff14] px-8 py-10">
                <div className="mb-3 inline-block bg-[#39ff14] px-2.5 py-0.5 font-mono text-xs font-bold text-[#05070a]">
                  person: 0.99
                </div>
                <h1 className="text-4xl font-bold tracking-tight text-[#e6f2f0] sm:text-6xl">
                  {PROFILE.name}
                </h1>
                <p className="mt-3 font-mono text-sm text-[#00e5ff] sm:text-base">
                  {PROFILE.role}
                </p>
              </div>
            </div>
          )}

          {show3D && (
            <h1 className="sr-only">
              {PROFILE.name} — {PROFILE.role}
            </h1>
          )}

          <div className="mx-auto flex w-full max-w-7xl flex-col items-start justify-between gap-6 sm:flex-row sm:items-end">
            <div className="bbox-panel max-w-lg p-4">
              <p className="font-mono text-xs uppercase tracking-widest text-[#00e5ff]">
                {PROFILE.role}
              </p>
              <p className="mt-2 text-sm leading-relaxed text-[#cfe7e4]">
                {PROFILE.bio}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => scrollToSection("projects")}
                className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap border border-[#39ff14] bg-[#39ff14] px-4 py-2.5 font-mono text-xs font-bold uppercase tracking-wider text-[#05070a] transition-colors hover:bg-[#52ff30]"
              >
                Explore Repos
                <ArrowDown className="h-3.5 w-3.5" />
              </button>
              <a
                href={PROFILE.resumeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 border border-[#00e5ff]/50 bg-[#05070a]/80 px-4 py-2.5 font-mono text-xs uppercase tracking-wider text-[#00e5ff] transition-colors hover:border-[#39ff14] hover:text-[#39ff14]"
              >
                <FileText className="h-3.5 w-3.5" />
                Resume
              </a>
              <a
                href={PROFILE.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 border border-[#00e5ff]/50 bg-[#05070a]/80 px-4 py-2.5 font-mono text-xs uppercase tracking-wider text-[#00e5ff] transition-colors hover:border-[#39ff14] hover:text-[#39ff14]"
              >
                <GitHubIcon className="h-3.5 w-3.5" />
                GitHub
              </a>
            </div>
          </div>
        </section>

        {/* 01 PROJECTS */}
        <section
          id="projects"
          className={`relative px-4 py-20 sm:px-6 ${
            show3D ? "min-h-[125vh] flex flex-col justify-between" : ""
          }`}
        >
          <div className="mx-auto w-full max-w-7xl space-y-5">
            <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
              <div>
                <p className="font-mono text-xs uppercase tracking-widest text-[#39ff14]">
                  01 / Live GitHub Constellation
                </p>
                <h2 className="mt-1 text-3xl font-bold tracking-tight text-[#e6f2f0] sm:text-4xl">
                  Repositories
                </h2>
              </div>
              <p className="max-w-md font-mono text-xs text-[#8ea3a8]">
                {show3D
                  ? "Hover any floating node for its bounding box. Click to fly the camera and inspect README details."
                  : "Synced directly from GitHub every 60 seconds and on tab focus."}
              </p>
            </div>

            <RepoFilters
              languages={languages}
              topics={topics}
              selectedLanguage={selectedLanguage}
              selectedTopic={selectedTopic}
              onlyWithDemo={onlyWithDemo}
              demoCount={demoCount}
              totalCount={repos.length}
              visibleCount={filteredRepos.length}
              refreshing={syncing}
              fetchedAt={lastSyncedAt}
              error={error}
              onLanguageChange={setSelectedLanguage}
              onTopicChange={setSelectedTopic}
              onToggleDemoOnly={() => setOnlyWithDemo((v) => !v)}
              onRefresh={syncNow}
            />

            {/* Featured highlight */}
            <div className="bbox-panel border-[#39ff14]/45 p-5">
              <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] uppercase tracking-wider">
                <span className="inline-flex items-center gap-1 bg-[#39ff14] px-2 py-0.5 font-bold text-[#05070a]">
                  <Sparkles className="h-3 w-3" />
                  Highlight
                </span>
                <span className="text-[#00e5ff]">{PROFILE.highlight.tag}</span>
              </div>
              <div className="mt-2.5 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div className="max-w-2xl">
                  <h3 className="text-xl font-bold text-[#e6f2f0]">
                    <a
                      href={PROFILE.highlight.repoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="transition-colors hover:text-[#39ff14]"
                    >
                      {PROFILE.highlight.title}
                    </a>
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-[#cfe7e4]">
                    {PROFILE.highlight.description}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {PROFILE.highlight.tags.map((tech) => (
                      <span
                        key={tech}
                        className="border border-[#00e5ff]/35 bg-[#05070a] px-2.5 py-1 font-mono text-[11px] text-[#00e5ff]"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2.5 md:shrink-0">
                  <a
                    href={PROFILE.highlight.repoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 border border-[#39ff14] bg-[#39ff14] px-4 py-2 font-mono text-xs font-bold uppercase tracking-wider text-[#05070a] transition-colors hover:bg-[#52ff30]"
                  >
                    <GitHubIcon className="h-3.5 w-3.5" />
                    View Repo
                    <ExternalLink className="h-3 w-3" />
                  </a>
                  {PROFILE.highlight.demoUrl && (
                    <a
                      href={PROFILE.highlight.demoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 border border-[#00e5ff] bg-[#00e5ff]/10 px-4 py-2 font-mono text-xs font-bold uppercase tracking-wider text-[#00e5ff] transition-colors hover:bg-[#00e5ff] hover:text-[#05070a]"
                    >
                      <Globe className="h-3.5 w-3.5" />
                      Open Colab
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Quick Select Bar (3D mode) OR 2D Grid */}
          <div className="mx-auto mt-10 w-full max-w-7xl">
            {show3D ? (
              <div className="bbox-panel p-4">
                <div className="mb-3 flex items-center justify-between font-mono text-[11px] uppercase tracking-wider text-[#8ea3a8]">
                  <span>Keyboard / Quick Select ({filteredRepos.length})</span>
                  <span>Auto-sync: 60s</span>
                </div>
                {loading && repos.length === 0 ? (
                  <p className="font-mono text-xs text-[#8ea3a8]">
                    Syncing repositories from GitHub…
                  </p>
                ) : filteredRepos.length === 0 ? (
                  <p className="font-mono text-xs text-[#8ea3a8]">
                    No repositories match the active filter.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {filteredRepos.map((repo) => {
                      const isNew = repo.isNew || newlyAddedIds.has(repo.id);
                      const isSelected = activeSelectedRepo?.id === repo.id;
                      return (
                        <button
                          key={repo.id}
                          type="button"
                          onClick={() => handleSelectRepo(repo)}
                          className={`inline-flex items-center gap-1.5 border px-2.5 py-1 font-mono text-[11px] transition-colors ${
                            isSelected
                              ? "border-[#39ff14] bg-[#39ff14] font-bold text-[#05070a]"
                              : repo.isFeatured
                                ? "border-[#39ff14]/60 bg-[#39ff14]/10 text-[#39ff14] hover:bg-[#39ff14]/20"
                                : "border-[#00e5ff]/25 bg-[#05070a]/90 text-[#cfe7e4] hover:border-[#00e5ff]"
                          }`}
                        >
                          <span>{repo.name}</span>
                          {repo.demoUrl && (
                            <Globe
                              className={`h-3 w-3 ${
                                isSelected ? "text-[#05070a]" : "text-[#00e5ff]"
                              }`}
                              aria-label="Has live demo"
                            />
                          )}
                          {isNew && (
                            <span className="bg-[#00e5ff] px-1 text-[9px] font-bold text-[#05070a]">
                              NEW
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            ) : (
              <RepoList2D
                repos={filteredRepos}
                loading={loading}
                newlyDiscoveredIds={newlyAddedIds}
                onSelectRepo={(repo) => handleSelectRepo(repo)}
              />
            )}
          </div>
        </section>

        {/* 02 EXPERIENCE */}
        <section
          id="experience"
          className="flex min-h-[90vh] items-center px-4 py-20 sm:px-6"
        >
          <div className="mx-auto w-full max-w-5xl">
            <p className="font-mono text-xs uppercase tracking-widest text-[#39ff14]">
              02 / Timeline & Education
            </p>
            <h2 className="mt-1 text-3xl font-bold tracking-tight text-[#e6f2f0] sm:text-4xl">
              Experience
            </h2>

            <div className="mt-8 space-y-5">
              {PROFILE.experience.map((item, idx) => (
                <motion.article
                  key={`${item.company}-${item.title}`}
                  initial={reducedMotion ? false : { opacity: 1, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.1 }}
                  transition={{ duration: 0.3, delay: idx * 0.05 }}
                  className="bbox-panel p-6"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] uppercase tracking-wider">
                        <span className="border border-[#00e5ff]/40 bg-[#00e5ff]/10 px-2 py-0.5 text-[#00e5ff]">
                          {item.cls}
                        </span>
                        {item.badge && (
                          <span className="border border-[#39ff14]/60 bg-[#39ff14]/15 px-2 py-0.5 text-[#39ff14]">
                            {item.badge}
                          </span>
                        )}
                      </div>
                      <h3 className="mt-2.5 text-xl font-bold text-[#e6f2f0]">
                        {item.title}
                      </h3>
                      <p className="font-mono text-sm text-[#00e5ff]">
                        {item.company}
                      </p>
                    </div>
                    <span className="font-mono text-xs text-[#8ea3a8]">
                      {item.period}
                    </span>
                  </div>

                  <ul className="mt-4 space-y-1.5 text-sm leading-relaxed text-[#cfe7e4]">
                    {item.bullets.map((line) => (
                      <li key={line} className="flex gap-2">
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 bg-[#39ff14]" />
                        <span>{line}</span>
                      </li>
                    ))}
                  </ul>
                </motion.article>
              ))}

              {/* Education */}
              <article className="bbox-panel flex flex-col gap-3 p-6 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                  <div className="border border-[#00e5ff]/35 bg-[#0a1016] p-2.5 text-[#00e5ff]">
                    <GraduationCap className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-widest text-[#39ff14]">
                      Education
                    </p>
                    <h3 className="mt-0.5 text-lg font-bold text-[#e6f2f0]">
                      {PROFILE.education.degree}
                    </h3>
                    <p className="text-sm text-[#a6bbb8]">
                      {PROFILE.education.institution}
                    </p>
                  </div>
                </div>
                <span className="font-mono text-xs text-[#8ea3a8]">
                  {PROFILE.education.period}
                </span>
              </article>
            </div>
          </div>
        </section>

        {/* 03 SKILLS */}
        <section
          id="skills"
          className="flex min-h-[85vh] items-center px-4 py-20 sm:px-6"
        >
          <div className="mx-auto w-full max-w-5xl">
            <p className="font-mono text-xs uppercase tracking-widest text-[#39ff14]">
              03 / Label Taxonomy
            </p>
            <h2 className="mt-1 text-3xl font-bold tracking-tight text-[#e6f2f0] sm:text-4xl">
              Skills
            </h2>

            <div className="mt-8 grid gap-5 md:grid-cols-3">
              {PROFILE.skills.map((group, idx) => {
                const Icon = idx === 0 ? Layers : idx === 1 ? Cpu : Sparkles;
                return (
                  <div key={group.id} className="bbox-panel p-5">
                    <div className="flex items-center justify-between border-b border-[#00e5ff]/15 pb-3">
                      <span className="font-mono text-[10px] uppercase tracking-widest text-[#00e5ff]">
                        {group.label}
                      </span>
                      <Icon className="h-4 w-4 text-[#39ff14]" />
                    </div>
                    <h3 className="mt-3 text-lg font-bold text-[#e6f2f0]">
                      {group.title}
                    </h3>
                    <ul className="mt-3 space-y-2">
                      {group.items.map((skill) => (
                        <li
                          key={skill}
                          className="border border-[#00e5ff]/20 bg-[#05070a]/75 px-3 py-1.5 font-mono text-xs text-[#cfe7e4]"
                        >
                          {skill}
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 04 CONTACT */}
        <section
          id="contact"
          className="flex min-h-[75vh] items-center px-4 py-20 sm:px-6"
        >
          <div className="mx-auto w-full max-w-4xl text-center">
            <div className="bbox-panel p-8 sm:p-12">
              <p className="font-mono text-xs uppercase tracking-widest text-[#39ff14]">
                04 / End Frame
              </p>
              <h2 className="mt-2 text-3xl font-bold tracking-tight text-[#e6f2f0] sm:text-4xl">
                Connect
              </h2>
              <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-[#a6bbb8]">
                Reach out regarding computer vision data annotation pipelines,
                team leadership, or open-source work on GitHub.
              </p>

              <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                <a
                  href={PROFILE.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 border border-[#39ff14] bg-[#39ff14] px-5 py-2.5 font-mono text-xs font-bold uppercase tracking-wider text-[#05070a] transition-colors hover:bg-[#52ff30]"
                >
                  <GitHubIcon className="h-4 w-4" />
                  GitHub (@{PROFILE.handle})
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>

                <a
                  href={PROFILE.emailHref}
                  className="inline-flex items-center gap-2 border border-[#00e5ff]/50 bg-[#0a1016] px-5 py-2.5 font-mono text-xs uppercase tracking-wider text-[#00e5ff] transition-colors hover:border-[#39ff14] hover:text-[#39ff14]"
                >
                  <Mail className="h-4 w-4" />
                  {PROFILE.email}
                </a>

                <a
                  href={PROFILE.linkedinUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 border border-[#00e5ff]/50 bg-[#0a1016] px-5 py-2.5 font-mono text-xs uppercase tracking-wider text-[#00e5ff] transition-colors hover:border-[#39ff14] hover:text-[#39ff14]"
                >
                  <LinkedInIcon className="h-4 w-4" />
                  LinkedIn
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>

                <a
                  href={PROFILE.resumeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 border border-[#39ff14]/50 bg-[#39ff14]/10 px-5 py-2.5 font-mono text-xs uppercase tracking-wider text-[#39ff14] transition-colors hover:bg-[#39ff14] hover:text-[#05070a]"
                >
                  <FileText className="h-4 w-4" />
                  Resume (PDF)
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>

            <footer className="mt-10 font-mono text-[11px] text-[#8ea3a8]">
              {PROFILE.name} · The AI Operations Builder · Powered by Next.js,
              React Three Fiber & live GitHub REST API
            </footer>
          </div>
        </section>
      </main>

      {/* Repository Detail Slide-Over Panel */}
      <RepoDetailPanel
        repo={activeSelectedRepo}
        isNewlyDiscovered={
          activeSelectedRepo
            ? newlyAddedIds.has(activeSelectedRepo.id)
            : false
        }
        onClose={handleClosePanel}
        onReadmeLoaded={updateRepoReadme}
      />
    </div>
  );
}
