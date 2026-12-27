"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import * as THREE from "three";
import type { RepoItem } from "@/lib/types";
import { layoutRepos, type PlacedRepo } from "./sceneConfig";

interface RepoConstellationProps {
  repos: RepoItem[];
  selectedRepoId: number | null;
  newlyDiscoveredIds: Set<number>;
  reducedMotion: boolean;
  onSelectRepo: (repo: RepoItem, worldPos: [number, number, number]) => void;
}

function buildCornerBox(size: number): Float32Array {
  const h = size / 2;
  const c = size * 0.28;
  const segs: number[] = [];
  const corners: Array<[number, number, number]> = [
    [-h, -h, -h],
    [h, -h, -h],
    [-h, h, -h],
    [h, h, -h],
    [-h, -h, h],
    [h, -h, h],
    [-h, h, h],
    [h, h, h],
  ];

  for (const [x, y, z] of corners) {
    const sx = x > 0 ? -1 : 1;
    const sy = y > 0 ? -1 : 1;
    const sz = z > 0 ? -1 : 1;
    segs.push(x, y, z, x + sx * c, y, z);
    segs.push(x, y, z, x, y + sy * c, z);
    segs.push(x, y, z, x, y, z + sz * c);
  }

  return new Float32Array(segs);
}

interface RepoNodeProps {
  item: PlacedRepo;
  isSelected: boolean;
  isNewlyDiscovered: boolean;
  reducedMotion: boolean;
  onSelect: (repo: RepoItem, worldPos: [number, number, number]) => void;
}

function RepoNode({
  item,
  isSelected,
  isNewlyDiscovered,
  reducedMotion,
  onSelect,
}: RepoNodeProps) {
  const groupRef = useRef<THREE.Group>(null);
  const meshRef = useRef<THREE.Mesh>(null);
  const [hovered, setHovered] = useState(false);
  const spawnRef = useRef(
    reducedMotion ? 1 : isNewlyDiscovered ? 0.01 : 0.65
  );

  const cornerGeo = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute(
      "position",
      new THREE.BufferAttribute(buildCornerBox(1.85), 3)
    );
    return geo;
  }, []);

  useEffect(() => () => cornerGeo.dispose(), [cornerGeo]);

  const active = hovered || isSelected;
  const showNewBadge = item.repo.isNew || isNewlyDiscovered;

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const group = groupRef.current;
    const mesh = meshRef.current;
    if (!group || !mesh) return;

    // Animate newly discovered repos popping into the scene.
    if (spawnRef.current < 1) {
      spawnRef.current = Math.min(
        1,
        spawnRef.current + dt * (isNewlyDiscovered ? 1.4 : 2.2)
      );
    }

    const targetScale = item.scale * spawnRef.current * (active ? 1.14 : 1);
    group.scale.x = THREE.MathUtils.damp(group.scale.x, targetScale, 8, dt);
    group.scale.y = THREE.MathUtils.damp(group.scale.y, targetScale, 8, dt);
    group.scale.z = THREE.MathUtils.damp(group.scale.z, targetScale, 8, dt);

    if (!reducedMotion) {
      const t = state.clock.elapsedTime;
      group.position.y =
        item.position[1] + Math.sin(t * 0.9 + item.phase) * 0.14;
      mesh.rotation.y += dt * (item.repo.isFeatured ? 0.35 : 0.25);
      mesh.rotation.x = Math.sin(t * 0.4 + item.phase) * 0.18;
    }
  });

  const handlePointerOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    setHovered(true);
    document.body.style.cursor = "pointer";
  };

  const handlePointerOut = () => {
    setHovered(false);
    document.body.style.cursor = "auto";
  };

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    const pos = groupRef.current
      ? ([
          groupRef.current.position.x,
          groupRef.current.position.y,
          groupRef.current.position.z,
        ] as [number, number, number])
      : item.position;
    onSelect(item.repo, pos);
  };

  return (
    <group
      ref={groupRef}
      position={item.position}
      onPointerOver={handlePointerOver}
      onPointerOut={handlePointerOut}
      onClick={handleClick}
    >
      {/* Core interactive mesh */}
      <mesh ref={meshRef}>
        {item.repo.isFeatured ? (
          <octahedronGeometry args={[0.78, 0]} />
        ) : (
          <dodecahedronGeometry args={[0.62, 0]} />
        )}
        <meshStandardMaterial
          color="#0a161c"
          emissive={item.accent}
          emissiveIntensity={
            active ? 0.85 : item.repo.isFeatured ? 0.42 : 0.22
          }
          metalness={0.35}
          roughness={0.25}
          transparent
          opacity={active ? 0.92 : 0.78}
        />
      </mesh>

      {/* Subtle inner wireframe shell */}
      <mesh scale={item.repo.isFeatured ? 1.05 : 1.04}>
        {item.repo.isFeatured ? (
          <octahedronGeometry args={[0.78, 0]} />
        ) : (
          <dodecahedronGeometry args={[0.62, 0]} />
        )}
        <meshBasicMaterial
          color={item.accent}
          wireframe
          transparent
          opacity={active ? 0.95 : item.repo.isFeatured ? 0.6 : 0.35}
        />
      </mesh>

      {/* Bounding box corners shown on hover, selection, or featured */}
      {(active || item.repo.isFeatured) && (
        <lineSegments geometry={cornerGeo}>
          <lineBasicMaterial
            color={active ? "#39ff14" : "#00e5ff"}
            transparent
            opacity={active ? 0.95 : 0.32}
          />
        </lineSegments>
      )}

      {/* Floating annotation label shown only on hover or selection */}
      <Html
        position={[0, 1.18, 0]}
        center
        transform={false}
        zIndexRange={[6, 0]}
        style={{
          pointerEvents: "none",
          opacity: active ? 1 : 0,
          transition: "opacity 160ms ease",
        }}
      >
        <div
          className={`flex items-center gap-1.5 whitespace-nowrap border px-2 py-0.5 font-mono text-[10px] tracking-wide ${
            active
              ? "border-[#39ff14] bg-[#05070a]/95 text-[#e6f2f0] shadow-[0_0_16px_rgba(57,255,20,0.35)]"
              : "border-[#00e5ff]/45 bg-[#05070a]/85 text-[#cfe7e4]"
          }`}
        >
          <span
            className="inline-block h-1.5 w-1.5 rounded-full"
            style={{ backgroundColor: item.accent }}
          />
          <span className="font-semibold">{item.repo.name}</span>
          {item.repo.language && (
            <span className="text-[#8ea3a8]">· {item.repo.language}</span>
          )}
          {item.repo.demoUrl && (
            <span className="ml-0.5 bg-[#00e5ff] px-1 py-0 text-[9px] font-bold text-[#05070a]">
              DEMO
            </span>
          )}
          {showNewBadge && (
            <span className="ml-0.5 bg-[#39ff14] px-1 py-0 text-[9px] font-bold text-[#05070a]">
              NEW
            </span>
          )}
        </div>
      </Html>
    </group>
  );
}

export function RepoConstellation({
  repos,
  selectedRepoId,
  newlyDiscoveredIds,
  reducedMotion,
  onSelectRepo,
}: RepoConstellationProps) {
  const placed = useMemo(() => layoutRepos(repos), [repos]);

  return (
    <group>
      {placed.map((item) => (
        <RepoNode
          key={item.repo.id}
          item={item}
          isSelected={selectedRepoId === item.repo.id}
          isNewlyDiscovered={newlyDiscoveredIds.has(item.repo.id)}
          reducedMotion={reducedMotion}
          onSelect={onSelectRepo}
        />
      ))}
    </group>
  );
}
