import React from "react";
import * as THREE from "three";
import { useLook } from "./look";
import { GlassMaterial } from "./Glass";
import { Glow } from "./Glow";

const TIERS = [
  { r: 1.45, y: -1.0 },
  { r: 1.18, y: -0.6 },
  { r: 0.92, y: -0.2 },
  { r: 0.66, y: 0.2 },
];

/** central structure: stepped glass tiers around a light column. `charge` 0→1 fills it, `pulse` flashes it. */
export const Core: React.FC<{ frame: number; appear: number; charge: number; pulse: number; raw: string; primary: string }> = ({
  frame,
  appear,
  charge,
  pulse,
  raw,
  primary,
}) => {
  const look = useLook();
  const lit = 0.25 + 0.75 * charge;
  return (
    <group scale={0.85 + 0.15 * appear}>
      {TIERS.map((t, i) => (
        <group key={i} position={[0, t.y, 0]}>
          <mesh>
            <cylinderGeometry args={[t.r, t.r * 1.04, 0.2, 96, 1]} />
            <GlassMaterial opacity={appear} roughness={0.12} thickness={0.4} />
          </mesh>
          {/* engraved light ring on each tier, filling bottom→top with the charge */}
          <mesh position={[0, 0.101, 0]} rotation-x={-Math.PI / 2}>
            <ringGeometry args={[t.r * 0.9, t.r * 0.93, 96]} />
            <meshBasicMaterial
              color={primary}
              transparent
              opacity={appear * (0.15 + 0.85 * THREE.MathUtils.clamp(charge * 4 - i, 0, 1))}
              blending={look.blending}
              depthWrite={false}
              toneMapped={false}
            />
          </mesh>
        </group>
      ))}
      {/* light column */}
      <mesh position={[0, -0.3, 0]}>
        <cylinderGeometry args={[0.07, 0.07, 1.7, 24]} />
        <meshBasicMaterial color={raw} toneMapped={false} transparent opacity={appear * lit} />
      </mesh>
      {/* orbiting rings, frame-driven */}
      {[0, 1, 2].map((i) => (
        <mesh key={i} position={[0, -0.25 + i * 0.3, 0]} rotation={[-Math.PI / 2 + Math.sin(i * 2.1) * 0.05, 0, frame * (0.01 + i * 0.004) * (i % 2 ? -1 : 1) + i]}>
          <torusGeometry args={[1.85 + i * 0.25, 0.007, 8, 160, Math.PI * (1.2 + i * 0.25)]} />
          <meshBasicMaterial color={primary} transparent opacity={appear * (0.25 + 0.4 * charge) * (look.light ? 0.45 : 1)} blending={look.blending} depthWrite={false} toneMapped={false} />
        </mesh>
      ))}
      <Glow position={[0, 0.5, 0]} color={raw} size={2.2 + charge * 3 + pulse * 2.5} opacity={appear * (0.35 + 0.5 * charge + pulse * 0.4)} />
      <Glow position={[0, -0.3, 0]} color={primary} size={4.5} opacity={appear * 0.12 * lit} />
    </group>
  );
};
