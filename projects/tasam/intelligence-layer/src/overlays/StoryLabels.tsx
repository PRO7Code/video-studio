import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { FilmConfig } from "../config";
import { ExplainerTiming, Story, clusterCenter, eventLift, eventPosition } from "../story";
import { useTiming } from "../timing";
import { project, useCameraKeys } from "../camera";
import { prog, easeOut } from "../anim";
import { arabic, mono, text } from "../fonts";

/** labels for the dated events on the rail, projected onto the 3D markers */
export const EventLabels: React.FC<{ config: FilmConfig; story: Story }> = ({ config, story }) => {
  const frame = useCurrentFrame();
  const T = useTiming() as ExplainerTiming;
  const camKeys = useCameraKeys();
  const { width, height } = useVideoConfig();
  const c = config.brand.colors;
  const light = config.brand.theme === "light";
  const out = 1 - prog(frame, T.graphStart + 30, T.graphStart + 60);
  if (out <= 0) return null;
  const n = story.events.length;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {story.events.map((e, i) => {
        const at = T.timelineIn + i * T.eventStagger + 6;
        const a = prog(frame, at, at + 18, easeOut) * out;
        if (a <= 0) return null;
        const p = eventPosition(i, n, T.narrow);
        const pr = project([p[0], p[1] + eventLift(i, T.narrow), p[2]], frame, width, height, camKeys);
        const hot = e.kind === "competitor" || e.kind === "price" || e.kind === "marketplace" || e.kind === "system" || e.kind === "campaign";
        const k = T.narrow ? 0.9 : Math.max(0.95, Math.min(1.3, pr.scale / 80));
        return (
          <div key={i} style={{ position: "absolute", left: pr.x, top: pr.y, transform: `translate(-50%, -100%) translateY(${(1 - a) * 12}px) scale(${k})`, transformOrigin: "50% 100%", opacity: a, direction: "rtl", textAlign: "center", width: T.narrow ? 200 : 230, ...(T.narrow ? { background: light ? "rgba(243,243,239,0.78)" : "rgba(11,12,15,0.62)", padding: "6px 8px 8px", borderRadius: 6, backdropFilter: "blur(6px)" } : {}) }}>
            <div style={{ display: "inline-block", fontFamily: text, fontSize: 16, fontWeight: 500, padding: "2px 12px 2px 16px", color: hot ? "#0B0C0F" : c.text, background: hot ? c.insight : light ? "rgba(20,22,26,0.08)" : "rgba(243,243,239,0.12)", clipPath: "polygon(0 0,100% 0,100% 100%,8px 100%,0 calc(100% - 10px))" }}>
              {story.kindLabelAr[e.kind]}
            </div>
            <div style={{ fontFamily: mono, fontSize: 17, letterSpacing: 1, color: light ? "#8A5A00" : c.insight, marginTop: 6 }}>{e.dateAr}</div>
            <div style={{ fontFamily: text, fontSize: 22, fontWeight: 500, lineHeight: 1.4, color: c.text, marginTop: 2, textShadow: light ? "0 0 12px rgba(243,243,239,1)" : "0 2px 10px rgba(0,0,0,0.9)" }}>{e.titleAr}</div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

/** category names of the knowledge base + the detected-pattern callout */
export const GraphLabels: React.FC<{ config: FilmConfig; story: Story }> = ({ config, story }) => {
  const frame = useCurrentFrame();
  const T = useTiming() as ExplainerTiming;
  const camKeys = useCameraKeys();
  const { width, height } = useVideoConfig();
  const c = config.brand.colors;
  const light = config.brand.theme === "light";
  const nc = story.clusters.length;
  const labelsOut = 1 - prog(frame, T.graphOut - 10, T.graphOut + 14);
  const call = prog(frame, T.patternCallout, T.patternCallout + 22, easeOut) * (1 - prog(frame, T.cardsIn + 20, T.cardsIn + 44));
  const shadow = light ? "0 0 14px rgba(243,243,239,1)" : "0 2px 12px rgba(0,0,0,0.9)";
  const a0 = clusterCenter(story.pattern.from, nc, T.narrow), b0 = clusterCenter(story.pattern.to, nc, T.narrow);
  const mid: [number, number, number] = [(a0[0] + b0[0]) / 2, (a0[1] + b0[1]) / 2 + 1.0, (a0[2] + b0[2]) / 2];
  const pm = project(mid, frame, width, height, camKeys);
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {labelsOut > 0 &&
        story.clusters.map((name, i) => {
          const a = prog(frame, T.graphStart + 20 + i * 10, T.graphStart + 44 + i * 10, easeOut) * labelsOut;
          if (a <= 0) return null;
          const p = clusterCenter(i, nc, T.narrow);
          const pr = project([p[0], p[1] + 0.42, p[2]], frame, width, height, camKeys);
          return (
            <div key={name} style={{ position: "absolute", left: pr.x, top: pr.y, transform: "translate(-50%, -100%)", opacity: a, textAlign: "center", whiteSpace: "nowrap" }}>
              <div style={{ fontFamily: arabic, fontSize: 24, fontWeight: 500, color: c.text, textShadow: shadow }}>{name}</div>
            </div>
          );
        })}
      {call > 0 && (
        <div style={{ position: "absolute", left: pm.x, top: pm.y - 20, transform: `translate(-50%, -100%) translateY(${(1 - call) * 10}px)`, opacity: call, direction: "rtl" }}>
          <div
            style={{
              fontFamily: text,
              fontSize: 21,
              fontWeight: 500,
              color: light ? c.text : "#F3F3EF",
              background: light ? "rgba(255,255,255,0.85)" : "rgba(11,12,15,0.7)",
              border: `1px solid ${c.insight}`,
              padding: "10px 18px 10px 22px",
              whiteSpace: "nowrap",
              backdropFilter: "blur(10px)",
              clipPath: "polygon(0 0,100% 0,100% 100%,12px 100%,0 calc(100% - 15px))",
            }}
          >
            <span style={{ color: light ? "#8A5A00" : c.insight }}>● </span>
            {story.pattern.textAr}
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
};
