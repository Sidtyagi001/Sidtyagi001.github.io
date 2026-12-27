"use client";

import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Grid } from "@react-three/drei";
import * as THREE from "three";
import type { RepoItem } from "@/lib/types";
import { CAMERA_WAYPOINTS } from "./sceneConfig";
import { HeroPointCloud } from "./HeroPointCloud";
import { RepoConstellation } from "./RepoConstellation";

interface AnnotationSceneProps {
  repos: RepoItem[];
  scrollProgress: number;
  selectedRepoId: number | null;
  selectedWorldPos: [number, number, number] | null;
  newlyDiscoveredIds: Set<number>;
  isMobile: boolean;
  reducedMotion: boolean;
  onSelectRepo: (repo: RepoItem, worldPos: [number, number, number]) => void;
}

function AmbientParticles({
  count,
  reducedMotion,
}: {
  count: number;
  reducedMotion: boolean;
}) {
  const ref = useRef<THREE.Points>(null);

  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 44;
      arr[i * 3 + 1] = (Math.random() - 0.5) * 18 + 1.5;
      arr[i * 3 + 2] = 10 - Math.random() * 110;
    }
    return arr;
  }, [count]);

  useFrame((state) => {
    if (ref.current && !reducedMotion) {
      ref.current.rotation.z = Math.sin(state.clock.elapsedTime * 0.05) * 0.02;
    }
  });

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        color="#00e5ff"
        size={0.07}
        transparent
        opacity={0.32}
        sizeAttenuation
        depthWrite={false}
      />
    </points>
  );
}

function CorridorFrames() {
  const zPositions = [-39, -51, -63, -75, -86];
  const edgesGeo = useMemo(() => {
    const box = new THREE.BoxGeometry(16, 8, 0.1);
    const edges = new THREE.EdgesGeometry(box);
    box.dispose();
    return edges;
  }, []);

  useEffect(() => () => edgesGeo.dispose(), [edgesGeo]);

  return (
    <group>
      {zPositions.map((z, idx) => (
        <lineSegments key={z} position={[0, 1.5, z]} geometry={edgesGeo}>
          <lineBasicMaterial
            color={idx % 2 === 0 ? "#00e5ff" : "#39ff14"}
            transparent
            opacity={0.14}
          />
        </lineSegments>
      ))}
    </group>
  );
}

function CameraRig({
  scrollProgress,
  selectedWorldPos,
  reducedMotion,
}: {
  scrollProgress: number;
  selectedWorldPos: [number, number, number] | null;
  reducedMotion: boolean;
}) {
  const { camera, pointer } = useThree();
  const targetVec = useRef(new THREE.Vector3(0, 0.25, 0));
  const desiredPos = useRef(new THREE.Vector3(0, 0.7, 11.5));
  const desiredTarget = useRef(new THREE.Vector3(0, 0.25, 0));

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);

    if (selectedWorldPos) {
      desiredPos.current.set(
        selectedWorldPos[0] + 0.6,
        selectedWorldPos[1] + 0.45,
        selectedWorldPos[2] + 4.4
      );
      desiredTarget.current.set(
        selectedWorldPos[0],
        selectedWorldPos[1],
        selectedWorldPos[2]
      );
    } else {
      const clamped = Math.max(0, Math.min(1, scrollProgress));
      const segments = CAMERA_WAYPOINTS.length - 1;
      const scaled = clamped * segments;
      const idx = Math.min(segments - 1, Math.floor(scaled));
      const localT = scaled - idx;
      const smoothT = localT * localT * (3 - 2 * localT);

      const from = CAMERA_WAYPOINTS[idx];
      const to = CAMERA_WAYPOINTS[idx + 1];

      desiredPos.current.set(
        THREE.MathUtils.lerp(from.position[0], to.position[0], smoothT),
        THREE.MathUtils.lerp(from.position[1], to.position[1], smoothT),
        THREE.MathUtils.lerp(from.position[2], to.position[2], smoothT)
      );
      desiredTarget.current.set(
        THREE.MathUtils.lerp(from.target[0], to.target[0], smoothT),
        THREE.MathUtils.lerp(from.target[1], to.target[1], smoothT),
        THREE.MathUtils.lerp(from.target[2], to.target[2], smoothT)
      );

      if (!reducedMotion) {
        desiredPos.current.x += pointer.x * 0.45;
        desiredPos.current.y += pointer.y * 0.25;
      }
    }

    const lambda = reducedMotion ? 20 : 4.2;
    camera.position.x = THREE.MathUtils.damp(
      camera.position.x,
      desiredPos.current.x,
      lambda,
      dt
    );
    camera.position.y = THREE.MathUtils.damp(
      camera.position.y,
      desiredPos.current.y,
      lambda,
      dt
    );
    camera.position.z = THREE.MathUtils.damp(
      camera.position.z,
      desiredPos.current.z,
      lambda,
      dt
    );

    targetVec.current.x = THREE.MathUtils.damp(
      targetVec.current.x,
      desiredTarget.current.x,
      lambda,
      dt
    );
    targetVec.current.y = THREE.MathUtils.damp(
      targetVec.current.y,
      desiredTarget.current.y,
      lambda,
      dt
    );
    targetVec.current.z = THREE.MathUtils.damp(
      targetVec.current.z,
      desiredTarget.current.z,
      lambda,
      dt
    );

    camera.lookAt(targetVec.current);
  });

  return null;
}

export default function AnnotationScene({
  repos,
  scrollProgress,
  selectedRepoId,
  selectedWorldPos,
  newlyDiscoveredIds,
  isMobile,
  reducedMotion,
  onSelectRepo,
}: AnnotationSceneProps) {
  return (
    <div className="fixed inset-0 z-0" aria-hidden="true">
      <Canvas
        dpr={isMobile ? [1, 1.35] : [1, 1.8]}
        camera={{ position: [0, 0.7, 11.5], fov: 50, near: 0.1, far: 160 }}
        gl={{
          antialias: !isMobile,
          alpha: false,
          powerPreference: "high-performance",
        }}
      >
        <color attach="background" args={["#05070a"]} />
        <fog attach="fog" args={["#05070a", 16, 62]} />

        <ambientLight intensity={0.45} />
        <directionalLight position={[6, 10, 8]} intensity={0.9} color="#e6fffb" />
        <pointLight
          position={[-6, 3, -16]}
          intensity={1.1}
          color="#39ff14"
          distance={34}
        />
        <pointLight
          position={[8, 4, -22]}
          intensity={1.0}
          color="#00e5ff"
          distance={34}
        />

        <Grid
          position={[0, -3.4, -36]}
          args={[120, 140]}
          cellSize={2}
          cellThickness={0.5}
          cellColor="#0c2630"
          sectionSize={10}
          sectionThickness={0.9}
          sectionColor="#00e5ff"
          fadeDistance={65}
          fadeStrength={1.6}
          infiniteGrid
        />

        <AmbientParticles
          count={isMobile ? 220 : 480}
          reducedMotion={reducedMotion}
        />
        <CorridorFrames />

        <HeroPointCloud
          isMobile={isMobile}
          reducedMotion={reducedMotion}
          showLabel={scrollProgress < 0.28}
        />

        <RepoConstellation
          repos={repos}
          selectedRepoId={selectedRepoId}
          newlyDiscoveredIds={newlyDiscoveredIds}
          reducedMotion={reducedMotion}
          onSelectRepo={onSelectRepo}
        />

        <CameraRig
          scrollProgress={scrollProgress}
          selectedWorldPos={selectedWorldPos}
          reducedMotion={reducedMotion}
        />
      </Canvas>
    </div>
  );
}
