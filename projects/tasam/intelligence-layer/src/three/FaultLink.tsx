import React, { useMemo } from "react";
import * as THREE from "three";
import { useCurrentFrame } from "remotion";
import { useTiming } from "../timing";
import { ExplainerTiming } from "../story";
import { sourcePosition } from "../layout";
import { prog, rand } from "../anim";
import { LightPath } from "./Streams";
import { Glow } from "./Glow";

type V3 = [number, number, number];
export const FAULT_RED = "#C8473D"; // used only for the fault; everything healthy stays in the brand palette

/** the sync link between two systems (store ↔ inventory): sweeps low in front of the core */
export const faultCurve = (n: number, narrow?: boolean) => {
  const a = sourcePosition(0, n, narrow), b = sourcePosition(n - 1, n, narrow);
  const pts: V3[] = [a, [a[0] * 0.55, 0.15, 2.4], [0, -0.05, 3.1], [b[0] * 0.55, 0.15, 2.4], b];
  return new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, "centripetal");
};

/**
 * The incident behind the film: the nightly sync between the store and inventory keeps failing.
 * Red and flickering while broken (problem beat), back as a steady amber line once the recommendation lands.
 */
export const FaultLink: React.FC<{ n: number; accent: string; dim: number }> = ({ n, accent, dim }) => {
  const frame = useCurrentFrame();
  const T = useTiming() as ExplainerTiming;
  const curve = useMemo(() => faultCurve(n, T.narrow), [n, T.narrow]);
  const broken = prog(frame, T.faultIn, T.faultIn + 30) * (1 - prog(frame, T.faultOut - 20, T.faultOut));
  const fixed = prog(frame, T.resolveIn, T.resolveIn + 30);
  if (broken <= 0 && fixed <= 0) return null;
  // stutter: the line drops out at irregular moments, like a link that keeps failing
  const flicker = 0.35 + 0.65 * (rand(Math.floor(frame / 3) + 11) > 0.3 ? 1 : 0.15);
  const mid = curve.getPoint(0.5);
  return (
    <group>
      {broken > 0 && (
        <>
          <LightPath curve={curve} color={FAULT_RED} progress={prog(frame, T.faultIn, T.faultIn + 34)} opacity={0.9 * broken * flicker * dim} />
          <Glow position={[mid.x, mid.y + 0.05, mid.z]} color={FAULT_RED} size={1.6 + 0.6 * Math.sin(frame / 4)} opacity={0.45 * broken * flicker * dim} />
        </>
      )}
      {fixed > 0 && <LightPath curve={curve} color={accent} progress={fixed} opacity={0.85 * dim} />}
    </group>
  );
};
