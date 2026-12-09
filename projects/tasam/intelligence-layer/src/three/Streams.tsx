import React, { useMemo } from "react";
import * as THREE from "three";
import { useLook } from "./look";
import { glowTexture } from "./glow";
import { rand } from "../anim";

type V3 = [number, number, number];

export const makeArc = (from: V3, to: V3, lift = 1.4): THREE.CatmullRomCurve3 => {
  const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to);
  const m1 = a.clone().lerp(b, 0.38).add(new THREE.Vector3(0, lift, 0));
  const m2 = a.clone().lerp(b, 0.78).add(new THREE.Vector3(0, lift * 0.75, 0));
  return new THREE.CatmullRomCurve3([a, m1, m2, b], false, "centripetal");
};

/** light path that draws itself along a curve (progress 0→1), with a soft outer glow tube */
export const LightPath: React.FC<{ curve: THREE.Curve<THREE.Vector3>; color: string; progress: number; opacity: number }> = ({
  curve,
  color,
  progress,
  opacity,
}) => {
  const look = useLook();
  const [core, halo] = useMemo(
    () => [new THREE.TubeGeometry(curve, 160, 0.011, 6, false), new THREE.TubeGeometry(curve, 160, 0.055, 8, false)],
    [curve],
  );
  const p = Math.max(0, Math.min(1, progress));
  core.setDrawRange(0, Math.floor(160 * p) * 6 * 6);
  halo.setDrawRange(0, Math.floor(160 * p) * 8 * 6);
  if (p <= 0 || opacity <= 0) return null;
  return (
    <>
      <mesh geometry={core} renderOrder={5}>
        <meshBasicMaterial color={color} transparent opacity={0.75 * opacity} blending={look.blending} depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh geometry={halo} renderOrder={5}>
        <meshBasicMaterial color={color} transparent opacity={(look.light ? 0.05 : 0.07) * opacity} blending={look.blending} depthWrite={false} toneMapped={false} />
      </mesh>
    </>
  );
};

/**
 * Particles travelling along curves. Fully frame-driven: each particle has a phase and a travel time, it is
 * emitted only inside [start, end] and fades in/out at the ends of its path.
 */
export const ParticleFlow: React.FC<{
  curves: THREE.Curve<THREE.Vector3>[];
  perCurve: number;
  frame: number;
  start: number;
  end: number;
  travel: number; // frames to traverse a curve
  color: string;
  size: number;
  intensity?: number;
  seed?: number;
}> = ({ curves, perCurve, frame, start, end, travel, color, size, intensity = 1, seed = 0 }) => {
  const look = useLook();
  const bgCol = useMemo(() => new THREE.Color(look.bg), [look.bg]);
  const samples = useMemo(() => curves.map((c) => c.getSpacedPoints(240)), [curves]);
  const n = curves.length * perCurve;
  const geom = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    return g;
  }, [n]);
  const base = useMemo(() => new THREE.Color(color), [color]);

  const pos = geom.attributes.position as THREE.BufferAttribute;
  const col = geom.attributes.color as THREE.BufferAttribute;
  const tmp = new THREE.Vector3();
  for (let c = 0; c < curves.length; c++) {
    const pts = samples[c];
    for (let j = 0; j < perCurve; j++) {
      const i = c * perCurve + j;
      const r = rand(i * 3.17 + seed);
      const D = travel * (0.75 + 0.5 * rand(i * 1.31 + seed + 5));
      const t = (frame - start) / D + r;
      const cycle = Math.floor(t);
      const emitted = start + (cycle - r) * D;
      let a = 0;
      let u = t - cycle;
      if (cycle - r >= 0 && emitted <= end && frame >= start) {
        a = Math.min(1, u / 0.08, (1 - u) / 0.12) * intensity;
      }
      u = Math.max(0, Math.min(1, u));
      const k = u * (pts.length - 1);
      const k0 = Math.floor(k), k1 = Math.min(pts.length - 1, k0 + 1);
      tmp.copy(pts[k0]).lerp(pts[k1], k - k0);
      // tiny lateral jitter so streams read as many packets, not a single line
      const jx = (rand(i + 11.1 + seed) - 0.5) * 0.08, jy = (rand(i + 23.7 + seed) - 0.5) * 0.08;
      pos.setXYZ(i, tmp.x + jx, tmp.y + jy, tmp.z);
      const b = Math.max(0, a) * (0.55 + 0.45 * rand(i + 41 + seed));
      if (look.light) {
        // normal blending on paper: fade toward the background colour instead of toward black
        const k = Math.min(1, b * 1.6);
        col.setXYZ(i, bgCol.r + (base.r - bgCol.r) * k, bgCol.g + (base.g - bgCol.g) * k, bgCol.b + (base.b - bgCol.b) * k);
      } else col.setXYZ(i, base.r * b, base.g * b, base.b * b);
    }
  }
  pos.needsUpdate = true;
  col.needsUpdate = true;

  return (
    <points geometry={geom} renderOrder={12} frustumCulled={false}>
      <pointsMaterial
        map={glowTexture()}
        size={size}
        sizeAttenuation
        vertexColors
        transparent
        blending={look.blending}
        depthWrite={false}
        toneMapped={false}
      />
    </points>
  );
};
