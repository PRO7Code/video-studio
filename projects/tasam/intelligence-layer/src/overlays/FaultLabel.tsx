import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { FilmConfig } from "../config";
import { ExplainerTiming } from "../story";
import { useTiming } from "../timing";
import { project, useCameraKeys } from "../camera";
import { faultCurve, FAULT_RED } from "../three/FaultLink";
import { prog, easeOut } from "../anim";
import { text } from "../fonts";

/** the incident tag on the failing sync link, and its "resolved" counterpart at the end */
export const FaultLabel: React.FC<{ config: FilmConfig }> = ({ config }) => {
  const frame = useCurrentFrame();
  const T = useTiming() as ExplainerTiming;
  const camKeys = useCameraKeys();
  const { width, height } = useVideoConfig();
  const portrait0 = height > width;
  const n = config.sources.length;
  const mid = faultCurve(n, T.narrow).getPoint(portrait0 ? 0.5 : 0.36);
  const pr = project([mid.x, mid.y, mid.z], frame, width, height, camKeys);
  const portrait = height > width;
  const light = config.brand.theme === "light";
  const c = config.brand.colors;
  const a = prog(frame, T.faultIn + 24, T.faultIn + 44, easeOut) * (1 - prog(frame, T.faultOut - 20, T.faultOut));
  const r = prog(frame, T.resolveIn + 20, T.resolveIn + 40, easeOut) * (1 - prog(frame, T.endStart - 4, T.endStart + 14));
  const tag = (label: string, sub: string, color: string, o: number, fixedPos?: boolean) => (
    <div
      style={{
        position: "absolute",
        left: fixedPos ? width / 2 : pr.x,
        top: fixedPos ? height * (portrait ? 0.8 : 0.83) : pr.y + 18,
        transform: `translate(-50%, 0) translateY(${(1 - o) * 10}px)`,
        opacity: o,
        direction: "rtl",
        textAlign: "center",
        whiteSpace: "nowrap",
        padding: portrait ? "10px 22px" : "8px 18px",
        background: light ? "rgba(255,255,255,0.94)" : "rgba(11,12,15,0.92)",
        border: `1px solid ${color}`,
        borderRadius: 6,
        backdropFilter: "blur(8px)",
      }}
    >
      <div style={{ fontFamily: text, fontSize: portrait ? 28 : 23, fontWeight: 700, color: color === FAULT_RED && !light ? "#FF7A6B" : color }}>{label}</div>
      <div style={{ fontFamily: text, fontSize: portrait ? 21 : 17, color: light ? "#14161A" : "#F3F3EF", opacity: 0.9, marginTop: 2 }}>{sub}</div>
    </div>
  );
  if (a <= 0 && r <= 0) return null;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {a > 0 && tag("⚠ خلل في المزامنة", "المتجر ↔ المخزون · الطلبات متوقفة", FAULT_RED, a * (0.85 + 0.15 * Math.sin(frame / 5)))}
      {r > 0 && tag("✓ المزامنة مستقرة", "الطلبات تعمل بلا توقف", light ? "#8A5A00" : c.insight, r, true)}
    </AbsoluteFill>
  );
};
