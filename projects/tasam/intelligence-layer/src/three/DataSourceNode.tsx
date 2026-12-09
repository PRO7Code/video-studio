import React from "react";
import * as THREE from "three";
import { useLook } from "./look";
import { SourceShape } from "../config";
import { GlassMaterial } from "./Glass";
import { Glow } from "./Glow";

const Shape: React.FC<{ shape: SourceShape }> = ({ shape }) => {
  switch (shape) {
    case "octahedron":
      return <octahedronGeometry args={[0.62, 0]} />;
    case "icosahedron":
      return <icosahedronGeometry args={[0.6, 0]} />;
    case "torus":
      return <torusGeometry args={[0.46, 0.17, 24, 64]} />;
    case "dodecahedron":
      return <dodecahedronGeometry args={[0.58, 0]} />;
    case "box":
      return <boxGeometry args={[0.8, 0.8, 0.8]} />;
    case "knot":
      return <torusKnotGeometry args={[0.36, 0.11, 128, 16]} />;
  }
};

/**
 * One data source: a glass solid with a glowing data core. `appear` 0→1 builds it, `pulse` 0→1 flashes the
 * core when it emits. Rotation is driven by the frame passed in (never by useFrame).
 */
export const DataSourceNode: React.FC<{
  position: [number, number, number];
  shape: SourceShape;
  color: string;
  appear: number;
  pulse: number;
  frame: number;
  seed: number;
}> = ({ position, shape, color, appear, pulse, frame, seed }) => {
  const look = useLook();
  if (appear <= 0) return null;
  const s = 0.6 + 0.4 * appear;
  const rot = frame * 0.008 + seed;
  return (
    <group position={[position[0], position[1] - (1 - appear) * 0.6, position[2]]} scale={s}>
      <mesh rotation={[rot * 0.7, rot, rot * 0.3]}>
        <Shape shape={shape} />
        <GlassMaterial opacity={appear} />
      </mesh>
      {/* edge highlight */}
      <lineSegments rotation={[rot * 0.7, rot, rot * 0.3]}>
        <edgesGeometry args={[shapeGeometry(shape), 20]} />
        <lineBasicMaterial color={color} transparent opacity={(look.light ? 0.55 : 0.35) * appear} blending={look.blending} depthWrite={false} toneMapped={false} />
      </lineSegments>
      <mesh>
        <sphereGeometry args={[0.12, 24, 24]} />
        <meshBasicMaterial color={color} toneMapped={false} transparent opacity={appear} />
      </mesh>
      <Glow color={color} size={1.6 + pulse * 1.4} opacity={(0.45 + pulse * 0.5) * appear} />
    </group>
  );
};

const geoCache = new Map<SourceShape, THREE.BufferGeometry>();
const shapeGeometry = (shape: SourceShape) => {
  let g = geoCache.get(shape);
  if (!g) {
    g =
      shape === "octahedron" ? new THREE.OctahedronGeometry(0.62, 0)
      : shape === "icosahedron" ? new THREE.IcosahedronGeometry(0.6, 0)
      : shape === "torus" ? new THREE.TorusGeometry(0.46, 0.17, 8, 24)
      : shape === "dodecahedron" ? new THREE.DodecahedronGeometry(0.58, 0)
      : shape === "box" ? new THREE.BoxGeometry(0.8, 0.8, 0.8)
      : new THREE.TorusKnotGeometry(0.36, 0.11, 48, 6);
    geoCache.set(shape, g);
  }
  return g;
};
