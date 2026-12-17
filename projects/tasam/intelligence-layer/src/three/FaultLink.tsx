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
export const FAULT_RED = "#C8473D"; // used only for faults; everything healthy stays in the brand palette

/** the incidents behind the film: links between two systems that break, one after another */
export type Fault = { roleAr: string; from: number; to: number; labelAr: string; subAr: string; at: number /** label point along the arc */; delay: number; depth: number };
export type FaultText = { roleAr: string; labelAr: string; subAr: string };
const DEFAULT_FAULTS = (n: number): Fault[] => [
  { roleAr: "مدير المتجر", from: 0, to: n - 1, labelAr: "الدفع يُرفض من الصباح… والكل يظن اليوم هادئ", subAr: "بوابة الدفع تفشل بصمت", at: 0.36, delay: 0, depth: 3.1 },
  { roleAr: "مدير المبيعات", from: 0, to: 2, labelAr: "أكبر عميل يقلّل طلباته… ولم ينتبه أحد", subAr: "تراجع هادئ منذ أسابيع", at: 0.5, delay: 26, depth: 2.4 },
  { roleAr: "مدير التسويق", from: 4, to: 2, labelAr: "المنافس خفّض سعره أمس… وعملاؤك عرفوا قبلك", subAr: "سعرك لم يتغيّر", at: 0.62, delay: 52, depth: 2.6 },
];
/** the three opening problems; a film can swap their wording (roles, lines) and keep the staging */
export const faultsFor = (n: number, texts?: FaultText[]): Fault[] => DEFAULT_FAULTS(n).map((f, i) => (texts?.[i] ? { ...f, ...texts[i] } : f));

export const faultCurve = (f: Fault, n: number, narrow?: boolean) => {
  const a = sourcePosition(f.from, n, narrow), b = sourcePosition(f.to, n, narrow);
  const mx = (a[0] + b[0]) / 2;
  const pts: V3[] = [a, [a[0] * 0.6 + mx * 0.4, 0.15, f.depth * 0.75], [mx, -0.05, f.depth], [b[0] * 0.6 + mx * 0.4, 0.15, f.depth * 0.75], b];
  return new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, "centripetal");
};

/** red and stuttering while broken (problem beat), steady amber once the recommendations land */
export const FaultLink: React.FC<{ n: number; accent: string; dim: number }> = ({ n, accent, dim }) => {
  const frame = useCurrentFrame();
  const T = useTiming() as ExplainerTiming;
  const faults = useMemo(() => faultsFor(n).map((f) => ({ f, curve: faultCurve(f, n, T.narrow) })), [n, T.narrow]);
  return (
    <group>
      {faults.map(({ f, curve }, i) => {
        const s = T.faultIn + f.delay;
        const broken = prog(frame, s, s + 24) * (1 - prog(frame, T.faultOut - 20, T.faultOut));
        const fixed = prog(frame, T.resolveIn + i * 8, T.resolveIn + i * 8 + 26);
        if (broken <= 0 && fixed <= 0) return null;
        const flicker = 0.35 + 0.65 * (rand(Math.floor(frame / 3) + 11 + i * 37) > 0.3 ? 1 : 0.15);
        const mid = curve.getPoint(f.at);
        return (
          <group key={i}>
            {broken > 0 && (
              <>
                <LightPath curve={curve} color={FAULT_RED} progress={prog(frame, s, s + 28)} opacity={0.9 * broken * flicker * dim} />
                <Glow position={[mid.x, mid.y + 0.05, mid.z]} color={FAULT_RED} size={1.3 + 0.5 * Math.sin(frame / 4 + i)} opacity={0.4 * broken * flicker * dim} />
              </>
            )}
            {fixed > 0 && <LightPath curve={curve} color={accent} progress={fixed} opacity={0.85 * dim} />}
          </group>
        );
      })}
    </group>
  );
};
