"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import * as THREE from "three";

interface HeroScene3DProps {
  lines: readonly string[];
  isMobile: boolean;
  reducedMotion: boolean;
}

interface VoxelTarget {
  x: number;
  y: number;
  z: number;
  sx: number;
  sy: number;
  sz: number;
  color: THREE.Color;
  delay: number;
}

function sampleTextToVoxels(
  lines: readonly string[],
  isMobile: boolean
): { voxels: VoxelTarget[]; bounds: { w: number; h: number; d: number } } {
  const width = 560;
  const height = 220;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return { voxels: [], bounds: { w: 7, h: 2.8, d: 0.9 } };
  }

  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "800 84px system-ui, -apple-system, 'Segoe UI', sans-serif";

  const lineGap = 94;
  const startY = height / 2 - ((lines.length - 1) * lineGap) / 2;
  lines.forEach((line, i) => {
    ctx.fillText(line, width / 2, startY + i * lineGap);
  });

  const data = ctx.getImageData(0, 0, width, height).data;
  const step = isMobile ? 5 : 4;
  const voxels: VoxelTarget[] = [];

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  const green = new THREE.Color("#39ff14");
  const cyan = new THREE.Color("#00e5ff");
  const mint = new THREE.Color("#b8fff0");

  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < width; x += step) {
      const alpha = data[(y * width + x) * 4 + 3];
      if (alpha > 110) {
        const px = (x - width / 2) * 0.0155;
        const py = -(y - height / 2) * 0.0155;
        const pz = (((x * 13 + y * 7) % 11) / 10 - 0.5) * 0.24;

        minX = Math.min(minX, px);
        maxX = Math.max(maxX, px);
        minY = Math.min(minY, py);
        maxY = Math.max(maxY, py);

        // Deterministic scatter start position
        const seed1 = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
        const seed2 = Math.sin(x * 39.3468 + y * 11.135) * 24634.6345;
        const seed3 = Math.sin(x * 73.156 + y * 52.235) * 19283.4712;
        const r1 = seed1 - Math.floor(seed1);
        const r2 = seed2 - Math.floor(seed2);
        const r3 = seed3 - Math.floor(seed3);

        const mixColor = new THREE.Color().copy(cyan);
        if (r1 > 0.72) mixColor.lerp(green, 0.75);
        else if (r2 > 0.45) mixColor.lerp(mint, 0.55);

        voxels.push({
          x: px,
          y: py,
          z: pz,
          sx: (r1 - 0.5) * 14,
          sy: (r2 - 0.5) * 7,
          sz: (r3 - 0.3) * 10,
          color: mixColor,
          delay: r1 * 0.45,
        });
      }
    }
  }

  const w = Number.isFinite(maxX - minX) ? maxX - minX + 0.85 : 7.5;
  const h = Number.isFinite(maxY - minY) ? maxY - minY + 0.7 : 3.0;
  return { voxels, bounds: { w, h, d: 1.0 } };
}

function BoundingBoxCorners({
  w,
  h,
  d,
  progress,
}: {
  w: number;
  h: number;
  d: number;
  progress: number;
}) {
  const geometry = useMemo(() => {
    const hw = w / 2;
    const hh = h / 2;
    const hd = d / 2;
    const c = Math.min(w, h) * 0.16;

    const segs: number[] = [];
    const addCorner = (x: number, y: number, z: number) => {
      const sx = Math.sign(x) || 1;
      const sy = Math.sign(y) || 1;
      const sz = Math.sign(z) || 1;
      // X arm
      segs.push(x, y, z, x - sx * c, y, z);
      // Y arm
      segs.push(x, y, z, x, y - sy * c, z);
      // Z arm
      segs.push(x, y, z, x, y, z - sz * Math.min(c, d * 0.45));
    };

    for (const x of [-hw, hw]) {
      for (const y of [-hh, hh]) {
        for (const z of [-hd, hd]) {
          addCorner(x, y, z);
        }
      }
    }

    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(segs, 3));
    return g;
  }, [w, h, d]);

  const boxGeometry = useMemo(() => {
    const b = new THREE.BoxGeometry(w, h, d);
    const e = new THREE.EdgesGeometry(b);
    b.dispose();
    return e;
  }, [w, h, d]);

  useEffect(() => {
    return () => {
      geometry.dispose();
      boxGeometry.dispose();
    };
  }, [geometry, boxGeometry]);

  const opacity = Math.min(1, Math.max(0, (progress - 0.55) / 0.4));

  return (
    <group>
      <lineSegments geometry={boxGeometry}>
        <lineBasicMaterial
          color="#39ff14"
          transparent
          opacity={opacity * 0.42}
        />
      </lineSegments>
      <lineSegments geometry={geometry}>
        <lineBasicMaterial
          color="#39ff14"
          transparent
          opacity={opacity * 0.95}
        />
      </lineSegments>
      {opacity > 0.2 && (
        <Html
          position={[-w / 2, h / 2 + 0.34, d / 2]}
          transform={false}
          zIndexRange={[10, 0]}
          style={{
            opacity,
            pointerEvents: "none",
            transform: "translate(0, -100%)",
          }}
        >
          <div className="font-mono-hud whitespace-nowrap bg-[#39ff14] px-2.5 py-1 text-[11px] font-bold tracking-[0.08em] text-[#05070a] shadow-[0_0_20px_rgba(57,255,20,0.45)] sm:text-xs">
            person: 0.99
          </div>
        </Html>
      )}
    </group>
  );
}

function PointCloudName({
  lines,
  isMobile,
  reducedMotion,
}: HeroScene3DProps) {
  const groupRef = useRef<THREE.Group>(null);
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const elapsedRef = useRef(0);
  const [boxProgress, setBoxProgress] = useState(reducedMotion ? 1 : 0);
  const lastReportedRef = useRef(reducedMotion ? 1 : 0);

  const { voxels, bounds } = useMemo(
    () => sampleTextToVoxels(lines, isMobile),
    [lines, isMobile]
  );

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const size = isMobile ? 0.056 : 0.045;

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    voxels.forEach((v, i) => {
      mesh.setColorAt(i, v.color);
    });
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [voxels]);

  useFrame((state, delta) => {
    const mesh = meshRef.current;
    if (!mesh) return;

    const dt = Math.min(delta, 0.05);
    elapsedRef.current += dt;
    const t = reducedMotion ? 3 : elapsedRef.current;

    const globalProgress = Math.min(1, t / 1.55);
    if (Math.abs(globalProgress - lastReportedRef.current) > 0.03) {
      lastReportedRef.current = globalProgress;
      setBoxProgress(globalProgress);
    }

    for (let i = 0; i < voxels.length; i++) {
      const v = voxels[i];
      const localT = reducedMotion
        ? 1
        : Math.min(1, Math.max(0, (t - v.delay) / 1.15));
      const eased = 1 - Math.pow(1 - localT, 3);

      const x = THREE.MathUtils.lerp(v.sx, v.x, eased);
      const y = THREE.MathUtils.lerp(v.sy, v.y, eased);
      const z = THREE.MathUtils.lerp(v.sz, v.z, eased);

      dummy.position.set(x, y, z);
      const scale = 0.25 + 0.75 * eased;
      dummy.scale.setScalar(scale);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;

    if (groupRef.current && !reducedMotion) {
      const targetRotY = state.pointer.x * 0.14;
      const targetRotX = -state.pointer.y * 0.08;
      groupRef.current.rotation.y = THREE.MathUtils.lerp(
        groupRef.current.rotation.y,
        targetRotY,
        0.05
      );
      groupRef.current.rotation.x = THREE.MathUtils.lerp(
        groupRef.current.rotation.x,
        targetRotX,
        0.05
      );
    }
  });

  if (voxels.length === 0) return null;

  return (
    <group ref={groupRef} position={[0, 0.35, 0]}>
      <instancedMesh
        ref={meshRef}
        args={[undefined, undefined, voxels.length]}
        frustumCulled={false}
      >
        <boxGeometry args={[size, size, size]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
      <BoundingBoxCorners
        w={bounds.w}
        h={bounds.h}
        d={bounds.d}
        progress={boxProgress}
      />
    </group>
  );
}

function FloorGrid() {
  return (
    <group position={[0, -2.15, 0]}>
      <gridHelper args={[48, 28, "#00e5ff", "#003942"]} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]}>
        <planeGeometry args={[48, 48]} />
        <meshBasicMaterial color="#05070a" transparent opacity={0.55} />
      </mesh>
    </group>
  );
}

function AmbientParticles({ count }: { count: number }) {
  const ref = useRef<THREE.Points>(null);

  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const s1 = Math.sin(i * 12.9898) * 43758.5453;
      const s2 = Math.sin(i * 78.233) * 24634.6345;
      const s3 = Math.sin(i * 39.425) * 19283.4712;
      arr[i * 3] = (s1 - Math.floor(s1) - 0.5) * 24;
      arr[i * 3 + 1] = (s2 - Math.floor(s2) - 0.5) * 12;
      arr[i * 3 + 2] = (s3 - Math.floor(s3) - 0.5) * 18 - 4;
    }
    return arr;
  }, [count]);

  useFrame((_, delta) => {
    if (ref.current) {
      ref.current.rotation.y += Math.min(delta, 0.05) * 0.015;
    }
  });

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          args={[positions, 3]}
        />
      </bufferGeometry>
      <pointsMaterial
        color="#00e5ff"
        size={0.04}
        transparent
        opacity={0.35}
        sizeAttenuation
      />
    </points>
  );
}

export default function HeroScene3D({
  lines,
  isMobile,
  reducedMotion,
}: HeroScene3DProps) {
  return (
    <Canvas
      dpr={isMobile ? [1, 1.25] : [1, 1.75]}
      camera={{ position: [0, 0.4, isMobile ? 11.2 : 8.6], fov: 42 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      style={{ background: "transparent" }}
      aria-label="3D point cloud assembling into Siddharth Tyagi with person: 0.99 bounding box"
    >
      <fog attach="fog" args={["#05070a", 9, 28]} />
      <FloorGrid />
      {!reducedMotion && <AmbientParticles count={isMobile ? 60 : 120} />}
      <PointCloudName
        lines={lines}
        isMobile={isMobile}
        reducedMotion={reducedMotion}
      />
    </Canvas>
  );
}
