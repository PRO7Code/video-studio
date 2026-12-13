import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { FilmConfig } from "../config";
import { Story } from "../story";
import { prog, easeOut } from "../anim";
import { arabic, mono, text } from "../fonts";

/** chapter titles (top-right, RTL): number + title + one explanatory line, with the brand's 51° cut */
export const Captions: React.FC<{ config: FilmConfig; story: Story }> = ({ config, story }) => {
  const frame = useCurrentFrame();
  const c = config.brand.colors;
  const light = config.brand.theme === "light";
  const { width, height } = useVideoConfig();
  const portrait = height > width;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {story.chapters.map((ch) => {
        const a = prog(frame, ch.from, ch.from + 22, easeOut) * (1 - prog(frame, ch.to - 16, ch.to));
        if (a <= 0) return null;
        const b = prog(frame, ch.from + 10, ch.from + 34, easeOut) * (1 - prog(frame, ch.to - 16, ch.to));
        return (
          <div key={ch.num} style={{ position: "absolute", right: portrait ? 72 : 110, top: portrait ? 150 : 86, width: portrait ? 936 : 620, direction: "rtl", color: c.text }}>
            <div style={{ display: "flex", alignItems: "center", gap: 14, opacity: a }}>
              {ch.kickerAr ? (
                <div style={{ fontFamily: text, fontSize: portrait ? 30 : 22, fontWeight: 500, color: light ? "#8A5A00" : c.insight }}>{ch.kickerAr}</div>
              ) : (
                <div style={{ fontFamily: mono, fontSize: 15, letterSpacing: 3, color: light ? "#8A5A00" : c.insight }}>{ch.num}</div>
              )}
              <div style={{ height: 3, width: 46 * a, background: c.insight, clipPath: "polygon(0 0,100% 0,100% 100%,3px 100%,0 0)" }} />
            </div>
            <div
              style={{
                fontFamily: arabic,
                fontWeight: 500,
                fontSize: portrait ? 68 : 50,
                lineHeight: 1.25,
                marginTop: 10,
                opacity: a,
                transform: `translateX(${(1 - a) * -24}px)`,
                filter: `blur(${(1 - a) * 6}px)`,
                textShadow: light ? "0 0 22px rgba(243,243,239,0.95)" : "0 2px 18px rgba(0,0,0,0.8)",
              }}
            >
              {ch.titleAr}
            </div>
            {ch.bodyAr && (
            <div
              style={{
                fontFamily: text,
                fontWeight: 400,
                fontSize: portrait ? 34 : 26,
                lineHeight: 1.6,
                marginTop: 10,
                opacity: b * 0.85,
                transform: `translateY(${(1 - b) * 10}px)`,
                textShadow: light ? "0 0 16px rgba(243,243,239,1)" : "0 2px 14px rgba(0,0,0,0.85)",
              }}
            >
              {ch.bodyAr}
            </div>
            )}
          </div>
        );
      })}
    </AbsoluteFill>
  );
};
