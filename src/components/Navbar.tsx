"use client";

import { useEffect, useState } from "react";
import { Box, List } from "lucide-react";
import { PROFILE } from "@/data/profile";
import type { ViewMode } from "@/lib/types";

interface NavbarProps {
  activeSection: string;
  viewMode: ViewMode;
  webglAvailable: boolean;
  onToggleView: () => void;
}

const NAV_ITEMS = [
  { id: "hero", num: "00", label: "HERO" },
  { id: "projects", num: "01", label: "PROJECTS" },
  { id: "experience", num: "02", label: "EXPERIENCE" },
  { id: "skills", num: "03", label: "SKILLS" },
  { id: "contact", num: "04", label: "CONTACT" },
];

export function Navbar({
  activeSection,
  viewMode,
  webglAvailable,
  onToggleView,
}: NavbarProps) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const onScroll = () => {
      const doc = document.documentElement;
      const max = doc.scrollHeight - window.innerHeight;
      setProgress(max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header className="fixed inset-x-0 top-0 z-40 border-b border-cyan-400/15 bg-[#05070a]/85 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
        <a
          href="#hero"
          className="font-mono-hud flex items-center gap-2.5 text-xs font-semibold tracking-[0.18em] text-[#e6f2f0] transition-colors hover:text-[#39ff14]"
        >
          <span
            className="inline-block h-3 w-3 border-2 border-[#39ff14]"
            aria-hidden="true"
          />
          <span className="hidden sm:inline">{PROFILE.brand}</span>
          <span className="sm:hidden">STUDIO</span>
        </a>

        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-1 md:flex"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <a
                key={item.id}
                href={`#${item.id}`}
                className={`font-mono-hud px-2.5 py-1.5 text-[11px] tracking-[0.14em] transition-all ${
                  isActive
                    ? "border border-[#39ff14] bg-[#39ff14]/12 text-[#39ff14]"
                    : "border border-transparent text-[#98b0ad] hover:text-[#e6f2f0]"
                }`}
              >
                <span className="mr-1 opacity-60">{item.num}</span>
                {item.label}
              </a>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={onToggleView}
          disabled={!webglAvailable && viewMode === "2d"}
          title={
            !webglAvailable
              ? "WebGL unavailable — using 2D List fallback"
              : viewMode === "3d"
                ? "Switch to plain 2D List view"
                : "Switch to interactive 3D View"
          }
          className="font-mono-hud flex items-center gap-1.5 border border-[#00e5ff]/40 bg-[#0a1016]/80 px-3 py-1.5 text-[11px] font-medium tracking-[0.14em] text-[#00e5ff] transition-colors hover:border-[#39ff14] hover:text-[#39ff14] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {viewMode === "3d" ? (
            <>
              <List className="h-3.5 w-3.5" aria-hidden="true" />
              <span>2D LIST</span>
            </>
          ) : (
            <>
              <Box className="h-3.5 w-3.5" aria-hidden="true" />
              <span>3D VIEW</span>
            </>
          )}
        </button>
      </div>

      {/* Continuous green-to-cyan scroll progress bar */}
      <div className="h-[2px] w-full bg-transparent" aria-hidden="true">
        <div
          className="h-full origin-left bg-gradient-to-r from-[#39ff14] to-[#00e5ff] transition-[transform] duration-100"
          style={{ transform: `scaleX(${progress})` }}
        />
      </div>
    </header>
  );
}
