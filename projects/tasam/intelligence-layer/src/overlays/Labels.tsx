import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { FilmConfig } from "../config";
import { useTiming } from "../timing";
import { project, useCameraKeys } from "../camera";
import { sourcePosition } from "../layout";
import { prog, easeOut } from "../anim";
import { arabic, mono } from "../fonts";

/** source names, locked to their 3D objects via the shared camera projection */
export const SourceLabels: React.FC<{ config: FilmConfig }> = ({ config }) => {
  const frame = useCurrentFrame();
  const T = useTiming();
  const camKeys = useCameraKeys();
  const { width, height } = useVideoConfig();
  const n = config.sources.length;
  const out = 1 - prog(frame, T.labelsOut, T.labelsOut + 22);
  if (out <= 0) return null;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {config.sources.map((s, i) => {
        const p = sourcePosition(i, n, T.narrow);
        const a = T.sourcesIn + i * T.sourceStagger + 10;
        const o = prog(frame, a, a + 20, easeOut) * out;
        const pr = project([p[0], p[1] - 0.95, p[2]], frame, width, height, camKeys);
        if (!pr.visible || o <= 0) return null;
        const k = T.narrow ? 0.82 : Math.max(0.7, Math.min(1.25, pr.scale / 75));
        return (
          <div
            key={s.id}
            style={{
              position: "absolute",
              left: pr.x,
              top: pr.y,
              transform: `translate(-50%, ${(1 - o) * 10}px) scale(${k})`,
              opacity: o,
              textAlign: "center",
              color: config.brand.colors.text,
              whiteSpace: "nowrap",
            }}
          >
            <div style={{ fontFamily: arabic, fontWeight: 400, fontSize: 26, direction: "rtl", textShadow: config.brand.theme === "light" ? "0 0 14px rgba(243,243,239,0.95)" : "0 0 18px rgba(0,0,0,0.9)" }}>{s.labelAr}</div>
            <div style={{ fontFamily: mono, fontSize: 12, letterSpacing: 3, opacity: config.brand.theme === "light" ? 0.6 : 0.55, marginTop: 2, textTransform: "uppercase" }}>{s.labelEn}</div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};
