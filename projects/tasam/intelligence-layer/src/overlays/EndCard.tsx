import React from "react";
import { AbsoluteFill, Img, staticFile, useCurrentFrame } from "remotion";
import { FilmConfig } from "../config";
import { useTiming } from "../timing";
import { prog, easeOut } from "../anim";
import { arabic, latin } from "../fonts";
import { ClientLockup } from "./ClientMark";

/** closing title: wordmark (or client logo) + Arabic tagline, with a slow light sweep across the wordmark */
export const EndCard: React.FC<{ config: FilmConfig }> = ({ config }) => {
  const frame = useCurrentFrame();
  const T = useTiming();
  const c = config.brand.colors;
  const a = prog(frame, T.endTitle, T.endTitle + 28, easeOut);
  const b = prog(frame, T.endTagline, T.endTagline + 26, easeOut);
  if (a <= 0) return null;
  const sweep = prog(frame, T.endTitle + 6, T.endTitle + 50) * 160 - 30;
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", pointerEvents: "none" }}>
      <div style={{ position: "absolute", inset: 0, background: `radial-gradient(ellipse 45% 35% at 50% 40%, ${c.background}${config.brand.theme === "light" ? "ee" : "cc"} 0%, transparent 70%)`, opacity: a }} />
      <div style={{ position: "relative", textAlign: "center", marginTop: -170 }}>
        {config.brand.logo ? (
          config.brand.logoPlate ? (
            <div
              style={{
                display: "inline-block",
                padding: "34px 56px 30px",
                opacity: a,
                transform: `scale(${0.96 + 0.04 * a})`,
                filter: `blur(${(1 - a) * 10}px)`,
                // the brand's 51° cut on the lower-left corner
                clipPath: "polygon(0 0,100% 0,100% 100%,46px 100%,0 calc(100% - 58px))",
                background: config.brand.logoPlate === "paper" ? "#F3F3EF" : "linear-gradient(160deg, rgba(243,243,239,0.94), rgba(243,243,239,0.78))",
                boxShadow: config.brand.logoPlate === "glass" ? "inset 0 1px 0 rgba(255,255,255,0.9)" : "none",
                backdropFilter: config.brand.logoPlate === "glass" ? "blur(16px)" : undefined,
              }}
            >
              <Img src={staticFile(config.brand.logo)} style={{ height: 190, display: "block" }} />
            </div>
          ) : (
            <Img src={staticFile(config.brand.logo)} style={{ height: 230, opacity: a, transform: `scale(${0.96 + 0.04 * a})`, filter: `blur(${(1 - a) * 10}px)` }} />
          )
        ) : (
          <div
            style={{
              fontFamily: latin,
              fontWeight: 600,
              fontSize: 168,
              letterSpacing: `${-0.02 + (1 - a) * 0.12}em`,
              lineHeight: 1,
              color: "transparent",
              backgroundImage: `linear-gradient(100deg, ${c.text} 0%, ${c.text} ${sweep - 12}%, #ffffff ${sweep}%, ${c.text} ${sweep + 12}%, ${c.text} 100%)`,
              WebkitBackgroundClip: "text",
              backgroundClip: "text",
              opacity: a,
              filter: `blur(${(1 - a) * 12}px) drop-shadow(0 0 30px ${config.brand.theme === "light" ? "rgba(255,255,255,0.9)" : c.primary + "33"})`,
              transform: `translateY(${(1 - a) * 18}px)`,
            }}
          >
            {config.brand.name}
          </div>
        )}
        <div style={{ height: 1, width: 360 * b, margin: "30px auto 26px", background: `linear-gradient(90deg, transparent, ${c.insight}, transparent)` }} />
        <div
          style={{
            fontFamily: arabic,
            fontWeight: 300,
            fontSize: 56,
            direction: "rtl",
            color: c.text,
            opacity: b,
            transform: `translateY(${(1 - b) * 14}px)`,
            filter: `blur(${(1 - b) * 6}px)`,
          }}
        >
          {config.brand.taglineAr}
        </div>
        {config.client ? (
          <div style={{ marginTop: 56 }}>
            <div style={{ fontFamily: arabic, fontSize: 22, color: c.text, opacity: 0.55 * prog(frame, T.endTagline + 18, T.endTagline + 40), direction: "rtl", marginBottom: 14 }}>مُعدّ خصيصًا لـ</div>
            <ClientLockup config={config} scale={0.9} a={prog(frame, T.endTagline + 18, T.endTagline + 40, easeOut)} />
          </div>
        ) : null}
      </div>
    </AbsoluteFill>
  );
};
