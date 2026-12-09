import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { FilmConfig } from "../config";
import { ExplainerTiming, Story } from "../story";
import { useTiming } from "../timing";
import { prog, easeOut } from "../anim";
import { arabic, mono, text } from "../fonts";

const arDigits = (n: number) => String(n).replace(/[0-9]/g, (d) => "٠١٢٣٤٥٦٧٨٩"[Number(d)]);

/** competitor intelligence: the file TAWSAM keeps on one competitor, filling up row by row (illustrative numbers) */
export const CompetitorFile: React.FC<{ config: FilmConfig; story: Story }> = ({ config, story }) => {
  const frame = useCurrentFrame();
  const T = useTiming() as ExplainerTiming;
  const { width, height } = useVideoConfig();
  const d = story.dossier;
  if (!d) return null;
  const a = prog(frame, T.fileIn, T.fileIn + 20, easeOut) * (1 - prog(frame, T.fileOut - 18, T.fileOut));
  if (a <= 0) return null;
  const portrait = height > width;
  const c = config.brand.colors;
  const light = config.brand.theme === "light";
  const W = portrait ? 620 : 470;
  const s = portrait ? 1.25 : 1;
  const pos: React.CSSProperties = portrait ? { left: (width - W) / 2, bottom: 165 } : { left: 90, bottom: 130 };
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div
        style={{
          position: "absolute",
          ...pos,
          width: W,
          boxSizing: "border-box",
          padding: `${20 * s}px ${26 * s}px`,
          direction: "rtl",
          color: c.text,
          borderRadius: 10,
          opacity: a,
          transform: `translateY(${(1 - a) * 18}px)`,
          filter: `blur(${(1 - a) * 6}px)`,
          background: light ? "linear-gradient(160deg, rgba(255,255,255,0.86), rgba(255,255,255,0.6))" : "linear-gradient(160deg, rgba(255,255,255,0.07), rgba(8,14,26,0.6))",
          backdropFilter: "blur(14px) saturate(1.2)",
          boxShadow: light ? "0 18px 40px rgba(20,22,26,0.12), inset 0 1px 0 rgba(255,255,255,0.9)" : "inset 0 1px 0 rgba(255,255,255,0.14)",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 * s }}>
            <div style={{ fontFamily: text, fontSize: 13 * s, fontWeight: 500, color: "#0B0C0F", background: c.insight, padding: `${2 * s}px ${12 * s}px ${2 * s}px ${16 * s}px`, clipPath: "polygon(0 0,100% 0,100% 100%,8px 100%,0 calc(100% - 10px))" }}>{d.tagAr}</div>
            <div style={{ fontFamily: arabic, fontSize: 26 * s, fontWeight: 500 }}>{d.titleAr}</div>
          </div>
          <div style={{ fontFamily: mono, fontSize: 11 * s, letterSpacing: 2.5, opacity: 0.5, direction: "ltr" }}>COMPETITOR FILE</div>
        </div>
        <div style={{ marginTop: 14 * s }}>
          {d.rows.map((r, i) => {
            const at = T.fileIn + 18 + i * 14;
            const ra = prog(frame, at, at + 12, easeOut);
            const v = Math.round(r.value * prog(frame, at, at + 34, easeOut));
            return (
              <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", padding: `${7 * s}px 0`, borderTop: `1px solid ${c.text}${light ? "14" : "1c"}`, opacity: ra, transform: `translateX(${(1 - ra) * -14}px)` }}>
                <div style={{ fontFamily: text, fontSize: 18 * s }}>{r.labelAr}</div>
                <div style={{ fontFamily: arabic, fontSize: 22 * s, fontWeight: 500, color: light ? "#8A5A00" : c.insight }}>{arDigits(v)}</div>
              </div>
            );
          })}
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10 * s, marginTop: 12 * s, opacity: prog(frame, T.fileIn + 18 + d.rows.length * 14, T.fileIn + 30 + d.rows.length * 14) }}>
          <div style={{ width: 8 * s, height: 8 * s, borderRadius: "50%", background: c.insight }} />
          <div style={{ fontFamily: text, fontSize: 15 * s, opacity: 0.75 }}>{d.footAr}</div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
