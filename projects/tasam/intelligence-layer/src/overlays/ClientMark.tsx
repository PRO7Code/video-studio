import React from "react";
import { AbsoluteFill, Img, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { FilmConfig } from "../config";
import { prog, easeOut } from "../anim";
import { arabic, latin } from "../fonts";

/** the client's own mark (logo tile + full Arabic name + Latin name) */
export const ClientLockup: React.FC<{ config: FilmConfig; scale?: number; a?: number }> = ({ config, scale = 1, a = 1 }) => {
  const cl = config.client;
  if (!cl) return null;
  const c = config.brand.colors;
  const s = scale;
  return (
    <div style={{ display: "inline-flex", alignItems: "center", gap: 20 * s, direction: "rtl", opacity: a, transform: `translateY(${(1 - a) * 12}px)`, filter: `blur(${(1 - a) * 6}px)` }}>
      <Img src={staticFile(cl.logo)} style={{ width: 76 * s, height: 76 * s, borderRadius: 18 * s, boxShadow: `0 10px 30px rgba(0,0,0,0.45), 0 0 0 1px rgba(255,255,255,0.12)` }} />
      <div style={{ textAlign: "right" }}>
        <div style={{ fontFamily: arabic, fontWeight: 700, fontSize: 44 * s, lineHeight: 1.05, color: c.text }}>{cl.nameAr}</div>
        <div style={{ fontFamily: latin, fontWeight: 600, fontSize: 15 * s, letterSpacing: "0.32em", color: c.text, opacity: 0.6, marginTop: 6 * s, direction: "ltr", textAlign: "right" }}>{cl.nameEn}</div>
      </div>
    </div>
  );
};

/** opening credit: "prepared for <client>" for the first seconds */
export const ClientOpen: React.FC<{ config: FilmConfig; from?: number; to?: number }> = ({ config, from = 6, to = 110 }) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const portrait = height > width;
  if (!config.client) return null;
  const a = prog(frame, from, from + 20, easeOut) * (1 - prog(frame, to - 18, to));
  if (a <= 0) return null;
  const c = config.brand.colors;
  return (
    <AbsoluteFill style={{ pointerEvents: "none", justifyContent: "flex-end", alignItems: "center", paddingBottom: portrait ? 260 : 150 }}>
      <div style={{ textAlign: "center", padding: portrait ? "22px 34px" : "18px 30px", background: "rgba(10,12,16,0.62)", backdropFilter: "blur(10px)", border: "1px solid rgba(255,255,255,0.10)", borderRadius: 22, opacity: a }}>
        <div style={{ fontFamily: arabic, fontSize: portrait ? 24 : 20, color: c.text, opacity: 0.65, direction: "rtl", marginBottom: 12 }}>عرض خاص مُعدّ لـ</div>
        <ClientLockup config={config} scale={portrait ? 1.05 : 0.9} a={1} />
      </div>
    </AbsoluteFill>
  );
};
