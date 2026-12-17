import React from "react";
import { AbsoluteFill, Img } from "remotion";
import { useBrand, withAlpha, brandGradient } from "../../../lib/brand";
import { latin } from "../../../lib/theme";
import { useBrandMedia } from "../../../lib/BrandAssets";
import { KineticText, springT } from "../../../lib/Kinetic";
import { CFG } from "../config";
import type { V54Props } from "../model";
import { depth } from "./primitives";
import type { Ev } from "./QuestionCard";

const LINK_LABEL: Record<string, string> = { web: "Web", tiktok: "TikTok", instagram: "Instagram", snapchat: "Snapchat", x: "X", youtube: "YouTube" };
/** LEF.one end card: logo · series line · follow pill · confirmed links (brand.json) — unchanged identity from v5.3 */
export const Outro: React.FC<{ p: V54Props; t: number; ev: Ev; withCharacter: boolean; from: number }> = ({ p, t, ev, withCharacter, from }) => {
  const b = useBrand();
  const { logo } = useBrandMedia();
  const sub = springT(t, ev.outroLines[1], { damping: 15, stiffness: 180 });
  const links = Object.entries(p.links ?? b.links ?? {});
  const lg = springT(t, from + 2, { damping: 14, stiffness: 160 });
  const lockup = withCharacter || !!logo;
  return (
    <AbsoluteFill style={{ justifyContent: lockup ? "flex-start" : "center", alignItems: "center", padding: `${lockup ? 300 : 0}px ${CFG.safe.left}px 0 ${CFG.safe.left}px` }}>
      {logo ? <Img data-zone="logo" src={logo} style={{ width: 430, marginBottom: 34, opacity: Math.min(1, lg * 1.5), transform: `translateY(${(1 - lg) * -30}px) scale(${0.9 + 0.1 * lg})` }} /> : null}
      <div data-zone="cta" style={{ maxWidth: 1080 - 2 * CFG.safe.left }}>
        <KineticText text={p.ctaAr} t={t} at={ev.outroLines[0]} size={lockup ? 70 : 78} align="center" stagger={2.5} fromScale={1.35} lineHeight={1.32} />
      </div>
      {p.ctaSubAr ? (
        <div data-zone="follow" style={{ marginTop: lockup ? 28 : 38, opacity: Math.min(1, sub * 1.4), transform: `translateY(${(1 - sub) * 24}px) scale(${0.92 + 0.08 * sub})`, padding: "22px 34px", borderRadius: 40, background: b.colors.primary, maxWidth: 860, boxShadow: `0 20px 44px -14px ${withAlpha(b.colors.primary, 0.6)}` }}>
          <KineticText text={p.ctaSubAr} t={t} at={ev.outroLines[1] + 2} size={44} weight={600} align="center" color={b.colors.surface} stagger={1.5} latinGradient={false} fromScale={1.1} />
        </div>
      ) : null}
      {links.length ? (
        <div style={{ marginTop: lockup ? 24 : 32, display: "flex", gap: 18, justifyContent: "center", flexWrap: "wrap", direction: "ltr" }}>
          {links.map(([k, v], i) => {
            const l = springT(t, ev.links + i * 5, { damping: 13, stiffness: 220 });
            return (
              <div key={k} data-zone={`link-${k}`} style={{ display: "flex", alignItems: "baseline", gap: 12, padding: "14px 26px", borderRadius: 999, background: b.colors.surface, border: `2px solid ${withAlpha(b.colors.primary, 0.35)}`, fontFamily: latin, opacity: Math.min(1, l * 1.5), transform: `translateY(${(1 - l) * 18}px) scale(${0.85 + 0.15 * l})`, boxShadow: depth(b, 0.5) }}>
                <span style={{ fontSize: 26, fontWeight: 600, color: b.colors.secondary, letterSpacing: 1 }}>{LINK_LABEL[k] ?? k}</span>
                <span style={{ fontSize: 40, fontWeight: 700, color: b.colors.primary }}>{v}</span>
              </div>
            );
          })}
        </div>
      ) : null}
      {p.handle ? <div data-zone="handle" style={{ marginTop: 24, fontFamily: latin, fontWeight: 700, fontSize: 42, backgroundImage: brandGradient(b), WebkitBackgroundClip: "text", color: "transparent" }}>{p.handle}</div> : null}
    </AbsoluteFill>
  );
};
