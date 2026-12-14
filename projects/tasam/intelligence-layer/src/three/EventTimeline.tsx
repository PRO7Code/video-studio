import React, { useMemo } from "react";
import { useCurrentFrame } from "remotion";
import { useLook } from "./look";
import { useTiming } from "../timing";
import { ExplainerTiming, RAIL, Story, eventLift, eventPosition } from "../story";
import { CORE_TOP } from "../layout";
import { prog, easeOut } from "../anim";
import { GlassMaterial } from "./Glass";
import { Glow } from "./Glow";
import { LightPath, ParticleFlow, makeArc } from "./Streams";

/** a glass rail of dated events (competitor moves, trends, campaigns) that feed the core */
export const EventTimeline: React.FC<{ story: Story; ink: string; accent: string; raw: string; dim: number }> = ({ story, ink, accent, raw, dim }) => {
  const frame = useCurrentFrame();
  const T = useTiming() as ExplainerTiming;
  const look = useLook();
  const n = story.events.length;
  const pos = useMemo(() => story.events.map((_, i) => eventPosition(i, n, T.narrow)), [story.events, n, T.narrow]);
  const feeds = useMemo(() => pos.map((p) => makeArc([p[0], p[1] + 0.2, p[2]], CORE_TOP, 1.1)), [pos]);
  const railIn = prog(frame, T.timelineIn - 20, T.timelineIn + 30, easeOut);
  const out = 1 - prog(frame, T.graphStart + 60, T.graphStart + 110);
  if (railIn <= 0 || out <= 0) return null;
  const len = Math.abs(RAIL.x0 - RAIL.x1) * (T.narrow ? 0.6 : 1) + 1.6;
  return (
    <group>
      {/* rail: thin glass bar + engraved line that draws right → left */}
      <mesh position={[0, RAIL.y - 0.08, RAIL.z]} scale={[railIn, 1, 1]}>
        <boxGeometry args={[len, 0.05, 0.5]} />
        <GlassMaterial opacity={0.9 * out} roughness={0.1} thickness={0.2} />
      </mesh>
      <mesh position={[(len / 2) * (1 - railIn), RAIL.y - 0.05, RAIL.z + 0.26]} scale={[railIn, 1, 1]}>
        <boxGeometry args={[len, 0.006, 0.006]} />
        <meshBasicMaterial color={ink} transparent opacity={0.7 * out * dim} toneMapped={false} />
      </mesh>
      {story.events.map((e, i) => {
        const at = T.timelineIn + i * T.eventStagger;
        const a = prog(frame, at, at + 18, easeOut) * out;
        if (a <= 0) return null;
        const hot = e.kind === "competitor" || e.kind === "price" || e.kind === "marketplace" || e.kind === "system" || e.kind === "campaign";
        const pulse = Math.max(0, 1 - Math.abs(frame - at - 4) / 14);
        const c = hot ? accent : raw;
        return (
          <group key={i} position={pos[i]}>
            <mesh position={[0, 0.02, 0]} scale={[a, a, a]}>
              <cylinderGeometry args={[0.2, 0.2, 0.08, 48]} />
              <GlassMaterial opacity={a} thickness={0.2} />
            </mesh>
            <mesh position={[0, 0.09, 0]}>
              <sphereGeometry args={[0.055, 20, 20]} />
              <meshBasicMaterial color={c} toneMapped={false} transparent opacity={a} />
            </mesh>
            {/* stem toward the label */}
            <mesh position={[0, ((eventLift(i, T.narrow) - 0.1) / 2) * a, 0]}>
              <boxGeometry args={[0.006, (eventLift(i, T.narrow) - 0.15) * a, 0.006]} />
              <meshBasicMaterial color={ink} transparent opacity={0.45 * a * dim} toneMapped={false} />
            </mesh>
            <Glow position={[0, 0.1, 0]} color={c} size={0.9 + pulse * 1.6} opacity={(0.35 + pulse * 0.6) * a * (look.light ? 0.9 : 1)} />
          </group>
        );
      })}
      {feeds.map((curve, i) => {
        const at = T.timelineIn + i * T.eventStagger + 10;
        return <LightPath key={i} curve={curve} color={raw} progress={prog(frame, at, at + 30)} opacity={0.45 * out * dim} />;
      })}
      <ParticleFlow curves={feeds} perCurve={18} frame={frame} start={T.timelineIn + 20} end={T.graphStart + 40} travel={44} color={raw} size={0.15} intensity={out * dim} seed={130} />
    </group>
  );
};
