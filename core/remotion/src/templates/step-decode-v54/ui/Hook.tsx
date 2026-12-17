import React from "react";
import { AbsoluteFill } from "remotion";
import { useBrand, withAlpha, brandGradient } from "../../../lib/brand";
import { arabic } from "../../../lib/theme";
import { BrandIcon } from "../../../lib/BrandAssets";
import type { IconKind } from "../../../lib/brandResolve";
import { KineticText, ease, springT } from "../../../lib/Kinetic";
import { HOOK_TIMING } from "../../stepDecodeTiming";
import { CFG } from "../config";
import type { HookKind, V54Props } from "../model";

/** hook kind pill: tells the learner in one glance WHAT kind of skill this question trains (trap · rule · evidence …) */
export const HookKicker: React.FC<{ kind: HookKind; t: number; at: number; size?: number }> = ({ kind, t, at, size = 40 }) => {
  const b = useBrand();
  const k = CFG.hook.kinds[kind];
  const s = springT(t, at, { damping: 12, stiffness: 240 });
  const accent = kind === "trap" ? b.colors.secondary : b.colors.primary;
  return (
    <span data-zone="hook-kicker" style={{ display: "inline-flex", alignItems: "center", gap: 12, direction: "rtl", fontFamily: arabic, fontWeight: 800, fontSize: size, color: accent,
      background: withAlpha(accent, 0.1), border: `2.5px solid ${withAlpha(accent, 0.5)}`, borderRadius: 999, padding: `${Math.round(size * 0.2)}px ${Math.round(size * 0.6)}px`,
      opacity: Math.min(1, s * 1.5), transform: `scale(${0.7 + 0.3 * s})` }}>
      <BrandIcon kind={k.icon as IconKind} size={Math.round(size * 1.2)} />
      {k.labelAr}
    </span>
  );
};

/**
 * First two seconds: kind pill + skill + the episode's own hook line (≤ 7 words, from the episode JSON), all moving
 * from frame 0 and settled < 1 s; the line then docks into the question card header (which carries it on).
 */
export const Hook: React.FC<{ p: V54Props; kind: HookKind; t: number; exitAt: number }> = ({ p, kind, t, exitAt }) => {
  const b = useBrand();
  const h = HOOK_TIMING.fast;
  const exit = ease(t, exitAt, exitAt + 8);
  const flash = 1 - ease(t, 0, 7);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", paddingBottom: 260, paddingLeft: CFG.safe.left, paddingRight: CFG.safe.left, opacity: 1 - exit, transform: `translateY(${-exit * 420}px) scale(${1 - exit * 0.55})`, transformOrigin: "50% 30%" }}>
      <AbsoluteFill style={{ background: brandGradient(b, 135), opacity: flash * 0.22 }} />
      <div style={{ direction: "rtl", display: "flex", gap: 14, alignItems: "center", marginBottom: 34 }}>
        <HookKicker kind={kind} t={t} at={h.chips - 2} size={CFG.hook.kickerSize} />
        <span data-zone="hook-skill" style={{ fontFamily: arabic, fontWeight: 700, fontSize: 34, color: b.colors.muted, opacity: ease(t, h.chips + 2, h.chips + 10) }}>{p.skillAr}</span>
      </div>
      <div data-zone="hook" style={{ maxWidth: 1080 - 2 * CFG.safe.left }}>
        <KineticText text={p.hookAr} t={t} at={h.at} size={CFG.hook.size} stagger={h.stagger} fromScale={1.4} lineHeight={1.26} align="center" />
      </div>
    </AbsoluteFill>
  );
};
