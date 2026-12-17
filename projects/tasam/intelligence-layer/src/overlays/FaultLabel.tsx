import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { FilmConfig } from "../config";
import { ExplainerTiming } from "../story";
import { useTiming } from "../timing";
import { faultsFor, FAULT_RED } from "../three/FaultLink";
import { prog, easeOut } from "../anim";
import { text } from "../fonts";

/** incident tags on each failing link, then one "all stable" tag once they are fixed */
export const FaultLabel: React.FC<{ config: FilmConfig }> = ({ config }) => {
  const frame = useCurrentFrame();
  const T = useTiming() as ExplainerTiming;
  const { width, height } = useVideoConfig();
  const portrait = height > width;
  const light = config.brand.theme === "light";
  const c = config.brand.colors;
  const n = config.sources.length;
  const tag = (key: string, x: number, y: number, label: string, sub: string, color: string, o: number, role?: string) => (
    <div
      key={key}
      style={{
        position: "absolute",
        left: x,
        top: y,
        transform: `translate(-50%, 0) translateY(${(1 - o) * 10}px)`,
        opacity: o,
        direction: "rtl",
        textAlign: "center",
        whiteSpace: "nowrap",
        padding: portrait ? "8px 18px" : "6px 16px",
        background: light ? "rgba(255,255,255,0.94)" : "rgba(11,12,15,0.92)",
        border: `1px solid ${color}`,
        borderRadius: 6,
      }}
    >
      {role && <div style={{ fontFamily: text, fontSize: portrait ? 21 : 17, fontWeight: 600, color: light ? "#8A5A00" : c.insight, marginBottom: 2 }}>{role}</div>}
      <div style={{ fontFamily: text, fontSize: portrait ? 25 : 21, fontWeight: 700, color: color === FAULT_RED && !light ? "#FF7A6B" : color }}>{label}</div>
      <div style={{ fontFamily: text, fontSize: portrait ? 19 : 16, color: light ? "#14161A" : "#F3F3EF", opacity: 0.9, marginTop: 1 }}>{sub}</div>
    </div>
  );
  const out = 1 - prog(frame, T.layerForm - 6, T.layerForm + 10); // tags clear before the solution beat; the red lines linger until faultOut
  const r = prog(frame, T.resolveIn + 30, T.resolveIn + 50, easeOut) * (1 - prog(frame, T.endStart - 4, T.endStart + 14));
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {faultsFor(n, config.faults).map((f, i) => {
        const a = prog(frame, T.faultIn + f.delay + 18, T.faultIn + f.delay + 36, easeOut) * out;
        if (a <= 0) return null;
        // fixed slots so three tags never collide: a row (wide, first on the right) or a column (portrait)
        const x = portrait ? width / 2 : width * (0.78 - i * 0.28);
        const y = portrait ? height * (0.655 + i * 0.088) : height * 0.74;
        return tag(`f${i}`, x, y, `⚠ ${f.labelAr}`, f.subAr, FAULT_RED, a * (0.85 + 0.15 * Math.sin(frame / 5 + i * 2)), f.roleAr);
      })}
      {r > 0 && tag("ok", width / 2, height * (portrait ? 0.8 : 0.83), "✓ سبقتَ المشكلة", "حُلّت قبل أن تقع", light ? "#8A5A00" : c.insight, r)}
    </AbsoluteFill>
  );
};
