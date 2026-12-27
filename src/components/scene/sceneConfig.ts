import type { RepoItem } from "@/lib/types";

export interface CameraWaypoint {
  id: "hero" | "projects" | "experience" | "skills" | "contact";
  position: [number, number, number];
  target: [number, number, number];
}

export const CAMERA_WAYPOINTS: CameraWaypoint[] = [
  { id: "hero", position: [0, 0.7, 11.5], target: [0, 0.25, 0] },
  { id: "projects", position: [0, 2.0, -7.5], target: [0, 0.4, -20] },
  { id: "experience", position: [0, 1.4, -34], target: [0, 0.6, -45] },
  { id: "skills", position: [0, 1.6, -56], target: [0, 0.5, -67] },
  { id: "contact", position: [0, 1.2, -76], target: [0, 0.4, -86] },
];

export interface PlacedRepo {
  repo: RepoItem;
  position: [number, number, number];
  scale: number;
  accent: string;
  phase: number;
}

const LANGUAGE_ACCENTS: Record<string, string> = {
  Python: "#39ff14",
  TypeScript: "#00e5ff",
  JavaScript: "#72f59f",
  "Jupyter Notebook": "#39ff14",
  HTML: "#00e5ff",
  CSS: "#54f0ff",
  Shell: "#39ff14",
  C: "#00c8ff",
  "C++": "#00e5ff",
  Java: "#5df2b8",
  Go: "#00e5ff",
  Rust: "#39ff14",
  Kotlin: "#00e5ff",
};

export function getLanguageColor(
  language: string | null,
  featured: boolean
): string {
  if (featured) return "#39ff14";
  if (language && LANGUAGE_ACCENTS[language]) return LANGUAGE_ACCENTS[language];
  return "#00e5ff";
}

function hashSeed(input: number): number {
  const x = Math.sin(input * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * Deterministic 3D layout placing featured repos prominently at the front center
 * and arranging remaining repos in a curved amphitheater arc around Z = -20.
 */
export function layoutRepos(repos: RepoItem[]): PlacedRepo[] {
  const featured = repos.filter((r) => r.isFeatured);
  const regular = repos.filter((r) => !r.isFeatured);
  const placed: PlacedRepo[] = [];

  featured.forEach((repo, i) => {
    const count = featured.length;
    const spreadX = count === 1 ? 0 : (i - (count - 1) / 2) * 3.8;
    const yOffset =
      (i % 2 === 0 ? 0.65 : -0.35) + (hashSeed(repo.id) - 0.5) * 0.4;
    const zOffset = -21.5 - Math.abs(spreadX) * 0.25;

    placed.push({
      repo,
      position: [spreadX, yOffset, zOffset],
      scale: 1.4,
      accent: "#39ff14",
      phase: hashSeed(repo.id + 7) * Math.PI * 2,
    });
  });

  const cols = Math.min(
    5,
    Math.max(2, Math.ceil(Math.sqrt(regular.length * 1.4)))
  );
  regular.forEach((repo, i) => {
    const row = Math.floor(i / cols);
    const col = i % cols;
    const itemsInRow = Math.min(cols, regular.length - row * cols);
    const centeredCol = col - (itemsInRow - 1) / 2;

    const jitterX = (hashSeed(repo.id + 1) - 0.5) * 0.85;
    const jitterY = (hashSeed(repo.id + 2) - 0.5) * 0.7;
    const jitterZ = (hashSeed(repo.id + 3) - 0.5) * 1.6;

    const x = centeredCol * 3.35 + jitterX;
    const baseY = featured.length > 0 ? -1.4 : 0.4;
    const y =
      baseY +
      (row % 2 === 0 ? 1.15 : -0.75) +
      (row > 1 ? (row - 1) * 0.6 : 0) +
      jitterY;
    const arcPull = Math.pow(centeredCol * 0.35, 2);
    const z = -24.5 - row * 2.6 + arcPull + jitterZ;

    placed.push({
      repo,
      position: [x, y, z],
      scale: 0.92,
      accent: getLanguageColor(repo.language, false),
      phase: hashSeed(repo.id + 11) * Math.PI * 2,
    });
  });

  return placed;
}
