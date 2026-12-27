"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

function createLabelTexture(text: string): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 112;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    // Solid neon green annotation tag
    ctx.fillStyle = "#39ff14";
    ctx.fillRect(4, 12, canvas.width - 8, canvas.height - 24);
    ctx.strokeStyle = "#d8fff8";
    ctx.lineWidth = 3;
    ctx.strokeRect(4, 12, canvas.width - 8, canvas.height - 24);
    ctx.fillStyle = "#05070a";
    ctx.font = "700 54px 'JetBrains Mono', ui-monospace, monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 2);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

interface HeroPointCloudProps {
  isMobile: boolean;
  reducedMotion: boolean;
  showLabel: boolean;
}

interface CloudData {
  targets: Float32Array;
  starts: Float32Array;
  colors: Float32Array;
  count: number;
  boxWidth: number;
  boxHeight: number;
}

function buildNamePointCloud(isMobile: boolean): CloudData {
  const width = 960;
  const height = 280;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");

  const pts: Array<[number, number, number]> = [];

  if (ctx) {
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font =
      "700 108px 'Space Grotesk', system-ui, -apple-system, sans-serif";
    ctx.fillText("SIDDHARTH", width / 2, height * 0.33);
    ctx.fillText("TYAGI", width / 2, height * 0.72);

    const img = ctx.getImageData(0, 0, width, height).data;
    const step = isMobile ? 6 : 4;

    for (let y = 0; y < height; y += step) {
      for (let x = 0; x < width; x += step) {
        const alpha = img[(y * width + x) * 4 + 3];
        if (alpha > 120) {
          const nx = (x - width / 2) * 0.0112;
          const ny = -(y - height / 2) * 0.0112 + 0.35;
          const nz = (Math.random() - 0.5) * 0.16;
          pts.push([nx, ny, nz]);
        }
      }
    }
  }

  const count = pts.length;
  const targets = new Float32Array(count * 3);
  const starts = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);

  const green = new THREE.Color("#39ff14");
  const cyan = new THREE.Color("#00e5ff");
  const white = new THREE.Color("#d8fff8");
  const scratch = new THREE.Color();

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  for (let i = 0; i < count; i++) {
    const [tx, ty, tz] = pts[i];
    targets[i * 3] = tx;
    targets[i * 3 + 1] = ty;
    targets[i * 3 + 2] = tz;

    if (tx < minX) minX = tx;
    if (tx > maxX) maxX = tx;
    if (ty < minY) minY = ty;
    if (ty > maxY) maxY = ty;

    // Scattered initial spherical cloud
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    const radius = 5.5 + Math.random() * 6.5;
    starts[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
    starts[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta) + 0.4;
    starts[i * 3 + 2] = radius * Math.cos(phi) - 1.5;

    const mix = Math.min(1, Math.max(0, (tx + 4.5) / 9));
    scratch.copy(green).lerp(cyan, mix);
    if (Math.random() > 0.72) scratch.lerp(white, 0.55);

    colors[i * 3] = scratch.r;
    colors[i * 3 + 1] = scratch.g;
    colors[i * 3 + 2] = scratch.b;
  }

  const boxWidth = Number.isFinite(maxX - minX) ? maxX - minX + 1.1 : 8.6;
  const boxHeight = Number.isFinite(maxY - minY) ? maxY - minY + 0.9 : 3.2;

  return { targets, starts, colors, count, boxWidth, boxHeight };
}

function buildBoundingBoxLines(w: number, h: number, d: number): Float32Array {
  const hw = w / 2;
  const hh = h / 2;
  const hd = d / 2;
  const c = 0.55; // corner bracket length

  const segments: number[] = [];
  const corners: Array<[number, number, number]> = [
    [-hw, -hh, -hd],
    [hw, -hh, -hd],
    [-hw, hh, -hd],
    [hw, hh, -hd],
    [-hw, -hh, hd],
    [hw, -hh, hd],
    [-hw, hh, hd],
    [hw, hh, hd],
  ];

  for (const [x, y, z] of corners) {
    const sx = x > 0 ? -1 : 1;
    const sy = y > 0 ? -1 : 1;
    const sz = z > 0 ? -1 : 1;
    segments.push(x, y, z, x + sx * c, y, z);
    segments.push(x, y, z, x, y + sy * c, z);
    segments.push(x, y, z, x, y, z + sz * c);
  }

  return new Float32Array(segments);
}

export function HeroPointCloud({
  isMobile,
  reducedMotion,
  showLabel,
}: HeroPointCloudProps) {
  const groupRef = useRef<THREE.Group>(null);
  const pointsRef = useRef<THREE.Points>(null);
  const boxGroupRef = useRef<THREE.Group>(null);
  const boxMatRef = useRef<THREE.LineBasicMaterial>(null);
  const wireMatRef = useRef<THREE.LineBasicMaterial>(null);
  const labelMatRef = useRef<THREE.SpriteMaterial>(null);
  const progressRef = useRef(reducedMotion ? 1 : 0);

  const cloud = useMemo(() => buildNamePointCloud(isMobile), [isMobile]);
  const labelTexture = useMemo(() => createLabelTexture("person: 0.99"), []);

  const currentPositions = useMemo(() => {
    const arr = new Float32Array(cloud.count * 3);
    arr.set(reducedMotion ? cloud.targets : cloud.starts);
    return arr;
  }, [cloud, reducedMotion]);

  const bracketGeo = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute(
      "position",
      new THREE.BufferAttribute(
        buildBoundingBoxLines(cloud.boxWidth, cloud.boxHeight, 0.9),
        3
      )
    );
    return geo;
  }, [cloud.boxWidth, cloud.boxHeight]);

  const wireframeGeo = useMemo(() => {
    const box = new THREE.BoxGeometry(cloud.boxWidth, cloud.boxHeight, 0.9);
    const edges = new THREE.EdgesGeometry(box);
    box.dispose();
    return edges;
  }, [cloud.boxWidth, cloud.boxHeight]);

  useEffect(() => {
    return () => {
      labelTexture.dispose();
      bracketGeo.dispose();
      wireframeGeo.dispose();
    };
  }, [labelTexture, bracketGeo, wireframeGeo]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const pts = pointsRef.current;

    if (pts && progressRef.current < 1) {
      progressRef.current = Math.min(1, progressRef.current + dt * 0.48);
      const t = 1 - Math.pow(1 - progressRef.current, 3);
      const attr = pts.geometry.attributes.position as THREE.BufferAttribute;
      const arr = attr.array as Float32Array;

      for (let i = 0; i < arr.length; i++) {
        arr[i] = cloud.starts[i] + (cloud.targets[i] - cloud.starts[i]) * t;
      }
      attr.needsUpdate = true;
    }

    if (groupRef.current && !reducedMotion) {
      const elapsed = state.clock.elapsedTime;
      groupRef.current.position.y = Math.sin(elapsed * 0.65) * 0.08;
      groupRef.current.rotation.y = Math.sin(elapsed * 0.35) * 0.045;
    }

    const boxReveal = Math.max(
      0,
      Math.min(1, (progressRef.current - 0.55) / 0.45)
    );
    if (boxMatRef.current) {
      boxMatRef.current.opacity = boxReveal * 0.95;
    }
    if (wireMatRef.current) {
      wireMatRef.current.opacity = boxReveal * 0.24;
    }
    if (labelMatRef.current) {
      labelMatRef.current.opacity = showLabel ? boxReveal : 0;
    }
    if (boxGroupRef.current) {
      const scale = reducedMotion ? 1 : 0.94 + boxReveal * 0.06;
      boxGroupRef.current.scale.setScalar(scale);
    }
  });

  return (
    <group ref={groupRef} position={[0, 0.25, 0]}>
      <points ref={pointsRef}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            args={[currentPositions, 3]}
          />
          <bufferAttribute attach="attributes-color" args={[cloud.colors, 3]} />
        </bufferGeometry>
        <pointsMaterial
          size={isMobile ? 0.068 : 0.062}
          vertexColors
          transparent
          opacity={1}
          sizeAttenuation
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>

      <group ref={boxGroupRef} position={[0, 0.35, 0]}>
        <lineSegments geometry={wireframeGeo}>
          <lineBasicMaterial
            ref={wireMatRef}
            color="#39ff14"
            transparent
            opacity={reducedMotion ? 0.24 : 0}
          />
        </lineSegments>
        <lineSegments geometry={bracketGeo}>
          <lineBasicMaterial
            ref={boxMatRef}
            color="#39ff14"
            transparent
            opacity={reducedMotion ? 0.95 : 0}
          />
        </lineSegments>

        <sprite
          position={[
            -cloud.boxWidth / 2 + 1.15,
            cloud.boxHeight / 2 + 0.34,
            0.48,
          ]}
          scale={[2.35, 0.52, 1]}
        >
          <spriteMaterial
            ref={labelMatRef}
            map={labelTexture}
            transparent
            opacity={reducedMotion ? 1 : 0}
            depthTest={false}
          />
        </sprite>
      </group>
    </group>
  );
}
