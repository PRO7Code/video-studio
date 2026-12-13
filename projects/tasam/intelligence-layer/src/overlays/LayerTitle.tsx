import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { FilmConfig } from "../config";
import { useTiming } from "../timing";
import { project, useCameraKeys } from "../camera";
import { LAYER_SIZE, LAYER_Y } from "../layout";
import { prog, easeOut } from "../anim";
import { latin, mono } from "../fonts";

/** the layer's name, set on its front edge; letters resolve from wide tracking + blur */
export const LayerTitle: React.FC<{ config: FilmConfig }> = ({ config }) => {
  const frame = useCurrentFrame();
  const T = useTiming();
  const camKeys = useCameraKeys();
  const { width, height } = useVideoConfig();
  const inP = prog(frame, T.layerTitle, T.layerTitle + 30, easeOut);
  const outP = T.cardsStack ? prog(frame, T.cardsIn - 10, T.cardsIn + 8) : prog(frame, T.endStart - 4, T.endStart + 14);
  const o = T.titleWindows
    ? Math.max(...T.titleWindows.map(([a, b]) => prog(frame, a, a + 30, easeOut) * (1 - prog(frame, b - 16, b))))
    : inP * (1 - outP);
  if (o <= 0) return null;
  const pr = project([0, LAYER_Y + 0.02, LAYER_SIZE.d / 2 + 0.05], frame, width, height, camKeys);
  const c = config.brand.colors;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{ position: "absolute", left: pr.x, top: pr.y + 26, transform: "translateX(-50%)", textAlign: "center", opacity: o, whiteSpace: "nowrap" }}>
        <div
          style={{
            fontFamily: latin,
            fontWeight: 500,
            fontSize: width < height ? 26 : 34,
            letterSpacing: `${0.42 + (1 - inP) * 0.5}em`,
            color: c.text,
            filter: `blur(${(1 - inP) * 6}px)`,
            textShadow: config.brand.theme === "light" ? "0 0 18px rgba(243,243,239,1), 0 0 6px rgba(243,243,239,1)" : `0 0 24px ${c.primary}55, 0 2px 14px rgba(0,0,0,0.9)`,
            textTransform: "uppercase",
          }}
        >
          {config.brand.layerName}
        </div>
        <div style={{ height: 1, margin: "14px auto 0", width: `${inP * 420}px`, background: `linear-gradient(90deg, transparent, ${c.primary}, transparent)` }} />
      </div>
      <div style={{ position: "absolute", left: pr.x, top: pr.y + 96, transform: "translateX(-50%)", fontFamily: mono, fontSize: 13, letterSpacing: 4, color: config.brand.theme === "light" ? "#8A5A00" : c.primary, opacity: T.titleWindows ? 0 : o * 0.7 * prog(frame, T.scan, T.scan + 20) }}>
        RAW SIGNALS → STRUCTURED INTELLIGENCE
      </div>
    </AbsoluteFill>
  );
};
