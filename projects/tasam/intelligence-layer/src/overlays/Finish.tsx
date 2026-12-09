import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { FilmConfig } from "../config";
import { prog } from "../anim";
import { mono, text } from "../fonts";

/** vignette + animated film grain (seeded per frame, so it renders identically every time) */
export const Finish: React.FC<{ light: boolean; background: string }> = ({ light, background }) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <AbsoluteFill style={{ background: light ? "radial-gradient(ellipse 80% 75% at 50% 48%, transparent 60%, rgba(20,22,26,0.10) 100%)" : "radial-gradient(ellipse 75% 70% at 50% 48%, transparent 55%, rgba(0,0,0,0.65) 100%)" }} />
      <AbsoluteFill style={{ opacity: light ? 0.05 : 0.07, mixBlendMode: light ? "multiply" : "overlay" }}>
        <svg width="100%" height="100%">
          <filter id="g">
            <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves={2} seed={frame % 24} stitchTiles="stitch" />
          </filter>
          <rect width="100%" height="100%" filter="url(#g)" />
        </svg>
      </AbsoluteFill>
      {/* fade from black */}
      <AbsoluteFill style={{ background: light ? background : "#000", opacity: 1 - prog(frame, 0, 24) }} />
    </AbsoluteFill>
  );
};

/** honest labelling: this is a concept visualization with illustrative numbers */
export const ConceptNote: React.FC<{ config: FilmConfig }> = ({ config }) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  if (!config.showConceptNote) return null;
  const o = prog(frame, 20, 50) * 0.7;
  if (height > width)
    return (
      <AbsoluteFill style={{ pointerEvents: "none" }}>
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 220, opacity: o, background: config.brand.theme === "light" ? `linear-gradient(0deg, ${config.brand.colors.background}, transparent)` : "linear-gradient(0deg, rgba(0,0,0,0.7), transparent)" }} />
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 70, opacity: o, color: config.brand.colors.text, textAlign: "center" }}>
          <div style={{ fontFamily: text, fontSize: 22, opacity: 0.6, direction: "rtl" }}>{config.conceptNoteAr}</div>
          <div style={{ fontFamily: mono, fontSize: 14, letterSpacing: 3, opacity: 0.5, textTransform: "uppercase", marginTop: 10 }}>{config.conceptNoteEn}</div>
        </div>
      </AbsoluteFill>
    );
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 150, opacity: o, background: config.brand.theme === "light" ? `linear-gradient(0deg, ${config.brand.colors.background}, transparent)` : "linear-gradient(0deg, rgba(0,0,0,0.7), transparent)" }} />
      <div style={{ position: "absolute", left: 64, bottom: 46, opacity: o, color: config.brand.colors.text }}>
        <div style={{ fontFamily: mono, fontSize: 12, letterSpacing: 3, opacity: 0.6, textTransform: "uppercase" }}>{config.conceptNoteEn}</div>
      </div>
      <div style={{ position: "absolute", right: 64, bottom: 44, opacity: o, color: config.brand.colors.text, direction: "rtl" }}>
        <div style={{ fontFamily: text, fontSize: 15, opacity: 0.6 }}>{config.conceptNoteAr}</div>
      </div>
    </AbsoluteFill>
  );
};
