import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { FilmConfig } from "../config";
import { ExplainerTiming } from "../story";
import { useTiming } from "../timing";
import { project, useCameraKeys } from "../camera";
import { LAYER_SIZE, LAYER_Y } from "../layout";
import { prog, easeOut } from "../anim";
import { text } from "../fonts";

/**
 * "Solution" beat: a vertical bracket on the layer's left edge — TAWSAM above, your current systems below,
 * left in place. Says visually that the layer sits on top of what the business already runs.
 */
export const SystemsNote: React.FC<{ config: FilmConfig }> = ({ config }) => {
  const frame = useCurrentFrame();
  const T = useTiming() as ExplainerTiming;
  const camKeys = useCameraKeys();
  const { width, height } = useVideoConfig();
  if (T.systemsIn === undefined) return null;
  const a = prog(frame, T.systemsIn, T.systemsIn + 22, easeOut) * (1 - prog(frame, T.systemsOut - 16, T.systemsOut));
  if (a <= 0) return null;
  const c = config.brand.colors;
  const light = config.brand.theme === "light";
  const portrait = height > width;
  const x = -LAYER_SIZE.w / 2 + 0.15, z = LAYER_SIZE.d / 2;
  const top = project([x, LAYER_Y, z], frame, width, height, camKeys);
  const bot = project([x, 0.05, z], frame, width, height, camKeys);
  const line = prog(frame, T.systemsIn + 6, T.systemsIn + 30, easeOut);
  const fs = portrait ? 26 : 22;
  const tag: React.CSSProperties = {
    position: "absolute",
    transform: "translate(14px, -50%)",
    fontFamily: text,
    fontSize: fs,
    fontWeight: 500,
    whiteSpace: "nowrap",
    direction: "rtl",
    padding: "4px 16px 4px 20px",
    clipPath: "polygon(0 0,100% 0,100% 100%,10px 100%,0 calc(100% - 12px))",
  };
  return (
    <AbsoluteFill style={{ pointerEvents: "none", opacity: a }}>
      <svg width={width} height={height} style={{ position: "absolute", inset: 0 }}>
        <line x1={top.x} y1={top.y} x2={top.x + (bot.x - top.x) * line} y2={top.y + (bot.y - top.y) * line} stroke={c.insight} strokeWidth={2} strokeDasharray="6 6" />
        <circle cx={top.x} cy={top.y} r={5} fill={c.insight} />
        <circle cx={bot.x} cy={bot.y} r={5} fill="none" stroke={c.insight} strokeWidth={2} opacity={line} />
      </svg>
      <div style={{ ...tag, left: top.x, top: top.y, color: "#0B0C0F", background: c.insight }}>طبقة توسام</div>
      <div style={{ ...tag, left: bot.x, top: bot.y, opacity: line, color: c.text, background: light ? "rgba(255,255,255,0.85)" : "rgba(11,12,15,0.7)", border: `1px solid ${c.insight}66` }}>
        أنظمتك الحالية · تبقى كما هي
      </div>
    </AbsoluteFill>
  );
};
