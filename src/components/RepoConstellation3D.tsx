"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Html, OrbitControls } from "@react-three/drei";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import * as THREE from "three";
import type { RepoItem } from "@/lib/types";

interface RepoConstellation3DProps {
  repos: RepoItem[];
  selectedRepoId: number | null;
  newlyAddedIds: Set<number>;
  isMobile: boolean;
  reducedMotion: boolean;
  onSelectRepo: (repo: RepoItem) => void;
}

interface PositionedRepo {
  repo: RepoItem;
  pos: [number, number, number];
  baseScale: number;
  color: string;
}

function getRepoColor(repo: RepoItem): string {
  if (repo.isFeatured) return "#39ff14";
  const lang = (repo.language || "").toLowerCase();
  if (lang === "python") return "#39ff14";
  if (lang === "javascript" || lang === "typescript") return "#00e5ff";
  if (lang === "jupyter notebook") return "#2de2b8";
  if (lang === "kotlin") return "#00c8ff";
  return "#00e5ff";
}

function computePositions(repos: RepoItem[], isMobile: boolean): PositionedRepo[] {
  const spreadX = isMobile ? 4.4 : 6.4;
  const spreadY = isMobile ? 2.2 : 1.9;
  const count = Math.max(repos.length, 1);

  return repos.map((repo, idx) => {
    // Deterministic well-spaced grid-wave lattice
    const cols = isMobile ? Math.min(4, count) : Math.min(6, Math.max(4, Math.ceil(Math.sqrt(count * 1.8))));
    const rows = Math.ceil(count / cols);
    const col = idx % cols;
    const row = Math.floor(idx / cols);

    const nx = cols > 1 ? col / (cols - 1) - 0.5 : 0;
    const ny = rows > 1 ? 0.5 - row / (rows - 1) : 0;

    // Gentle deterministic jitter so it feels organic like a 3D constellation
    const jitterX = Math.sin(repo.id * 1.73) * 0.25;
    const jitterY = Math.cos(repo.id * 2.19) * 0.22;
    const z = Math.sin(idx * 1.37 + repo.id * 0.01) * 1.65;

    return {
      repo,
      pos: [
        nx * spreadX * 1.85 + jitterX,
        ny * spreadY * 1.65 + jitterY,
        repo.isFeatured ? z * 0.45 + 0.9 : z,
      ],
      baseScale: repo.isFeatured ? 0.72 : 0.48,
      color: getRepoColor(repo),
    };
  });
}

function NodeBBox({ size, color }: { size: number; color: string }) {
  const edges = useMemo(() => {
    const b = new THREE.BoxGeometry(size, size, size);
    const e = new THREE.EdgesGeometry(b);
    b.dispose();
    return e;
  }, [size]);

  useEffect(() => {
    return () => edges.dispose();
  }, [edges]);

  return (
    <lineSegments geometry={edges}>
      <lineBasicMaterial color={color} transparent opacity={0.95} />
    </lineSegments>
  );
}

function RepoNode({
  item,
  index,
  isSelected,
  isHovered,
  isRecentlyAdded,
  reducedMotion,
  onHover,
  onUnhover,
  onSelect,
}: {
  item: PositionedRepo;
  index: number;
  isSelected: boolean;
  isHovered: boolean;
  isRecentlyAdded: boolean;
  reducedMotion: boolean;
  onHover: () => void;
  onUnhover: () => void;
  onSelect: () => void;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const meshRef = useRef<THREE.Mesh>(null);
  const entryScaleRef = useRef(isRecentlyAdded ? 0.01 : 1);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    if (groupRef.current) {
      const floatY = reducedMotion
        ? 0
        : Math.sin(state.clock.elapsedTime * 0.9 + index * 0.8) * 0.1;
      groupRef.current.position.set(
        item.pos[0],
        item.pos[1] + floatY,
        item.pos[2]
      );

      // Animate newly created repos scaling in
      entryScaleRef.current = THREE.MathUtils.lerp(
        entryScaleRef.current,
        1,
        reducedMotion ? 1 : 0.08
      );
      const targetScale =
        item.baseScale *
        entryScaleRef.current *
        (isSelected ? 1.24 : isHovered ? 1.15 : 1);
      groupRef.current.scale.lerp(
        new THREE.Vector3(targetScale, targetScale, targetScale),
        0.12
      );
    }

    if (meshRef.current && !reducedMotion) {
      meshRef.current.rotation.y += dt * (isHovered ? 0.9 : 0.25);
      meshRef.current.rotation.x += dt * (isHovered ? 0.4 : 0.1);
    }
  });

  const wireframeGeo = useMemo(() => {
    const ico = new THREE.IcosahedronGeometry(1.01, 1);
    const wire = new THREE.WireframeGeometry(ico);
    ico.dispose();
    return wire;
  }, []);

  useEffect(() => {
    return () => wireframeGeo.dispose();
  }, [wireframeGeo]);

  const active = isHovered || isSelected;
  const activeColor = isSelected ? "#39ff14" : isHovered ? "#00e5ff" : item.color;

  return (
    <group
      ref={groupRef}
      position={item.pos}
      onPointerOver={(e) => {
        e.stopPropagation();
        document.body.style.cursor = "pointer";
        onHover();
      }}
      onPointerOut={(e) => {
        e.stopPropagation();
        document.body.style.cursor = "auto";
        onUnhover();
      }}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
    >
      {/* Solid inner translucent faceted shape */}
      <mesh ref={meshRef}>
        <icosahedronGeometry args={[1, 1]} />
        <meshBasicMaterial
          color={activeColor}
          transparent
          opacity={active ? 0.36 : 0.2}
          depthWrite={false}
        />
        <lineSegments geometry={wireframeGeo}>
          <lineBasicMaterial
            color={activeColor}
            transparent
            opacity={active ? 0.95 : 0.65}
          />
        </lineSegments>
      </mesh>

      {/* Bounding box drawn on hover / selection */}
      {active && <NodeBBox size={2.35} color={isSelected ? "#39ff14" : "#00e5ff"} />}

      {/* Label overlay on hover / selection */}
      {active && (
        <Html
          position={[0, 1.55, 0]}
          center
          zIndexRange={[20, 0]}
          style={{ pointerEvents: "none" }}
        >
          <div className="font-mono-hud whitespace-nowrap border border-[#39ff14] bg-[#05070a]/95 px-2.5 py-1 text-[11px] shadow-[0_0_16px_rgba(57,255,20,0.3)]">
            <span className="font-bold text-[#e6f2f0]">{item.repo.name}</span>
            <span className="ml-2 text-[#00e5ff]">
              {item.repo.language || "Repo"}
            </span>
            {item.repo.demoUrl && (
              <span className="ml-2 bg-[#00e5ff] px-1 py-0.5 text-[9px] font-bold text-[#05070a]">
                DEMO
              </span>
            )}
            {(item.repo.isNew || isRecentlyAdded) && (
              <span className="ml-1.5 bg-[#39ff14] px-1 py-0.5 text-[9px] font-bold text-[#05070a]">
                NEW
              </span>
            )}
          </div>
        </Html>
      )}
    </group>
  );
}

function CameraRig({
  targetItem,
  defaultPos,
  controlsRef,
  reducedMotion,
}: {
  targetItem: PositionedRepo | null;
  defaultPos: [number, number, number];
  controlsRef: React.RefObject<OrbitControlsImpl | null>;
  reducedMotion: boolean;
}) {
  const { camera } = useThree();
  const desiredCamPos = useRef(new THREE.Vector3(...defaultPos));
  const desiredTarget = useRef(new THREE.Vector3(0, 0, 0));

  useEffect(() => {
    if (targetItem) {
      const [x, y, z] = targetItem.pos;
      desiredTarget.current.set(x, y, z);
      desiredCamPos.current.set(x, y + 0.3, z + 4.4);
    } else {
      desiredTarget.current.set(0, 0, 0);
      desiredCamPos.current.set(...defaultPos);
    }
  }, [targetItem, defaultPos]);

  useFrame(() => {
    const speed = reducedMotion ? 1 : 0.065;
    if (targetItem) {
      camera.position.lerp(desiredCamPos.current, speed);
      if (controlsRef.current) {
        controlsRef.current.target.lerp(desiredTarget.current, speed);
        controlsRef.current.update();
      }
    }
  });

  return null;
}

function DepthFrame() {
  const edges = useMemo(() => {
    const b = new THREE.BoxGeometry(15.5, 6.4, 5.2);
    const e = new THREE.EdgesGeometry(b);
    b.dispose();
    return e;
  }, []);

  useEffect(() => () => edges.dispose(), [edges]);

  return (
    <lineSegments geometry={edges}>
      <lineBasicMaterial color="#00e5ff" transparent opacity={0.12} />
    </lineSegments>
  );
}

export default function RepoConstellation3D({
  repos,
  selectedRepoId,
  newlyAddedIds,
  isMobile,
  reducedMotion,
  onSelectRepo,
}: RepoConstellation3DProps) {
  const [hoveredId, setHoveredId] = useState<number | null>(null);
  const controlsRef = useRef<OrbitControlsImpl | null>(null);

  const positioned = useMemo(
    () => computePositions(repos, isMobile),
    [repos, isMobile]
  );

  const selectedItem = useMemo(
    () => positioned.find((p) => p.repo.id === selectedRepoId) ?? null,
    [positioned, selectedRepoId]
  );

  const defaultCamPos: [number, number, number] = isMobile
    ? [0, 0.5, 13.5]
    : [0, 0.6, 11.4];

  return (
    <Canvas
      dpr={isMobile ? [1, 1.25] : [1, 1.75]}
      camera={{ position: defaultCamPos, fov: 44 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      style={{ background: "transparent" }}
      onPointerMissed={() => setHoveredId(null)}
    >
      <fog attach="fog" args={["#05070a", 12, 32]} />
      <DepthFrame />
      <OrbitControls
        ref={controlsRef}
        enableZoom={!isMobile}
        enablePan={false}
        maxDistance={18}
        minDistance={3.5}
        autoRotate={!reducedMotion && !hoveredId && !selectedRepoId}
        autoRotateSpeed={0.32}
      />
      <CameraRig
        targetItem={selectedItem}
        defaultPos={defaultCamPos}
        controlsRef={controlsRef}
        reducedMotion={reducedMotion}
      />
      {positioned.map((item, idx) => (
        <RepoNode
          key={item.repo.id}
          item={item}
          index={idx}
          isSelected={item.repo.id === selectedRepoId}
          isHovered={item.repo.id === hoveredId}
          isRecentlyAdded={newlyAddedIds.has(item.repo.id)}
          reducedMotion={reducedMotion}
          onHover={() => setHoveredId(item.repo.id)}
          onUnhover={() =>
            setHoveredId((prev) => (prev === item.repo.id ? null : prev))
          }
          onSelect={() => onSelectRepo(item.repo)}
        />
      ))}
    </Canvas>
  );
}
