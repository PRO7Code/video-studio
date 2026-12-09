import React from "react";
import { AbsoluteFill, Img, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { FilmConfig } from "../config";
import { T } from "../timing";
import { project } from "../camera";
import { LAYER_SIZE, LAYER_Y } from "../layout";
import { prog, easeOut } from "../anim";
import { latin, mono } from "../fonts";

/** the layer's name, set on its front edge; letters resolve from wide tracking + blur */
export const LayerTitle: React.FC<{ config: FilmConfig }> = ({ config }) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const inP = prog(frame, T.layerTitle, T.layerTitle + 30, easeOut);
  const outP = prog(frame, T.endStart - 4, T.endStart + 14);
  const o = inP * (1 - outP);
  if (o <= 0) return null;
  const pr = project([0, LAYER_Y + 0.02, LAYER_SIZE.d / 2 + 0.05], frame, width, height);
  const c = config.brand.colors;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{ position: "absolute", left: pr.x, top: pr.y + 26, transform: "translateX(-50%)", textAlign: "center", opacity: o, whiteSpace: "nowrap" }}>
        {config.brand.logo && (
          <Img src={staticFile(config.brand.logo)} style={{ height: 54, marginBottom: 14, opacity: inP, filter: `blur(${(1 - inP) * 6}px) drop-shadow(0 0 18px ${c.primary}55)` }} />
        )}
        <div
          style={{
            fontFamily: latin,
            fontWeight: 500,
            fontSize: 34,
            letterSpacing: `${0.42 + (1 - inP) * 0.5}em`,
            color: c.text,
            filter: `blur(${(1 - inP) * 6}px)`,
            textShadow: `0 0 24px ${c.primary}66`,
            textTransform: "uppercase",
          }}
        >
          {config.brand.layerName}
        </div>
        <div style={{ height: 1, margin: "14px auto 0", width: `${inP * 420}px`, background: `linear-gradient(90deg, transparent, ${c.primary}, transparent)` }} />
      </div>
      <div style={{ position: "absolute", left: pr.x, top: pr.y + 96, transform: "translateX(-50%)", fontFamily: mono, fontSize: 13, letterSpacing: 4, color: c.primary, opacity: o * 0.7 * prog(frame, T.scan, T.scan + 20) }}>
        RAW SIGNALS → STRUCTURED INTELLIGENCE
      </div>
    </AbsoluteFill>
  );
};
