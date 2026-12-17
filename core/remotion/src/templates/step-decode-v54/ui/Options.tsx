import React from "react";
import { random } from "remotion";
import { useBrand, withAlpha } from "../../../lib/brand";
import { arabic, latin } from "../../../lib/theme";
import { BrandIcon } from "../../../lib/BrandAssets";
import { ease, springT, motionBlur } from "../../../lib/Kinetic";
import type { Phase } from "../../stepDecodeTiming";
import { CFG } from "../config";
import type { Rows, V54Props } from "../model";
import { depth, type Sizes } from "./primitives";
import type { Ev } from "./QuestionCard";

const LETTERS = ["A", "B", "C", "D", "E"];
export const SIDE = CFG.safe.rowSide;
const ROW_W = CFG.canvas.width - SIDE.left - SIDE.right;
const xIcon = (font: number) => (font >= 72 ? 74 : 58);
const padX = (font: number) => (font >= 72 ? 30 : 26);

/** option text size: the tier size, or smaller if the longest option would run under the ✗ icon (measured at 100 px) */
export const optionFont = (p: V54Props, L: Rows, m: Sizes | null) => {
  const avail = ROW_W - 2 * padX(L.font) - L.badge - Math.round(L.badge * 0.341) - (xIcon(L.font) + 14);
  const widest = Math.max(...p.options.map((_, i) => m?.[`opt-${i}`]?.w ?? p.options[i].text.length * 58));
  return Math.min(L.font, Math.floor((avail * 100) / widest));
};
/** elimination reason size: the (larger v5.4) tier size, scaled per reason so it always stays on one line inside the row */
export const reasonFont = (i: number, L: Rows, m: Sizes | null) => {
  const w100 = m?.[`why-${i}`]?.w;
  if (!w100) return L.why;
  const width = (s: number) => s * 0.9 + 12 + 30 + 4 + (w100 * s) / 100;
  const avail = ROW_W - 10;
  return width(L.why) <= avail ? L.why : Math.floor(L.why * Math.max(CFG.rows.minReasonScale, avail / width(L.why)));
};

/** hidden measuring copies (100 px) of every option text and reason — read by optionFont / reasonFont */
export const OptionMeasures: React.FC<{ p: V54Props }> = ({ p }) => (
  <>
    {p.options.map((o, i) => (
      <React.Fragment key={i}>
        <span data-m={`opt-${i}`} style={{ position: "absolute", fontFamily: latin, fontWeight: 600, fontSize: 100, whiteSpace: "nowrap" }}>{o.text}</span>
        {o.whyAr ? <span data-m={`why-${i}`} style={{ position: "absolute", fontFamily: arabic, fontWeight: 700, fontSize: 100, whiteSpace: "nowrap", direction: "rtl" }}>{o.whyAr}</span> : null}
      </React.Fragment>
    ))}
  </>
);

export const OptionRow: React.FC<{ p: V54Props; t: number; ev: Ev; i: number; k: number; think: Phase; L: Rows; top: number; font: number; whyFont: number }> = ({ p, t, ev, i, k, think, L, top, font, whyFont }) => {
  const b = useBrand();
  const isCorrect = i === p.correct;
  const inS = springT(t, ev.optionIn[i], { damping: 15, stiffness: 200 });
  const blur = motionBlur(t, ev.optionIn[i], 140, { damping: 15, stiffness: 200 });
  const badge = springT(t, ev.optionIn[i] + 4, { damping: 11, stiffness: 260 });
  const at = isCorrect ? Number.MAX_SAFE_INTEGER : ev.strike[k];
  const strike = isCorrect ? 0 : ease(t, at, at + 8);
  const shake = isCorrect ? 0 : Math.sin((t - at) * 2.2) * 9 * (1 - ease(t, at, at + 10)) * (t >= at ? 1 : 0);
  const why = isCorrect ? 0 : springT(t, at + 6, { damping: 14, stiffness: 220 });
  const win = isCorrect ? springT(t, ev.reveal, { damping: 11, stiffness: 160 }) : 0;
  const dimOthers = !isCorrect && t >= ev.reveal ? ease(t, ev.reveal, ev.reveal + 8) : 0;
  const sec = Math.floor((t - think.from) / 30);
  const inThink = t >= think.from && t < think.from + think.frames;
  const sheen = inThink ? ease((t - think.from) % 30, 0, 22, -0.3, 1.3, (x) => x) : -1;
  const ok = isCorrect && win > 0.5;
  const check = isCorrect ? ease(t, ev.reveal + 4, ev.reveal + 14) : 0;
  const nextAt = ev.strike[k + 1] ?? ev.reveal;
  const settle = ease(t, nextAt, nextAt + 8); // the newest reason stays loudest; earlier ones settle back
  return (
    <div style={{ position: "absolute", top, left: SIDE.left, right: SIDE.right,
      opacity: Math.min(1, inS * 1.5) * (1 - dimOthers * 0.45),
      transform: `translateX(${(1 - inS) * 140 + shake - strike * 10}px) scale(${(1 - strike * 0.03) * (1 + win * 0.05)})`, filter: blur > 0.2 ? `blur(${blur}px)` : undefined }}>
      <div data-zone={`row-${LETTERS[i]}`} style={{ position: "relative", overflow: "hidden", display: "flex", alignItems: "center", gap: Math.round(L.badge * 0.341), direction: "ltr", borderRadius: 32, padding: `${L.font >= 72 ? 16 : 14}px ${padX(L.font)}px`, minHeight: L.row, boxSizing: "border-box", opacity: 1 - strike * 0.52,
        background: isCorrect && win > 0.01 ? `linear-gradient(90deg, ${withAlpha(b.colors.primary, 0.14 * win)}, ${withAlpha(b.colors.primary, 0.05 * win)})` : b.colors.surface,
        border: `${isCorrect && win > 0.01 ? 4 : 1.5}px solid ${isCorrect && win > 0.01 ? b.colors.primary : withAlpha(b.colors.text, 0.09)}`,
        boxShadow: win > 0 ? `${depth(b, 1.2)}, 0 0 ${50 * win}px ${withAlpha(b.colors.secondary, 0.32)}` : depth(b, 0.6) }}>
        {inThink && sec === i % Math.max(1, Math.round(think.frames / 30)) ? (
          <div style={{ position: "absolute", top: 0, bottom: 0, width: 160, left: `${sheen * 100}%`, background: `linear-gradient(90deg, transparent, ${withAlpha(b.colors.primary, 0.12)}, transparent)`, transform: "skewX(-18deg)" }} />
        ) : null}
        <div style={{ width: L.badge, height: L.badge, flex: `0 0 ${L.badge}px`, borderRadius: 999, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: latin, fontWeight: 700, fontSize: L.badge / 2,
          color: b.colors.primary, background: ok ? "transparent" : withAlpha(b.colors.primary, 0.1), transform: `scale(${badge})` }}>
          {ok ? <BrandIcon kind="correct" size={L.badge + 4} style={{ transform: `scale(${0.4 + 0.6 * springT(t, ev.reveal + 2, { damping: 8, stiffness: 260 })}) rotate(${(1 - check) * -30}deg)` }} /> : LETTERS[i]}
        </div>
        <div data-zone={`option-${LETTERS[i]}`} style={{ fontFamily: latin, fontWeight: 600, fontSize: font, color: b.colors.text, position: "relative", whiteSpace: "nowrap" }}>
          {p.options[i].text}
          {strike > 0 ? <span style={{ position: "absolute", left: -8, top: "54%", height: 7, width: `calc((100% + 16px) * ${strike})`, background: b.colors.secondary, borderRadius: 4 }} /> : null}
        </div>
        {!isCorrect && t >= at ? (() => {
          const pop = springT(t, at + 2, { damping: 9, stiffness: 260 });
          const sz = xIcon(L.font);
          return <div data-zone={`x-${LETTERS[i]}`} style={{ position: "absolute", right: 26, top: "50%", width: sz, height: sz, marginTop: -sz / 2, opacity: Math.min(1, pop * 1.5), transform: `scale(${0.3 + 0.7 * pop}) rotate(${(1 - pop) * 40}deg)` }}><BrandIcon kind="wrong" size={sz} /></div>;
        })() : null}
      </div>
      {p.options[i].whyAr ? (
        <div style={{ direction: "rtl", display: "flex", justifyContent: "flex-start", marginTop: 8, paddingRight: 10, opacity: Math.min(1, why * 1.4) * (1 - 0.25 * settle),
          transform: `translateY(${(1 - why) * 14}px) scale(${(0.9 + 0.1 * why) * (1 + 0.04 * (1 - settle) * Math.min(1, why))})`, transformOrigin: "right center" }}>
          <span data-zone={`why-${LETTERS[i]}`} style={{ display: "inline-flex", alignItems: "center", gap: 12, fontFamily: arabic, fontWeight: 700, fontSize: whyFont, lineHeight: 1.35, color: b.colors.text, whiteSpace: "nowrap",
            background: withAlpha(b.colors.secondary, 0.14), border: `2px solid ${withAlpha(b.colors.secondary, 0.45)}`, borderRadius: 16, padding: "4px 16px 4px 14px" }}>
            <BrandIcon kind="wrong" size={Math.round(whyFont * 0.9)} />
            <span style={{ direction: "rtl", unicodeBidi: "isolate" }}>{p.options[i].whyAr}</span>
          </span>
        </div>
      ) : null}
    </div>
  );
};

export const RevealBurst: React.FC<{ t: number; at: number; y: number }> = ({ t, at, y }) => {
  const b = useBrand();
  if (t < at || t > at + 30) return null;
  const r = ease(t, at, at + 22, 0, 1, (x) => 1 - Math.pow(1 - x, 3));
  const fade = 1 - ease(t, at + 6, at + 26);
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0, pointerEvents: "none" }}>
      <ellipse cx={540} cy={y} rx={120 + r * 420} ry={50 + r * 170} fill="none" stroke={b.colors.primary} strokeWidth={6 * fade} opacity={fade * 0.7} />
      {Array.from({ length: 12 }, (_, i) => {
        const ang = (i / 12) * Math.PI * 2 + random(`a${i}`) * 0.4;
        const dist = 160 + random(`d${i}`) * 260;
        const x = 540 + Math.cos(ang) * dist * r * 1.4, yy = y + Math.sin(ang) * dist * r * 0.6;
        const s = (8 + random(`s${i}`) * 8) * fade;
        return <rect key={i} x={x - s / 2} y={yy - s / 2} width={s} height={s} rx={2} transform={`rotate(45 ${x} ${yy})`} fill={i % 2 ? b.colors.secondary : b.colors.primary} opacity={fade} />;
      })}
    </svg>
  );
};

export const Countdown: React.FC<{ t: number; think: Phase; rowsBottom: number; header?: boolean; cardScale?: number }> = ({ t, think, rowsBottom, header, cardScale = 1 }) => {
  const b = useBrand();
  const local = t - think.from;
  if (local < -2 || local >= think.frames + 2) return null;
  const secs = Math.max(1, Math.round(think.frames / 30));
  const appear = springT(t, think.from, { damping: 14, stiffness: 200 });
  const gone = 1 - ease(t, think.from + think.frames - 6, think.from + think.frames);
  const left = Math.max(1, secs - Math.floor(local / 30));
  const inSec = ((local % 30) + 30) % 30;
  const flip = ease(inSec, 0, 8);
  const last = left === 1;
  const R = 82, C = 2 * Math.PI * R, seg = C / secs;
  const cs = CFG.safe.cardSide;
  return (
    <div style={{ position: "absolute", ...(header
        ? { top: CFG.safe.top + 22 * cardScale, left: cs + 32 * cardScale + (1 - cardScale) * (540 - cs), transformOrigin: "0% 0%", transform: `scale(${(0.7 + 0.3 * appear) * 0.6})` }
        : { top: Math.min(rowsBottom + 6, CFG.safe.bottom - 136), left: 0, right: 0, transform: `scale(${0.7 + 0.3 * appear})` }),
      opacity: Math.min(1, appear) * gone, display: "flex", justifyContent: "center" }}>
      <div data-zone="countdown" data-overlap-ok={header ? "card stem" : undefined} style={{ display: "flex", flexDirection: header ? "row" : "row-reverse", alignItems: "center", gap: 22 }}>
        <svg width={132} height={132} viewBox="0 0 200 200" style={{ filter: `drop-shadow(0 12px 26px ${withAlpha(b.colors.secondary, last ? 0.5 : 0.3)})` }}>
          <circle cx={100} cy={100} r={R + 10} fill={b.colors.surface} />
          {Array.from({ length: secs }, (_, s) => {
            const remain = Math.max(0, Math.min(1, s + 1 - local / 30));
            return (
              <g key={s}>
                <circle cx={100} cy={100} r={R} fill="none" stroke={withAlpha(b.colors.secondary, 0.16)} strokeWidth={14} strokeDasharray={`${seg - 8} ${C}`} strokeDashoffset={-s * seg} transform="rotate(-90 100 100)" />
                <circle cx={100} cy={100} r={R} fill="none" stroke={b.colors.secondary} strokeWidth={14} strokeLinecap="round" strokeDasharray={`${Math.max(0.01, (seg - 8) * remain)} ${C}`} strokeDashoffset={-s * seg} transform="rotate(-90 100 100)" />
              </g>
            );
          })}
          <text x={100} y={103} textAnchor="middle" dominantBaseline="central" fontFamily={latin} fontWeight={700} fontSize={88} fill={last ? b.colors.secondary : b.colors.text}
            style={{ transformOrigin: "100px 100px", transform: `scale(${1.35 - 0.35 * flip})`, filter: flip < 0.9 ? `blur(${(1 - flip) * 5}px)` : undefined }}>{left}</text>
        </svg>
        <div style={{ fontFamily: arabic, fontWeight: 800, fontSize: 50, color: b.colors.secondary, transform: `scale(${1 + (last ? 0.06 * Math.sin(inSec / 2.5) : 0)})` }}>فكّر…</div>
      </div>
    </div>
  );
};

const ACCENT_LABEL: Record<string, string> = { "en-US": "US English", "en-GB": "UK English" };
/** "listen" pill with live sound bars while the English line is spoken */
export const ListenBadge: React.FC<{ t: number; from: number; to: number; accent?: string; y: number; lines?: { at: number; label: string }[]; label?: string }> = ({ t, from, to, accent, y, lines, label }) => {
  const b = useBrand();
  const cur = lines ? [...lines].reverse().find((l) => t >= from + l.at - 1) : undefined;
  const a = springT(t, from - 4, { damping: 15, stiffness: 200 }) * (1 - ease(t, to + 4, to + 12));
  if (a <= 0.01 || t > to + 14) return null;
  const speaking = t >= from && t <= to;
  return (
    <div style={{ position: "absolute", top: y, left: 0, right: 0, display: "flex", justifyContent: "center", opacity: Math.min(1, a * 1.3), transform: `translateY(${(1 - a) * 20}px) scale(${0.9 + 0.1 * a})` }}>
      <div data-zone="listen" style={{ display: "flex", alignItems: "center", gap: 18, direction: "rtl", padding: "16px 28px", borderRadius: 999, background: b.colors.surface, border: `2px solid ${withAlpha(b.colors.primary, 0.3)}`, boxShadow: depth(b, 0.7) }}>
        <div style={{ display: "flex", alignItems: "center", gap: 6, height: 44, direction: "ltr" }}>
          {Array.from({ length: 7 }, (_, i) => {
            const h = speaking ? 10 + 30 * Math.abs(Math.sin(t / 3.1 + i * 0.9) * Math.sin(t / 5.3 + i * 1.7)) : 8;
            return <span key={i} style={{ width: 7, height: h, borderRadius: 4, background: i % 2 ? b.colors.secondary : b.colors.primary }} />;
          })}
        </div>
        <span style={{ fontFamily: arabic, fontWeight: 700, fontSize: 38, color: b.colors.text }}>{label ?? (lines ? "استمع للحوار" : "استمع للجملة")}</span>
        {cur ? <span style={{ fontFamily: latin, fontWeight: 700, fontSize: 28, color: b.colors.surface, background: lines!.indexOf(cur) % 2 ? b.colors.secondary : b.colors.primary, borderRadius: 12, padding: "4px 14px", direction: "ltr", minWidth: 96, textAlign: "center" }}>{cur.label}</span> : null}
        {!lines && accent ? <span style={{ fontFamily: latin, fontWeight: 700, fontSize: 24, color: b.colors.primary, background: withAlpha(b.colors.primary, 0.1), borderRadius: 10, padding: "4px 10px", direction: "ltr" }}>{ACCENT_LABEL[accent] ?? accent}</span> : null}
      </div>
    </div>
  );
};
