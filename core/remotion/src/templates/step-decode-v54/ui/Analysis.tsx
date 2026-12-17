import React from "react";
import { useBrand, withAlpha } from "../../../lib/brand";
import { arabic, latin, mono } from "../../../lib/theme";
import { BrandIcon } from "../../../lib/BrandAssets";
import { KineticText, springT, ease, motionBlur } from "../../../lib/Kinetic";
import type { Phase } from "../../stepDecodeTiming";
import { FORMULA_GAP } from "../../stepDecodeEvents";
import { formulaChips } from "../../StepDecode";
import { CFG } from "../config";
import type { V54Props } from "../model";
import { depth } from "./primitives";
import type { Ev } from "./QuestionCard";
import { SIDE } from "./Options";

const STEP_ICON = { 1: "tip", 2: "explain", 3: "info" } as const;
const StepLabel: React.FC<{ n: 1 | 2 | 3; label: string; k: number }> = ({ n, label, k }) => {
  const b = useBrand();
  const z = CFG.analysis.sizes.label * k;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 12, fontFamily: arabic, fontWeight: 800, fontSize: z, color: b.colors.secondary, marginBottom: 8 }}>
      <BrandIcon kind={STEP_ICON[n]} size={Math.round(z * 1.45)} />
      {label}
      <span style={{ fontFamily: latin, fontSize: Math.round(z * 0.6), fontWeight: 700, color: withAlpha(b.colors.secondary, 0.7) }}>{n}/3</span>
    </div>
  );
};

/**
 * Three-step explanation: clue → rule (+ formula chips) → meaning. Each step opens at its reading-time start
 * (model.v54Events), so the learner gets enough time per step. k = type scale chosen from measurements (fills free space).
 */
export const Analysis: React.FC<{ p: V54Props; t: number; ev: Ev; rule: Phase; top: number; k?: number; fit?: number; measure?: string }> = ({ p, t, ev, rule, top, k = 1, fit = 1, measure }) => {
  const b = useBrand();
  const S = CFG.analysis.sizes;
  const s = springT(t, rule.from - 2, { damping: 17, stiffness: 150 });
  const blur = motionBlur(t, rule.from - 2, 120, { damping: 17, stiffness: 150 });
  const step = (n: 0 | 1 | 2) => springT(t, ev.ruleSteps[n], { damping: 16, stiffness: 190 });
  const chips = formulaChips(p.rule.pattern);
  const arrow = chips.indexOf("→");
  const row = (n: 0 | 1 | 2, content: React.ReactNode) => {
    const kk = step(n);
    const open = ease(t, ev.ruleSteps[n] - 2, ev.ruleSteps[n] + 10);
    if (open <= 0) return null;
    return (
      <div data-clip={open >= 1 ? `analysis step ${n + 1}` : undefined} style={{ maxHeight: open >= 1 ? undefined : open * 520, overflow: "hidden", marginTop: n > 0 ? 18 * open : 0 }}>
        <div style={{ opacity: Math.min(1, kk * 1.4), transform: `translateY(${(1 - kk) * 26}px)` }}>{content}</div>
      </div>
    );
  };
  return (
    <div data-m={measure} data-zone={measure ? undefined : "analysis"} style={{ position: "absolute", top, left: SIDE.left, right: SIDE.right, opacity: Math.min(1, s * 1.4), transform: `translateY(${(1 - s) * 120}px)${fit < 1 ? ` scale(${fit})` : ""}`, transformOrigin: "50% 0%", filter: blur > 0.2 ? `blur(${blur}px)` : undefined,
      background: b.colors.surface, borderRadius: 40, padding: "26px 34px 30px", border: `3px solid ${b.colors.primary}`, boxShadow: depth(b, 1.2), direction: "rtl" }}>
      {p.rule.clueAr ? row(0, <><StepLabel n={1} label="الدليل" k={k} /><KineticText text={p.rule.clueAr} t={t} at={ev.ruleSteps[0] + 4} size={S.clue * k} weight={600} stagger={1.6} fromScale={1.12} lineHeight={1.36} /></>) : null}
      {row(1, <>
        <StepLabel n={2} label="القاعدة" k={k} />
        <KineticText text={p.rule.titleAr} t={t} at={ev.ruleSteps[1] + 2} size={S.title * k} weight={800} stagger={2} fromScale={1.2} />
        <div style={{ direction: "ltr", display: "flex", flexWrap: "wrap", gap: 10, marginTop: 12 }}>
          {chips.map((c, i) => {
            const at = ev.formulaFrom + i * FORMULA_GAP;
            const cp = springT(t, at, { damping: 12, stiffness: 260 });
            const op = c === "+" || c === "→";
            const after = arrow >= 0 && i > arrow;
            const col = op ? b.colors.muted : after ? b.colors.primary : b.colors.secondary;
            return <span key={i} style={{ fontFamily: mono, fontWeight: 700, fontSize: (op ? S.chip + 4 : S.chip) * k, color: op ? col : b.colors.surface, background: op ? "transparent" : col, borderRadius: 14, padding: op ? "6px 0px" : "8px 13px", opacity: Math.min(1, cp * 1.5), transform: `scale(${0.6 + 0.4 * cp})`, boxShadow: op ? "none" : `0 8px 18px -6px ${withAlpha(col, 0.55)}` }}>{c}</span>;
          })}
        </div>
      </>)}
      {row(2, <><StepLabel n={3} label="المعنى" k={k} /><KineticText text={p.rule.explainAr} t={t} at={ev.ruleSteps[2] + 4} size={S.explain * k} weight={500} stagger={1.6} fromScale={1.1} lineHeight={1.4} /></>)}
    </div>
  );
};
