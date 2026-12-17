import React from "react";
import { useBrand, withAlpha } from "../../../lib/brand";
import { arabic, latin } from "../../../lib/theme";
import { BrandIcon } from "../../../lib/BrandAssets";
import { KineticText, ease, springT, motionBlur } from "../../../lib/Kinetic";
import type { Phase } from "../../stepDecodeTiming";
import type { StepEvents } from "../../stepDecodeEvents";
import { CFG } from "../config";
import type { V54Props } from "../model";
import { depth } from "./primitives";

export type Ev = StepEvents & { translationIn: number };
export type Spoken = { q?: number[]; qEnd?: number; a?: number[]; aEnd?: number; p?: number[]; pEnd?: number }; // absolute base frames per word (stem · answer · passage)
type Q = V54Props["question"] & { _stemSize?: number };

const norm = (w: string) => w.replace(/[^A-Za-z']/g, "").toLowerCase();
export const CARD_TEXT_W = CFG.canvas.width - 2 * CFG.safe.cardSide - 72;
/** greedy word-wrap of the stem (Space Grotesk ≈ 0.60 em per glyph; word gap 0.243 em, blank 2.325 em) */
export const wrapLines = (stem: string, size: number, width = CARD_TEXT_W) => {
  let lines = 1, x = 0;
  for (const w of stem.split(" ")) {
    const ww = (/_{2,}/.test(w) ? 2.325 + 0.6 * w.replace(/_+/g, "").length : 0.6 * w.length) * size;
    const need = x === 0 ? ww : x + 0.243 * size + ww;
    if (need > width && x > 0) { lines++; x = ww; } else x = need;
  }
  return lines;
};
const fitStem = (stem: string, sizes: number[], maxLines: number) => sizes.find((z) => wrapLines(stem, z) <= maxLines) ?? sizes[sizes.length - 1];
export const extended = (q: Q) => !!(q.passage || q.prompt);
export const stemSizeOf = (q: Q) => {
  const s = CFG.card.stemSizes;
  return q._stemSize ?? (q.passage ? fitStem(q.stem, s.passage, 2) : q.prompt ? fitStem(q.stem, s.prompt, 2) : fitStem(q.stem, s.plain, 3));
};
export const compactOf = (q: Q) => (extended(q) ? CFG.card.compact.extended : CFG.card.compact.plain);

const activeIdx = (times: number[] | undefined, end: number | undefined, t: number) => {
  if (!times || end === undefined || t < times[0] - 1 || t > end + 2) return -1;
  let k = -1;
  for (let i = 0; i < times.length; i++) if (t >= times[i] - 1) k = i;
  return k;
};

/** the English sentence: word-by-word build, karaoke on the read-aloud, the blank flips to the answer at the reveal */
export const Stem: React.FC<{ p: V54Props; t: number; ev: Ev; think: Phase; spoken: Spoken }> = ({ p, t, ev, think, spoken }) => {
  const b = useBrand();
  const marker = p.question.blank ?? "___";
  const flip = ease(t, ev.reveal + 6, ev.reveal + 18);
  const hl = new Set((p.question.highlight ?? []).map((w) => w.toLowerCase()));
  const clue = new Set((p.rule.clueTokens ?? []).map((w) => w.toLowerCase()));
  const clueOn = ease(t, ev.ruleSteps[0] + 4, ev.ruleSteps[0] + 16);
  const words = p.question.stem.split(" ");
  const reveal = (i: number) => ev.questionIn - 2 + i * 0.5;
  const done = reveal(words.length - 1) + 4;
  const act = Math.max(activeIdx(spoken.q, spoken.qEnd, t), activeIdx(spoken.a, spoken.aEnd, t));
  const pulse = t > think.from && t < ev.reveal ? 0.5 + 0.5 * Math.sin((t - think.from) / 4) : 0;
  const answer = p.options[p.correct]?.text ?? "";
  const size = stemSizeOf(p.question);
  const target = norm(p.question.target ?? "");
  return (
    <div data-zone="stem" style={{ direction: "ltr", fontFamily: latin, fontWeight: 500, fontSize: size, lineHeight: 1.22, color: b.colors.text, display: "flex", flexWrap: "wrap", columnGap: Math.round(size * 0.243), rowGap: 4 }}>
      {words.map((w, i) => {
        const ap = springT(t, reveal(i), { damping: 18, stiffness: 260 });
        const on = act === i ? 1 : 0;
        const wordStyle: React.CSSProperties = { position: "relative", display: "inline-block", opacity: Math.min(1, ap * 1.5), transform: `translateY(${(1 - ap) * 18 - on * 5}px) scale(${1 + on * 0.06})`, filter: ap < 0.95 ? `blur(${(1 - ap) * 8}px)` : undefined };
        if (w.includes(marker)) {
          const rest = w.replace(marker, "");
          return (
            <span key={i} style={wordStyle}>
              <span style={{ display: "inline-block", minWidth: flip < 0.5 ? Math.round(size * 2.325) : undefined, textAlign: "center", position: "relative", perspective: 400 }}>
                <span style={{ display: "inline-block", ...(flip >= 0.5 ? { position: "absolute", left: 0, right: 0, top: 0 } : {}), opacity: 1 - flip, color: b.colors.secondary, transform: `rotateX(${flip * 90}deg)`, letterSpacing: 2 }}>_____</span>
                <span style={{ ...(flip < 0.5 ? { position: "absolute", left: 0, right: 0, top: 0 } : { display: "inline-block" }), opacity: flip, color: b.colors.primary, fontWeight: 700, transform: `rotateX(${(1 - flip) * -90}deg)` }}>{answer}</span>
                <span style={{ position: "absolute", left: 8, right: 8, bottom: 2, height: 6, borderRadius: 3, background: b.colors.secondary, opacity: Math.max(on, 0.25 + 0.6 * pulse) * (1 - flip) }} />
              </span>
              {rest}
            </span>
          );
        }
        const k = norm(w);
        const ul = hl.has(k) ? ease(t, done + 2 + i, done + 14 + i) : 0;
        const c = clue.has(k) ? clueOn : 0;
        return (
          <span key={i} style={{ ...wordStyle, padding: "0 6px", margin: "0 -6px", borderRadius: 12, color: on || (target && k === target) ? b.colors.primary : undefined, fontWeight: target && k === target ? 700 : undefined, background: withAlpha(b.colors.primary, Math.max(0.13 * c, 0.1 * on)), boxShadow: c > 0 ? `inset 0 0 0 3px ${withAlpha(b.colors.primary, 0.55 * c)}` : "none" }}>
            {w}
            <span style={{ position: "absolute", left: 6, bottom: 6, height: 7, width: `calc((100% - 12px) * ${ul * (1 - c)})`, borderRadius: 4, background: withAlpha(b.colors.secondary, 0.65) }} />
          </span>
        );
      })}
    </div>
  );
};

const PASSAGE = { size: 42, lh: 1.4 };
/** reading passage: fades in with the card, read aloud word by word (karaoke), evidence marked from the reveal, collapses before the analysis. openH = measured height */
export const Passage: React.FC<{ p: V54Props; t: number; ev: Ev; ruleFrom: number; openH?: number; spoken?: Spoken }> = ({ p, t, ev, ruleFrom, openH, spoken }) => {
  const b = useBrand();
  const q = p.question;
  if (!q.passage) return null;
  const a = ease(t, ev.questionIn + 4, ev.questionIn + 16);
  const gone = ease(t, ruleFrom - 12, ruleFrom + 4);
  const mark = ease(t, ev.reveal + 8, ev.reveal + 20);
  const i = q.evidence ? q.passage.indexOf(q.evidence) : -1;
  const act = activeIdx(spoken?.p, spoken?.pEnd, t);
  // words with their character offsets, so the evidence and the spoken word can both be marked
  const words: { w: string; at: number }[] = [];
  q.passage.replace(/\S+/g, (w, at: number) => { words.push({ w, at }); return w; });
  const inEv = (at: number) => i >= 0 && at >= i && at < i + (q.evidence?.length ?? 0);
  return (
    <div data-m="passage" data-clip={gone < 0.01 ? "passage" : undefined} style={{ maxHeight: openH === undefined ? undefined : openH * (1 - gone), overflow: "hidden", opacity: a * (1 - gone) }}>
      <div style={{ direction: "ltr", fontFamily: latin, fontWeight: 500, fontSize: PASSAGE.size, lineHeight: PASSAGE.lh, color: withAlpha(b.colors.text, 0.86),
        borderLeft: `6px solid ${withAlpha(b.colors.primary, 0.5)}`, paddingLeft: 22, marginBottom: 22, transform: `translateY(${(1 - a) * 16}px)` }}>
        {words.map(({ w, at }, k) => {
          const ev2 = inEv(at) ? mark : 0;
          const on = k === act ? 1 : 0;
          const next = words[k + 1];
          const evGap = ev2 > 0 && next && inEv(next.at); // keep the evidence highlight continuous across spaces
          return (
            <React.Fragment key={k}>
              <span style={{ borderRadius: 6, color: on ? b.colors.primary : ev2 > 0.5 ? b.colors.text : undefined,
                background: on ? withAlpha(b.colors.primary, 0.12) : withAlpha(b.colors.secondary, 0.3 * ev2), boxShadow: ev2 > 0 ? `inset 0 -5px 0 ${withAlpha(b.colors.secondary, 0.8 * ev2)}` : undefined }}>{w}</span>
              {k < words.length - 1 ? <span style={{ background: evGap ? withAlpha(b.colors.secondary, 0.3 * ev2) : undefined, boxShadow: evGap ? `inset 0 -5px 0 ${withAlpha(b.colors.secondary, 0.8 * ev2)}` : undefined }}> </span> : null}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
};

export const Prompt: React.FC<{ p: V54Props; t: number; at: number; ruleFrom: number }> = ({ p, t, at, ruleFrom }) => {
  const b = useBrand();
  if (!p.question.prompt) return null;
  const s = springT(t, at, { damping: 16, stiffness: 200 }) * (1 - ease(t, ruleFrom - 12, ruleFrom + 4));
  return <div style={{ direction: "ltr", marginTop: 20 * Math.min(1, s), maxHeight: 140 * Math.min(1, s), overflow: "hidden", fontFamily: latin, fontWeight: 600, fontSize: 46, lineHeight: 1.3, color: b.colors.primary, opacity: Math.min(1, s * 1.4), transform: `translateY(${(1 - s) * 16}px)` }}>{p.question.prompt}</div>;
};

/**
 * Card header: the hook line while the learner answers; after the reveal, as the card shrinks for the explanation, the
 * Arabic translation of the sentence takes its place (cross-fade through 0, so the height change is never seen).
 */
export const CardHeader: React.FC<{ p: V54Props; t: number; ev: Ev; hideIcon?: boolean; still?: boolean }> = ({ p, t, ev, hideIcon, still }) => {
  const b = useBrand();
  const ic = still ? 1 : springT(t, ev.questionIn + 6, { damping: 9, stiffness: 240 });
  const tr = p.question.translationAr;
  const swap = tr ? ease(t, ev.translationIn, ev.translationIn + 12) : 0;
  const showTr = swap >= 0.5;
  return (
    <div style={{ direction: "rtl", display: "flex", alignItems: "center", gap: 16, marginBottom: 16 }}>
      <div style={{ flex: 1, minWidth: 0 }}>
        {!showTr ? (
          <div style={{ opacity: 1 - 2 * swap, transform: `translateY(${-swap * 20}px)` }}>
            <KineticText text={p.hookAr} t={1e6} at={0} size={CFG.card.headerSize} weight={700} lineHeight={1.22} />
          </div>
        ) : null}
        {tr && showTr ? (
          <div data-zone={swap > 0.9 ? "translation" : undefined} style={{ opacity: 2 * swap - 1, transform: `translateY(${(1 - swap) * 20}px)`, display: "flex", alignItems: "flex-start", gap: 12 }}>
            <span style={{ flex: "0 0 auto", fontFamily: arabic, fontWeight: 700, fontSize: Math.round(CFG.card.translationSize * 0.56), color: b.colors.surface, background: b.colors.secondary, borderRadius: 10, padding: "3px 12px", marginTop: Math.round(CFG.card.translationSize * 0.22) }}>{CFG.card.translationLabelAr}</span>
            <div style={{ flex: 1, minWidth: 0 }}><KineticText text={tr} t={1e6} at={0} size={CFG.card.translationSize} weight={600} lineHeight={1.3} /></div>
          </div>
        ) : null}
      </div>
      <BrandIcon kind="question" size={56} style={{ opacity: hideIcon ? 0 : 1, transform: `scale(${ic}) rotate(${(1 - ic) * -25}deg)` }} />
    </div>
  );
};

export const CardBody: React.FC<{ p: V54Props; t: number; ev: Ev; think: Phase; spoken: Spoken; ruleFrom: number; hideIcon?: boolean; still?: boolean; passageH?: number }> = ({ p, t, ev, think, spoken, ruleFrom, hideIcon, still, passageH }) => (
  <>
    <CardHeader p={p} t={t} ev={ev} hideIcon={hideIcon} still={still} />
    <Passage p={p} t={t} ev={ev} ruleFrom={ruleFrom} openH={still ? undefined : passageH} spoken={spoken} />
    <Stem p={p} t={t} ev={ev} think={think} spoken={spoken} />
    <Prompt p={p} t={t} ruleFrom={ruleFrom} at={ev.questionIn + 8} />
  </>
);
export const CARD_BOX: React.CSSProperties = { borderRadius: 40, padding: "28px 36px 34px" };

export const QuestionCard: React.FC<{ p: V54Props; t: number; ev: Ev; think: Phase; spoken: Spoken; ruleFrom: number; hideIcon?: boolean; optsAt: number; optsScale: number; passageH?: number }> = ({ p, t, ev, think, spoken, ruleFrom, hideIcon, optsAt, optsScale, passageH }) => {
  const b = useBrand();
  const compact = ease(t, ruleFrom - 8, ruleFrom + 8);
  const base = 1 - (1 - optsScale) * ease(t, optsAt - 8, optsAt + 4);
  const cs = base - (base - compactOf(p.question)) * compact;
  const s = springT(t, ev.questionIn - 4, { damping: 18, stiffness: 240 });
  const blur = motionBlur(t, ev.questionIn - 4, 90, { damping: 18, stiffness: 240 });
  const glow = t >= ev.reveal ? ease(t, ev.reveal, ev.reveal + 10) * (1 - ease(t, ev.reveal + 18, ev.reveal + 40)) : 0;
  return (
    <div style={{ position: "absolute", top: CFG.safe.top, left: CFG.safe.cardSide, right: CFG.safe.cardSide, perspective: 1200, transform: `translateY(${-compact * 24}px) scale(${cs})`, transformOrigin: "50% 0%" }}>
      <div data-zone="card" style={{ opacity: Math.min(1, s * 1.4), transform: `translateY(${(1 - s) * 90}px) rotateX(${(1 - s) * 12}deg)`, transformOrigin: "50% 100%", filter: blur > 0.2 ? `blur(${blur}px)` : undefined,
        background: b.colors.surface, ...CARD_BOX, boxShadow: `${depth(b, 1.1)}, 0 0 ${60 * glow}px ${withAlpha(b.colors.primary, 0.35 * glow)}`, border: `1.5px solid ${withAlpha(b.colors.primary, 0.14)}` }}>
        <CardBody p={p} t={t} ev={ev} think={think} spoken={spoken} ruleFrom={ruleFrom} hideIcon={hideIcon} passageH={passageH} />
      </div>
    </div>
  );
};
