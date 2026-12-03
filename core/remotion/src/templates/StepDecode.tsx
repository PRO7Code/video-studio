import React, { useLayoutEffect, useRef, useState } from "react";
import { AbsoluteFill, Html5Audio, Img, Sequence, staticFile, delayRender, continueRender, useVideoConfig, random, CalculateMetadataFunction } from "remotion";
import { BrandProvider, Surface, useBrand, withAlpha, brandGradient } from "../lib/brand";
import { arabic, latin, mono, SAFE } from "../lib/theme";
import { Chip } from "../lib/Type";
import { Clip } from "../lib/Clip";
import type { Cue } from "../lib/SfxTrack";
import { musicDuck } from "../lib/audio";
import { BrandIcon, Medallion, useBrandMedia } from "../lib/BrandAssets";
import { KineticText, useT, springT, ease, motionBlur, BASE_FPS } from "../lib/Kinetic";
import { stepPhases, stepTotal, phaseAt, strikeFrame, ELIMINATE_PER_OPTION, HOOK_TIMING, type Phase, type PhaseName } from "./stepDecodeTiming";
import { stepEvents, stepCues, ruleLoadOf, STEM_WORD_GAP, FORMULA_GAP, type StepEvents } from "./stepDecodeEvents";

/**
 * STEP DECODE – question breakdown (LEF Academy), v3 "premium motion".
 * One episode JSON drives everything. Timeline is a 30-fps timebase (see Kinetic.useT) so `fps: 60` renders the same
 * edit with twice the motion samples. Scenes: kinetic hook → question built word-by-word → staggered options →
 * 3 s countdown → eliminations (shake · strike · reason) → reveal (shockwave · sparks · check draw) → staged analysis
 * (clue → formula chips → meaning) → CTA + links. Sounds are cued from the same events (stepDecodeEvents).
 * Brand layer (brand.json assets): the character opens the episode, sits small in the bottom-left corner during the
 * analysis only, and returns with the logo at the end — never over the question or options. Content icons mark the
 * question, wrong options, the correct answer and the analysis steps (tip · explain · info).
 */
export type StepOption = { text: string; whyAr?: string };
export type VoSegment = {
  src: string; phase: PhaseName; option?: number; offset?: number; frames: number;
  words?: number[]; // stem word starts (30-f frames from the segment start) → karaoke
  lines?: { at: number; label: string }[]; // listening dialogue: line starts + speaker label → "listen" badge with the live speaker
};
export type StepDecodeProps = {
  brand?: string;
  skill: string;
  skillAr: string;
  hookAr: string; // ≤ 8 words; markup: *emphasis* ^marker^, "_" glues terms
  question: {
    stem: string; blank?: string; highlight?: string[];
    passage?: string; // reading: short passage shown above the question (collapses for the analysis)
    evidence?: string; // exact substring of the passage marked from the reveal on
    prompt?: string; // vocabulary: line under the sentence, e.g. "“reluctant” is closest in meaning to:"
    target?: string; // vocabulary: the word being asked about (bold, brand colour)
  };
  options: StepOption[];
  correct: number;
  rule: { titleAr: string; pattern?: string; explainAr: string; clueAr?: string; clueTokens?: string[] };
  thinkSeconds?: number;
  ctaAr: string;
  ctaSubAr?: string | null;
  handle?: string | null;
  links?: Record<string, string> | null;
  sampleLabelAr?: string | null;
  teacher?: { src: string; from?: number; volume?: number } | null;
  voiceover?: { src?: string; ducks?: { from: number; to: number }[]; segments?: VoSegment[]; volume?: number } | null;
  music?: { src: string; volume?: number } | null;
  timing?: Partial<Record<PhaseName, number>>;
  perOption?: number;
  sfx?: boolean; // built-in STEP DECODE sound kit (default true)
  sfxVolume?: number; // master level of the SFX track (default 1) — independent from music.volume
  fps?: 30 | 60; // render rate; the timeline stays the same
  episodeId?: string | null; // e.g. "GR-001" — fixed badge next to the wordmark
  hookTiming?: "fast" | "v5"; // "fast" (default): every hook word is on screen from frame 0 and settled inside the first second; "v5": the original slower build
  character?: boolean; // brand character (brand.json assets.character): opening · small corner during the analysis · outro with logo. Default true; never over the question/options
};

const LETTERS = ["A", "B", "C", "D", "E"];
const phasesOf = (p: StepDecodeProps) =>
  stepPhases({ wrongCount: p.options.length - 1, thinkSeconds: p.thinkSeconds, overrides: p.timing, perOption: p.perOption });
/** formula "If + past simple → would + base verb" → chips */
export const formulaChips = (pattern?: string) =>
  (pattern ?? "").split(/\s*(\+|→|->)\s*/).filter((x) => x && x.trim()).map((x) => (x === "->" ? "→" : x.trim()));

export const segmentStart = (ph: Phase[], s: VoSegment, perOption?: number) =>
  s.phase === "eliminate" && s.option !== undefined
    ? strikeFrame(ph, s.option, perOption ?? ELIMINATE_PER_OPTION) + (s.offset ?? 0)
    : phaseAt(ph, s.phase).from + (s.offset ?? 6);

export const calcStepMetadata: CalculateMetadataFunction<StepDecodeProps> = ({ props }) => {
  const fps = props.fps ?? 30;
  return { fps, durationInFrames: Math.round((stepTotal(phasesOf(props)) * fps) / BASE_FPS) };
};

const norm = (w: string) => w.replace(/[^A-Za-z']/g, "").toLowerCase();
const CARD_TOP = 290;
const OPT_TOP = 660;
const OPT_STEP = 182; // option row (~124 px) + 40-px reason chip
/** rough line count of the stem at 74 px in the card (avg Latin glyph ≈ 0.52 em) — used to place the analysis card */
const stemLines = (stem: string) => Math.max(1, Math.ceil((stem.length * 0.52 * 74) / 880));
const CARD_H = (stem: string) => 140 + stemLines(stem) * 96;
const COMPACT = 0.86; // question card scale during the analysis
/* ── optional question formats (reading passage / vocabulary prompt). Without them the v5 layout is used unchanged. */
type Q = StepDecodeProps["question"];
const extended = (q: Q) => !!(q.passage || q.prompt);
const compactOf = (q: Q) => (extended(q) ? 0.72 : COMPACT); // passage/prompt cards shrink a bit more so the analysis keeps its size
const PASSAGE = { size: 38, lh: 1.42 };
const linesOf = (text: string, size: number, width: number) => Math.max(1, Math.ceil((text.length * 0.52 * size) / width));
const stemSizeOf = (q: Q & { _stemSize?: number }) => q._stemSize ?? (q.passage ? 56 : q.prompt ? 66 : 74);
const cardH = (p: StepDecodeProps, withPassage = true) => {
  const q = p.question;
  if (!extended(q)) return CARD_H(q.stem);
  const s = stemSizeOf(q);
  return 140 + linesOf(q.stem, s, 880) * s * 1.3
    + (q.prompt ? 20 + linesOf(q.prompt, 42, 880) * 42 * 1.3 : 0)
    + (withPassage && q.passage ? 28 + linesOf(q.passage, PASSAGE.size, 800) * PASSAGE.size * PASSAGE.lh : 0);
};
type Rows = { top: number; step: number; font: number; badge: number; row: number; why: number };
const V5_ROWS: Rows = { top: OPT_TOP, step: OPT_STEP, font: 70, badge: 88, row: 124, why: 42 };
/** measured heights (px) of the rendered card / analysis, taken once fonts are ready (see useMeasure) */
export type Measured = { card: number; cardNoPassage: number; analysis: number } | null;
const rowsOf = (p: StepDecodeProps, m: Measured = null): Rows => {
  const n = p.options.length;
  const cardBottom = CARD_TOP + (m ? m.card : cardH(p));
  // v5 rows stay exactly where they were unless the card would actually cover them (e.g. a 3-line stem)
  if (!extended(p.question) && cardBottom + 12 <= OPT_TOP) return V5_ROWS;
  const top = Math.max(OPT_TOP, Math.round(cardBottom + 30));
  const fits = (r: Rows) => top + (n - 1) * r.step + r.row + 8 + r.why * 1.45 + 12 <= SAFE.bottom - 6; // last reason chip clears the practice label
  for (const r of [{ ...V5_ROWS, top }, { top, step: 158, font: 50, badge: 70, row: 100, why: 36 }, { top, step: 142, font: 44, badge: 62, row: 88, why: 32 }]) if (fits(r)) return r;
  return { top, step: 142, font: 44, badge: 62, row: 88, why: 32 };
};
/** measure an element's layout height once webfonts are ready (offsetHeight ignores preview scaling) */
const useMeasure = (key: string) => {
  const ref = useRef<HTMLDivElement>(null);
  const [h, setH] = useState<number | null>(null);
  const [handle] = useState(() => delayRender(`measure ${key}`));
  useLayoutEffect(() => {
    let live = true;
    const go = () => { if (!live) return; setH(ref.current ? ref.current.offsetHeight : null); continueRender(handle); };
    (typeof document !== "undefined" && document.fonts ? document.fonts.ready : Promise.resolve()).then(go);
    return () => { if (live) { live = false; continueRender(handle); } };
  }, [handle]);
  return [ref, h] as const;
};
const rowsEnd = (r: Rows, n: number) => r.top + (n - 1) * r.step + r.row;
const SIDE = { left: SAFE.left - 20, right: SAFE.right - 70 };

/** layered depth: inner top highlight + contact shadow + soft brand-tinted key shadow */
const depth = (b: ReturnType<typeof useBrand>, lift = 1) =>
  `inset 0 1.5px 0 rgba(255,255,255,0.95), 0 ${2 * lift}px ${6 * lift}px ${withAlpha(b.colors.text, 0.07)}, 0 ${22 * lift}px ${54 * lift}px -${12 * lift}px ${withAlpha(b.colors.primary, 0.3)}`;

const Backdrop: React.FC<{ t: number; focus: number }> = ({ t, focus }) => {
  const b = useBrand();
  const dx = Math.sin(t / 90) * 60, dy = Math.cos(t / 110) * 40;
  return (
    <AbsoluteFill style={{ backgroundColor: b.colors.background, overflow: "hidden" }}>
      <div style={{ position: "absolute", width: 1100, height: 1100, left: 380 + dx, top: -420 + dy, borderRadius: 999, background: `radial-gradient(circle, ${withAlpha(b.colors.primary, 0.2)}, transparent 62%)` }} />
      <div style={{ position: "absolute", width: 1000, height: 1000, left: -520 - dx, top: 1250 - dy, borderRadius: 999, background: `radial-gradient(circle, ${withAlpha(b.colors.secondary, 0.17)}, transparent 62%)` }} />
      <AbsoluteFill style={{ backgroundImage: `linear-gradient(${b.colors.line} 1px, transparent 1px), linear-gradient(90deg, ${b.colors.line} 1px, transparent 1px)`, backgroundSize: "72px 72px", backgroundPosition: `0 ${-t * 0.4}px`, opacity: 0.28 }} />
      <AbsoluteFill style={{ background: `linear-gradient(180deg, rgba(255,255,255,0.65) 0%, transparent 22%, transparent 80%, ${withAlpha(b.colors.primary, 0.06)} 100%)` }} />
      {/* focus: soft spotlight during the countdown */}
      <AbsoluteFill style={{ background: `radial-gradient(ellipse 70% 45% at 50% 52%, transparent 40%, ${withAlpha(b.colors.text, 0.1 * focus)} 100%)` }} />
    </AbsoluteFill>
  );
};

const Wordmark: React.FC<{ t: number; episodeId?: string | null }> = ({ t, episodeId }) => {
  const b = useBrand();
  const a = ease(t, 0, 10);
  const e = springT(t, 6, { damping: 14, stiffness: 200 });
  return (
    <div style={{ position: "absolute", top: 168, left: 0, right: 0, display: "flex", justifyContent: "center", alignItems: "center", gap: 16, fontFamily: latin, opacity: a, transform: `translateY(${(1 - a) * -14}px)` }}>
      <span style={{ fontWeight: 700, fontSize: 34, letterSpacing: 7, color: b.colors.primary }}>STEP</span>
      <span style={{ fontWeight: 700, fontSize: 34, letterSpacing: 7, color: b.colors.secondary, marginLeft: -4 }}>DECODE</span>
      {episodeId ? (
        <>
          <span style={{ width: 2, height: 30, background: withAlpha(b.colors.text, 0.18), borderRadius: 1 }} />
          <span style={{ fontFamily: mono, fontWeight: 700, fontSize: 28, letterSpacing: 2, color: b.colors.secondary, border: `2px solid ${withAlpha(b.colors.secondary, 0.55)}`, background: withAlpha(b.colors.secondary, 0.08),
            borderRadius: 10, padding: "4px 12px", opacity: Math.min(1, e * 1.4), transform: `scale(${0.8 + 0.2 * e})` }}>{episodeId}</span>
        </>
      ) : null}
    </div>
  );
};

const HOOK_MEDAL = 700;
const Hook: React.FC<{ p: StepDecodeProps; t: number; ev: StepEvents; withCharacter: boolean }> = ({ p, t, ev, withCharacter }) => {
  const b = useBrand();
  const exit = ease(t, ev.hookExit, ev.hookExit + 9);
  const flash = 1 - ease(t, 0, 7);
  const h = HOOK_TIMING[p.hookTiming ?? "fast"];
  const rise = springT(t, h.medal, h.medalSpring);
  return (
    <AbsoluteFill style={{ justifyContent: withCharacter ? "flex-start" : "center", paddingTop: withCharacter ? 330 : 0, paddingLeft: SAFE.left, paddingRight: SAFE.right, opacity: 1 - exit, transform: `scale(${1 + exit * 0.18})`, filter: exit > 0.02 ? `blur(${exit * 10}px)` : undefined }}>
      <AbsoluteFill style={{ background: brandGradient(b, 135), opacity: flash * 0.22 }} />
      {withCharacter ? (
        <Medallion diameter={HOOK_MEDAL} float={Math.sin(t / 14) * 4}
          style={{ left: (1080 - HOOK_MEDAL) / 2, top: 1920 - HOOK_MEDAL - 250 + (1 - rise) * 520, opacity: Math.min(1, rise * 1.6), transform: `scale(${0.86 + 0.14 * rise})`, transformOrigin: "50% 100%" }} />
      ) : null}
      <div style={{ direction: "rtl", display: "flex", gap: 12, marginBottom: 30, opacity: ease(t, h.chips, h.chips + 8) }}>
        <Chip delay={h.chips - 1} size={32}>{p.skill}</Chip>
        <Chip delay={h.chips + 2} size={32} accent={b.colors.secondary}><span style={{ fontFamily: arabic }}>{p.skillAr}</span></Chip>
      </div>
      <KineticText text={p.hookAr} t={t} at={h.at} size={108} stagger={h.stagger} fromScale={1.45} lineHeight={1.28} />
    </AbsoluteFill>
  );
};

export type Spoken = { q?: number[]; qEnd?: number; a?: number[]; aEnd?: number }; // absolute base frames per stem word
const activeIdx = (times: number[] | undefined, end: number | undefined, t: number) => {
  if (!times || end === undefined || t < times[0] - 1 || t > end + 2) return -1;
  let k = -1;
  for (let i = 0; i < times.length; i++) if (t >= times[i] - 1) k = i;
  return k;
};
const Stem: React.FC<{ p: StepDecodeProps; t: number; ev: StepEvents; think: Phase; spoken: Spoken }> = ({ p, t, ev, think, spoken }) => {
  const b = useBrand();
  const marker = p.question.blank ?? "___";
  const flip = ease(t, ev.reveal + 6, ev.reveal + 18);
  const hl = new Set((p.question.highlight ?? []).map((w) => w.toLowerCase()));
  const clue = new Set((p.rule.clueTokens ?? []).map((w) => w.toLowerCase()));
  const clueOn = ease(t, ev.ruleSteps[0] + 4, ev.ruleSteps[0] + 16);
  const words = p.question.stem.split(" ");
  const reveal = (i: number) => (spoken.q ? Math.max(ev.questionIn + 4, spoken.q[i] - 3) : ev.stemWords + i * STEM_WORD_GAP);
  const done = (spoken.q ? reveal(words.length - 1) : ev.stemWords + words.length * STEM_WORD_GAP) + 4;
  const act = Math.max(activeIdx(spoken.q, spoken.qEnd, t), activeIdx(spoken.a, spoken.aEnd, t));
  const pulse = t > think.from && t < ev.reveal ? 0.5 + 0.5 * Math.sin((t - think.from) / 4) : 0;
  const answer = p.options[p.correct]?.text ?? "";
  const size = stemSizeOf(p.question);
  const target = norm(p.question.target ?? "");
  return (
    <div style={{ direction: "ltr", fontFamily: latin, fontWeight: 500, fontSize: size, lineHeight: 1.3, color: b.colors.text, display: "flex", flexWrap: "wrap", columnGap: Math.round(size * 0.243), rowGap: 4 }}>
      {words.map((w, i) => {
        const at = reveal(i);
        const ap = springT(t, at, { damping: 17, stiffness: 210 });
        const on = act === i ? 1 : 0; // the word being spoken right now
        const wordStyle: React.CSSProperties = { position: "relative", display: "inline-block", opacity: Math.min(1, ap * 1.5), transform: `translateY(${(1 - ap) * 28 - on * 5}px) scale(${1 + on * 0.06})`, filter: ap < 0.95 ? `blur(${(1 - ap) * 8}px)` : undefined, transition: "none" };
        if (w.includes(marker)) {
          const rest = w.replace(marker, "");
          return (
            <span key={i} style={wordStyle}>
              <span style={{ display: "inline-block", minWidth: Math.round(size * 2.325), textAlign: "center", position: "relative", perspective: 400 }}>
                <span style={{ display: "inline-block", opacity: 1 - flip, color: b.colors.secondary, transform: `rotateX(${flip * 90}deg)`, letterSpacing: 2 }}>_____</span>
                <span style={{ position: "absolute", left: 0, right: 0, top: 0, opacity: flip, color: b.colors.primary, fontWeight: 700, transform: `rotateX(${(1 - flip) * -90}deg)` }}>{answer}</span>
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

/** reading passage: fades in with the card, evidence marked from the reveal, collapses before the analysis */
const Passage: React.FC<{ p: StepDecodeProps; t: number; ev: StepEvents; ruleFrom: number }> = ({ p, t, ev, ruleFrom }) => {
  const b = useBrand();
  const q = p.question;
  if (!q.passage) return null;
  const a = ease(t, ev.questionIn + 4, ev.questionIn + 16);
  const gone = ease(t, ruleFrom - 12, ruleFrom + 4);
  const mark = ease(t, ev.reveal + 8, ev.reveal + 20);
  const i = q.evidence ? q.passage.indexOf(q.evidence) : -1;
  const h = 28 + linesOf(q.passage, PASSAGE.size, 800) * PASSAGE.size * PASSAGE.lh + 40;
  return (
    <div style={{ maxHeight: h * (1 - gone), overflow: "hidden", opacity: a * (1 - gone) }}>
      <div style={{ direction: "ltr", fontFamily: latin, fontWeight: 500, fontSize: PASSAGE.size, lineHeight: PASSAGE.lh, color: withAlpha(b.colors.text, 0.86),
        borderLeft: `6px solid ${withAlpha(b.colors.primary, 0.5)}`, paddingLeft: 22, marginBottom: 22, transform: `translateY(${(1 - a) * 16}px)` }}>
        {i < 0 ? q.passage : (
          <>
            {q.passage.slice(0, i)}
            <span style={{ borderRadius: 8, padding: "0 4px", margin: "0 -4px", color: mark > 0.5 ? b.colors.text : undefined,
              background: withAlpha(b.colors.secondary, 0.3 * mark), boxShadow: `inset 0 -5px 0 ${withAlpha(b.colors.secondary, 0.8 * mark)}` }}>{q.evidence}</span>
            {q.passage.slice(i + (q.evidence?.length ?? 0))}
          </>
        )}
      </div>
    </div>
  );
};

const Prompt: React.FC<{ p: StepDecodeProps; t: number; at: number; ruleFrom: number }> = ({ p, t, at, ruleFrom }) => {
  const b = useBrand();
  if (!p.question.prompt) return null;
  const s = springT(t, at, { damping: 16, stiffness: 200 }) * (1 - ease(t, ruleFrom - 12, ruleFrom + 4)); // collapses for the analysis, like the passage
  return <div style={{ direction: "ltr", marginTop: 20 * Math.min(1, s), maxHeight: 140 * Math.min(1, s), overflow: "hidden", fontFamily: latin, fontWeight: 600, fontSize: 42, lineHeight: 1.3, color: b.colors.primary, opacity: Math.min(1, s * 1.4), transform: `translateY(${(1 - s) * 16}px)` }}>{p.question.prompt}</div>;
};

const CardBody: React.FC<{ p: StepDecodeProps; t: number; ev: StepEvents; think: Phase; spoken: Spoken; ruleFrom: number; hideIcon?: boolean; still?: boolean }> = ({ p, t, ev, think, spoken, ruleFrom, hideIcon, still }) => {
  const b = useBrand();
  const ic = still ? 1 : springT(t, ev.questionIn + 6, { damping: 9, stiffness: 240 });
  return (
    <>
      <div style={{ direction: "rtl", display: "flex", alignItems: "center", gap: 12, marginBottom: 18 }}>
        <Chip delay={-100} size={26}>{p.skill}</Chip>
        <Chip delay={-100} size={26} accent={b.colors.secondary}><span style={{ fontFamily: arabic }}>{p.skillAr}</span></Chip>
        <div style={{ flex: 1 }} />
        <BrandIcon kind="question" size={58} style={{ opacity: hideIcon ? 0 : 1, transform: `scale(${ic}) rotate(${(1 - ic) * -25}deg)` }} />
      </div>
      <Passage p={p} t={t} ev={ev} ruleFrom={ruleFrom} />
      <Stem p={p} t={t} ev={ev} think={think} spoken={spoken} />
      <Prompt p={p} t={t} ruleFrom={ruleFrom} at={(spoken.qEnd ?? ev.stemWords + p.question.stem.split(" ").length * STEM_WORD_GAP) + 2} />
    </>
  );
};
const CARD_BOX: React.CSSProperties = { borderRadius: 40, padding: "36px 44px 42px" };

const QuestionCard: React.FC<{ p: StepDecodeProps; t: number; ev: StepEvents; think: Phase; spoken: Spoken; ruleFrom: number; hideIcon?: boolean }> = ({ p, t, ev, think, spoken, ruleFrom, hideIcon }) => {
  const b = useBrand();
  const compact = ease(t, ruleFrom - 8, ruleFrom + 8);
  const s = springT(t, ev.questionIn - 2, { damping: 17, stiffness: 150 });
  const blur = motionBlur(t, ev.questionIn - 2, 170, { damping: 17, stiffness: 150 });
  const glow = t >= ev.reveal ? ease(t, ev.reveal, ev.reveal + 10) * (1 - ease(t, ev.reveal + 18, ev.reveal + 40)) : 0;
  return (
    <div style={{ position: "absolute", top: CARD_TOP, left: SIDE.left, right: SIDE.right, perspective: 1200, transform: `translateY(${-compact * 24}px) scale(${1 - (1 - compactOf(p.question)) * compact})`, transformOrigin: "50% 0%" }}>
      <div style={{ opacity: Math.min(1, s * 1.4), transform: `translateY(${(1 - s) * 170}px) rotateX(${(1 - s) * 22}deg)`, transformOrigin: "50% 100%", filter: blur > 0.2 ? `blur(${blur}px)` : undefined,
        background: b.colors.surface, borderRadius: 40, padding: "36px 44px 42px", boxShadow: `${depth(b, 1.1)}, 0 0 ${60 * glow}px ${withAlpha(b.colors.primary, 0.35 * glow)}`, border: `1.5px solid ${withAlpha(b.colors.primary, 0.14)}` }}>
        <CardBody p={p} t={t} ev={ev} think={think} spoken={spoken} ruleFrom={ruleFrom} hideIcon={hideIcon} />
      </div>
    </div>
  );
};

const OptionRow: React.FC<{ p: StepDecodeProps; t: number; ev: StepEvents; i: number; k: number; think: Phase; L: Rows }> = ({ p, t, ev, i, k, think, L }) => {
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
  // think: a light sheen scans the options one per tick
  const sec = Math.floor((t - think.from) / 30);
  const inThink = t >= think.from && t < think.from + think.frames;
  const sheen = inThink ? ease((t - think.from) % 30, 0, 22, -0.3, 1.3, (x) => x) : -1;
  const ok = isCorrect && win > 0.5;
  const check = isCorrect ? ease(t, ev.reveal + 4, ev.reveal + 14) : 0;
  return (
    <div style={{ position: "absolute", top: L.top + i * L.step, left: SIDE.left, right: SIDE.right,
      opacity: Math.min(1, inS * 1.5) * (1 - dimOthers * 0.45),
      transform: `translateX(${(1 - inS) * 140 + shake - strike * 10}px) scale(${(1 - strike * 0.03) * (1 + win * 0.05)})`, filter: blur > 0.2 ? `blur(${blur}px)` : undefined }}>
      <div style={{ position: "relative", overflow: "hidden", display: "flex", alignItems: "center", gap: Math.round(L.badge * 0.341), direction: "ltr", borderRadius: 32, padding: L.font === 70 ? "16px 30px" : "14px 26px", opacity: 1 - strike * 0.52,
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
        <div style={{ fontFamily: latin, fontWeight: 600, fontSize: L.font, color: b.colors.text, position: "relative", whiteSpace: "nowrap" }}>
          {p.options[i].text}
          {strike > 0 ? <span style={{ position: "absolute", left: -8, top: "54%", height: 7, width: `calc((100% + 16px) * ${strike})`, background: b.colors.secondary, borderRadius: 4 }} /> : null}
        </div>
        {!isCorrect && t >= at ? (() => {
          const pop = springT(t, at + 2, { damping: 9, stiffness: 260 });
          const sz = L.font === 70 ? 72 : 58;
          return <BrandIcon kind="wrong" size={sz} style={{ position: "absolute", right: 26, top: "50%", marginTop: -sz / 2, opacity: Math.min(1, pop * 1.5), transform: `scale(${0.3 + 0.7 * pop}) rotate(${(1 - pop) * 40}deg)` }} />;
        })() : null}
      </div>
      {p.options[i].whyAr ? (() => {
        const nextAt = ev.strike[k + 1] ?? ev.reveal;
        const settle = ease(t, nextAt, nextAt + 8); // the newest reason stays loudest; earlier ones settle back
        return (
          <div style={{ direction: "rtl", display: "flex", justifyContent: "flex-start", marginTop: 8, paddingRight: 10, opacity: Math.min(1, why * 1.4) * (1 - 0.3 * settle),
            transform: `translateY(${(1 - why) * 14}px) scale(${(0.9 + 0.1 * why) * (1 + 0.05 * (1 - settle) * Math.min(1, why))})`, transformOrigin: "right center" }}>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 12, fontFamily: arabic, fontWeight: 700, fontSize: L.why, color: b.colors.text, whiteSpace: "nowrap",
              background: withAlpha(b.colors.secondary, 0.14), border: `2px solid ${withAlpha(b.colors.secondary, 0.45)}`, borderRadius: 16, padding: "4px 16px 4px 14px" }}>
              <BrandIcon kind="wrong" size={38} />
              <span style={{ direction: "rtl", unicodeBidi: "isolate" }}>{p.options[i].whyAr}</span>
            </span>
          </div>
        );
      })() : null}
    </div>
  );
};

const RevealBurst: React.FC<{ t: number; at: number; y: number }> = ({ t, at, y }) => {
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

const Countdown: React.FC<{ t: number; think: Phase; rowsBottom: number; header?: boolean }> = ({ t, think, rowsBottom, header }) => {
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
  return (
    <div style={{ position: "absolute", ...(header
        ? { top: CARD_TOP + 22, left: SIDE.left + 34, transformOrigin: "0% 0%", transform: `scale(${(0.7 + 0.3 * appear) * 0.6})` } // no room under the rows → small timer in the card header (where the ? icon sits)
        : { top: Math.min(rowsBottom + 6, SAFE.bottom - 136), left: 0, right: 0, transform: `scale(${0.7 + 0.3 * appear})` }),
      opacity: Math.min(1, appear) * gone, display: "flex", flexDirection: header ? "row" : "row-reverse", justifyContent: "center", alignItems: "center", gap: 22 }}>
      <svg width={132} height={132} viewBox="0 0 200 200" style={{ filter: `drop-shadow(0 12px 26px ${withAlpha(b.colors.secondary, last ? 0.5 : 0.3)})` }}>
        <circle cx={100} cy={100} r={R + 10} fill={b.colors.surface} />
        {Array.from({ length: secs }, (_, s) => {
          const remain = Math.max(0, Math.min(1, s + 1 - local / 30)); // segment s empties during second s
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
  );
};

const ACCENT_LABEL: Record<string, string> = { "en-US": "US English", "en-GB": "UK English" };
/** "listen" pill with live sound bars while the English line is spoken; fills the space under the card purposefully */
const ListenBadge: React.FC<{ t: number; from: number; to: number; accent?: string; y: number; lines?: { at: number; label: string }[] }> = ({ t, from, to, accent, y, lines }) => {
  const b = useBrand();
  const cur = lines ? [...lines].reverse().find((l) => t >= from + l.at - 1) : undefined;
  const a = springT(t, from - 4, { damping: 15, stiffness: 200 }) * (1 - ease(t, to + 4, to + 12));
  if (a <= 0.01 || t > to + 14) return null;
  const speaking = t >= from && t <= to;
  return (
    <div style={{ position: "absolute", top: y, left: 0, right: 0, display: "flex", justifyContent: "center", opacity: Math.min(1, a * 1.3), transform: `translateY(${(1 - a) * 20}px) scale(${0.9 + 0.1 * a})` }}>
      <div style={{ display: "flex", alignItems: "center", gap: 18, direction: "rtl", padding: "16px 28px", borderRadius: 999, background: b.colors.surface, border: `2px solid ${withAlpha(b.colors.primary, 0.3)}`, boxShadow: depth(b, 0.7) }}>
        <div style={{ display: "flex", alignItems: "center", gap: 6, height: 44, direction: "ltr" }}>
          {Array.from({ length: 7 }, (_, i) => {
            const h = speaking ? 10 + 30 * Math.abs(Math.sin(t / 3.1 + i * 0.9) * Math.sin(t / 5.3 + i * 1.7)) : 8;
            return <span key={i} style={{ width: 7, height: h, borderRadius: 4, background: i % 2 ? b.colors.secondary : b.colors.primary }} />;
          })}
        </div>
        <span style={{ fontFamily: arabic, fontWeight: 700, fontSize: 38, color: b.colors.text }}>{lines ? "استمع للحوار" : "استمع للجملة"}</span>
        {cur ? <span style={{ fontFamily: latin, fontWeight: 700, fontSize: 28, color: b.colors.surface, background: lines!.indexOf(cur) % 2 ? b.colors.secondary : b.colors.primary, borderRadius: 12, padding: "4px 14px", direction: "ltr", minWidth: 96, textAlign: "center" }}>{cur.label}</span> : null}
        {!lines && accent ? <span style={{ fontFamily: latin, fontWeight: 700, fontSize: 24, color: b.colors.primary, background: withAlpha(b.colors.primary, 0.1), borderRadius: 10, padding: "4px 10px", direction: "ltr" }}>{ACCENT_LABEL[accent] ?? accent}</span> : null}
      </div>
    </div>
  );
};

const STEP_ICON = { 1: "tip", 2: "explain", 3: "info" } as const;
const StepLabel: React.FC<{ n: 1 | 2 | 3; label: string }> = ({ n, label }) => {
  const b = useBrand();
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 12, fontFamily: arabic, fontWeight: 800, fontSize: 34, color: b.colors.secondary, marginBottom: 8 }}>
      <BrandIcon kind={STEP_ICON[n]} size={50} />
      {label}
      <span style={{ fontFamily: latin, fontSize: 22, fontWeight: 700, color: withAlpha(b.colors.secondary, 0.7) }}>{n}/3</span>
    </div>
  );
};

const Analysis: React.FC<{ p: StepDecodeProps; t: number; ev: StepEvents; rule: Phase; top: number; fit?: number; measureRef?: React.Ref<HTMLDivElement> }> = ({ p, t, ev, rule, top, fit = 1, measureRef }) => {
  const b = useBrand();
  const s = springT(t, rule.from - 2, { damping: 17, stiffness: 150 });
  const blur = motionBlur(t, rule.from - 2, 120, { damping: 17, stiffness: 150 });
  const step = (n: 0 | 1 | 2) => springT(t, ev.ruleSteps[n], { damping: 16, stiffness: 190 });
  const chips = formulaChips(p.rule.pattern);
  const arrow = chips.indexOf("→");
  const row = (n: 0 | 1 | 2, content: React.ReactNode) => {
    const k = step(n);
    const open = ease(t, ev.ruleSteps[n] - 2, ev.ruleSteps[n] + 10); // height opens smoothly, then content springs in
    if (open <= 0) return null;
    return (
      <div style={{ maxHeight: open * 420, overflow: "hidden", marginTop: n > 0 ? 18 * open : 0 }}>
        <div style={{ opacity: Math.min(1, k * 1.4), transform: `translateY(${(1 - k) * 26}px)` }}>{content}</div>
      </div>
    );
  };
  return (
    <div ref={measureRef} style={{ position: "absolute", top, left: SIDE.left, right: SIDE.right, opacity: Math.min(1, s * 1.4), transform: `translateY(${(1 - s) * 120}px)${fit < 1 ? ` scale(${fit})` : ""}`, transformOrigin: "50% 0%", filter: blur > 0.2 ? `blur(${blur}px)` : undefined,
      background: b.colors.surface, borderRadius: 40, padding: "30px 36px 34px", border: `3px solid ${b.colors.primary}`, boxShadow: depth(b, 1.2), direction: "rtl" }}>
      {p.rule.clueAr ? row(0, <><StepLabel n={1} label="الدليل" /><KineticText text={p.rule.clueAr} t={t} at={ev.ruleSteps[0] + 4} size={48} weight={600} stagger={1.6} fromScale={1.12} lineHeight={1.38} /></>) : null}
      {row(1, <>
        <StepLabel n={2} label="القاعدة" />
        <KineticText text={p.rule.titleAr} t={t} at={ev.ruleSteps[1] + 2} size={58} weight={800} stagger={2} fromScale={1.2} />
        <div style={{ direction: "ltr", display: "flex", flexWrap: "wrap", gap: 10, marginTop: 12 }}>
          {chips.map((c, i) => {
            const at = ev.formulaFrom + i * FORMULA_GAP;
            const cp = springT(t, at, { damping: 12, stiffness: 260 });
            const op = c === "+" || c === "→";
            const after = arrow >= 0 && i > arrow;
            const col = op ? b.colors.muted : after ? b.colors.primary : b.colors.secondary;
            return <span key={i} style={{ fontFamily: mono, fontWeight: 700, fontSize: op ? 36 : 32, color: op ? col : b.colors.surface, background: op ? "transparent" : col, borderRadius: 14, padding: op ? "6px 0px" : "8px 13px", opacity: Math.min(1, cp * 1.5), transform: `scale(${0.6 + 0.4 * cp})`, boxShadow: op ? "none" : `0 8px 18px -6px ${withAlpha(col, 0.55)}` }}>{c}</span>;
          })}
        </div>
      </>)}
      {row(2, <><StepLabel n={3} label="المعنى" /><KineticText text={p.rule.explainAr} t={t} at={ev.ruleSteps[2] + 4} size={46} weight={500} stagger={1.6} fromScale={1.1} lineHeight={1.42} /></>)}
    </div>
  );
};

const LINK_LABEL: Record<string, string> = { web: "Web", tiktok: "TikTok", instagram: "Instagram", snapchat: "Snapchat", x: "X", youtube: "YouTube" };
const OUTRO_MEDAL = 380;
const Outro: React.FC<{ p: StepDecodeProps; t: number; ev: StepEvents; withCharacter: boolean; from: number }> = ({ p, t, ev, withCharacter, from }) => {
  const b = useBrand();
  const { logo } = useBrandMedia();
  const sub = springT(t, ev.outroLines[1], { damping: 15, stiffness: 180 });
  const links = Object.entries(p.links ?? b.links ?? {});
  const lg = springT(t, from + 2, { damping: 14, stiffness: 160 });
  const md = springT(t, from + 8, { damping: 14, stiffness: 140 });
  const lockup = withCharacter || !!logo;
  return (
    <AbsoluteFill style={{ justifyContent: lockup ? "flex-start" : "center", alignItems: "center", padding: `${lockup ? 262 : 0}px ${SAFE.right}px 0 ${SAFE.left}px` }}>
      {logo ? <Img src={logo} style={{ width: 430, marginBottom: 34, opacity: Math.min(1, lg * 1.5), transform: `translateY(${(1 - lg) * -30}px) scale(${0.9 + 0.1 * lg})` }} /> : null}
      {withCharacter ? (
        <Medallion diameter={OUTRO_MEDAL} float={Math.sin(t / 14) * 3}
          style={{ left: (1080 - OUTRO_MEDAL) / 2, top: SAFE.bottom - OUTRO_MEDAL - 40 + (1 - md) * 260, opacity: Math.min(1, md * 1.6), transform: `scale(${0.85 + 0.15 * md})`, transformOrigin: "50% 100%" }} />
      ) : null}
      <KineticText text={p.ctaAr} t={t} at={ev.outroLines[0]} size={lockup ? 66 : 76} align="center" stagger={2.5} fromScale={1.35} lineHeight={1.32} />
      {p.ctaSubAr ? (
        <div style={{ marginTop: lockup ? 28 : 38, opacity: Math.min(1, sub * 1.4), transform: `translateY(${(1 - sub) * 24}px) scale(${0.92 + 0.08 * sub})`, padding: "22px 34px", borderRadius: 40, background: b.colors.primary, maxWidth: 860, boxShadow: `0 20px 44px -14px ${withAlpha(b.colors.primary, 0.6)}` }}>
          <KineticText text={p.ctaSubAr} t={t} at={ev.outroLines[1] + 2} size={42} weight={600} align="center" color={b.colors.surface} stagger={1.5} latinGradient={false} fromScale={1.1} />
        </div>
      ) : null}
      {links.length ? (
        <div style={{ marginTop: lockup ? 24 : 32, display: "flex", gap: 18, justifyContent: "center", flexWrap: "wrap", direction: "ltr" }}>
          {links.map(([k, v], i) => {
            const l = springT(t, ev.links + i * 5, { damping: 13, stiffness: 220 });
            return (
              <div key={k} style={{ display: "flex", alignItems: "baseline", gap: 12, padding: "14px 26px", borderRadius: 999, background: b.colors.surface, border: `2px solid ${withAlpha(b.colors.primary, 0.35)}`, fontFamily: latin, opacity: Math.min(1, l * 1.5), transform: `translateY(${(1 - l) * 18}px) scale(${0.85 + 0.15 * l})`, boxShadow: depth(b, 0.5) }}>
                <span style={{ fontSize: 26, fontWeight: 600, color: b.colors.secondary, letterSpacing: 1 }}>{LINK_LABEL[k] ?? k}</span>
                <span style={{ fontSize: 40, fontWeight: 700, color: b.colors.primary }}>{v}</span>
              </div>
            );
          })}
        </div>
      ) : null}
      {p.handle ? <div style={{ marginTop: 24, fontFamily: latin, fontWeight: 700, fontSize: 42, backgroundImage: brandGradient(b), WebkitBackgroundClip: "text", color: "transparent" }}>{p.handle}</div> : null}
    </AbsoluteFill>
  );
};

/** SFX on the 30-fps timebase → real frames; ducked ≈ −10 dB while a voice line plays (speech stays on top) */
const ScaledSfx: React.FC<{ cues: Cue[]; speech: { from: number; to: number }[] }> = ({ cues, speech }) => {
  const { fps } = useVideoConfig();
  const duck = (tBase: number) => {
    let g = 1;
    for (const w of speech) g = Math.min(g, 1 - 0.68 * Math.min(ease(tBase, w.from - 10, w.from - 2), 1 - ease(tBase, w.to, w.to + 8))); // ≈ −10 dB, down before the first word
    return g;
  };
  return (
    <>
      {cues.map((c, i) => {
        const from = Math.round((c.at * fps) / BASE_FPS);
        return (
          <Sequence key={i} from={from} durationInFrames={Math.round(2.5 * fps)} layout="none" name={`sfx:${c.file}`}>
            <Html5Audio src={staticFile(`sfx/${c.file}.wav`)} volume={(f) => c.volume * duck(((from + f) * BASE_FPS) / fps)} />
          </Sequence>
        );
      })}
    </>
  );
};

const Inner: React.FC<StepDecodeProps> = (p) => {
  const b = useBrand();
  const { fps } = useVideoConfig();
  const t = useT();
  const ph = phasesOf(p);
  const total = stepTotal(ph);
  const P = (n: PhaseName) => phaseAt(ph, n);
  const ev = stepEvents(ph, p.options.length, p.perOption ?? ELIMINATE_PER_OPTION, ruleLoadOf(p.rule));
  const wrong = p.options.map((_, i) => i).filter((i) => i !== p.correct);
  const think = P("think"), rule = P("rule"), outro = P("outro");
  const focus = t >= think.from && t < think.from + think.frames ? Math.min(ease(t, think.from, think.from + 10), 1 - ease(t, think.from + think.frames - 8, think.from + think.frames)) : 0;
  const optsOut = 1 - ease(t, rule.from - 10, rule.from + 2);
  const cardOut = 1 - ease(t, outro.from - 10, outro.from + 2);
  const between = (a: number, z: number) => t >= a && t < z;
  const media = useBrandMedia();
  const withCharacter = p.character !== false && !!media.character;
  // corner presenter: analysis only (after the options have left), gone before the outro brings the big medallion back
  const corner = withCharacter ? springT(t, rule.from + 10, { damping: 14, stiffness: 170 }) * (1 - ease(t, outro.from - 12, outro.from - 2)) : 0;
  const toReal = (x: number) => Math.round((x * fps) / BASE_FPS);
  // English read-aloud word timings → karaoke reveal/highlight in the stem
  const segQ = (p.voiceover?.segments ?? []).find((sg) => sg.phase === "question" && sg.words?.length);
  const segA = (p.voiceover?.segments ?? []).find((sg) => sg.phase === "reveal" && sg.words?.length);
  const segL = (p.voiceover?.segments ?? []).find((sg) => sg.phase === "question" && sg.lines?.length);
  // measured layout (once, after fonts): rows follow the real card height; the analysis scales down only if it would run into the corner character / safe area
  const [cardRef, hCard] = useMeasure("card");
  const [card2Ref, hCard2] = useMeasure("card-no-passage");
  const [anRef, hAn] = useMeasure("analysis");
  const m: Measured = hCard && hCard2 && hAn ? { card: hCard, cardNoPassage: hCard2, analysis: hAn } : null;
  const L = rowsOf(p, m);
  const headerTimer = rowsEnd(L, p.options.length) + 140 > SAFE.bottom;
  // long passages: if the last reason chip would reach the practice label, the label moves under the wordmark (still on screen)
  const labelTop = rowsEnd(L, p.options.length) + 8 + L.why * 1.45 + 12 > SAFE.bottom - 6;
  const anTop = extended(p.question) && m ? CARD_TOP - 24 + m.cardNoPassage * compactOf(p.question) + 24 : CARD_TOP - 24 + CARD_H(p.question.stem) * COMPACT + 24;
  const anLimit = (withCharacter ? SAFE.bottom - 176 - 22 - 14 : SAFE.bottom - 30) - anTop;
  const anFit = m && m.analysis > anLimit + 4 ? anLimit / m.analysis : 1;
  const noPassage = { ...p, question: { ...p.question, passage: undefined, prompt: undefined, _stemSize: stemSizeOf(p.question) } }; // the card as it stands during the analysis
  const spoken: Spoken = {
    q: segQ ? segQ.words!.map((w) => segmentStart(ph, segQ, p.perOption) + w) : undefined,
    qEnd: segQ ? segmentStart(ph, segQ, p.perOption) + segQ.frames : undefined,
    a: segA ? segA.words!.map((w) => segmentStart(ph, segA, p.perOption) + w) : undefined,
    aEnd: segA ? segmentStart(ph, segA, p.perOption) + segA.frames : undefined,
  };

  return (
    <AbsoluteFill>
      <Backdrop t={t} focus={focus} />
      <Wordmark t={t} episodeId={p.episodeId} />
      {between(0, ev.hookExit + 10) ? <Hook p={p} t={t} ev={ev} withCharacter={withCharacter} /> : null}
      {between(ev.questionIn - 4, outro.from + 2) ? <div style={{ opacity: cardOut }}><QuestionCard p={p} t={t} ev={ev} think={think} spoken={spoken} ruleFrom={rule.from} hideIcon={headerTimer && t >= think.from - 4 && t < think.from + think.frames + 2} /></div> : null}
      {between(P("options").from, rule.from + 2) ? (
        <div style={{ opacity: optsOut }}>{p.options.map((_, i) => <OptionRow key={i} p={p} t={t} ev={ev} i={i} k={wrong.indexOf(i)} think={think} L={L} />)}</div>
      ) : null}
      <Countdown t={t} think={think} rowsBottom={rowsEnd(L, p.options.length)} header={headerTimer} />
      {segL ? (
        <ListenBadge t={t} from={segmentStart(ph, segL, p.perOption)} to={Math.min(segmentStart(ph, segL, p.perOption) + segL.frames, P("options").from - 2)} lines={segL.lines} y={CARD_TOP + cardH(p) + 60} />
      ) : spoken.q && spoken.qEnd !== undefined ? (
        <ListenBadge t={t} from={spoken.q[0]} to={Math.min(spoken.qEnd, P("options").from - 2)} accent={(segQ as VoSegment & { accent?: string })?.accent} y={CARD_TOP + cardH(p) + 60} />
      ) : null}
      <RevealBurst t={t} at={ev.reveal} y={L.top + p.correct * L.step + Math.round(L.row * 0.45)} />
      {between(rule.from - 4, outro.from + 2) ? <div style={{ opacity: cardOut }}><Analysis p={p} t={t} ev={ev} rule={rule} top={anTop} fit={anFit} /></div> : null}
      <div aria-hidden style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 0, overflow: "hidden", visibility: "hidden", pointerEvents: "none" }}>
        <div ref={cardRef} style={{ position: "absolute", top: 0, left: SIDE.left, right: SIDE.right, ...CARD_BOX, border: "1.5px solid transparent" }}><CardBody p={p} t={ev.reveal - 2} ev={ev} think={think} spoken={spoken} ruleFrom={rule.from} still /></div>
        <div ref={card2Ref} style={{ position: "absolute", top: 0, left: SIDE.left, right: SIDE.right, ...CARD_BOX, border: "1.5px solid transparent" }}><CardBody p={noPassage} t={ev.reveal - 2} ev={ev} think={think} spoken={spoken} ruleFrom={rule.from} still /></div>
        <Analysis p={p} t={rule.from + rule.frames - 2} ev={ev} rule={rule} top={0} measureRef={anRef} />
      </div>
      {corner > 0.01 ? (
        <Medallion diameter={176} float={Math.sin(t / 16) * 2.5}
          style={{ left: SAFE.left - 16, top: SAFE.bottom - 176 - 22, opacity: Math.min(1, corner * 1.5), transform: `scale(${0.5 + 0.5 * corner}) translateY(${(1 - corner) * 40}px)`, transformOrigin: "0% 100%" }} />
      ) : null}
      {t >= outro.from - 2 ? <Outro p={p} t={t} ev={ev} withCharacter={withCharacter} from={outro.from} /> : null}
      {p.sampleLabelAr && t >= ev.questionIn - 4 && (labelTop || !(t >= think.from && t < think.from + think.frames)) ? (
        <div style={{ position: "absolute", top: labelTop ? 222 : SAFE.bottom - 4, left: SAFE.left, right: SAFE.right, textAlign: "center", fontFamily: arabic, fontSize: 25, color: b.colors.muted, direction: "rtl" }}>{p.sampleLabelAr}</div>
      ) : null}
      {p.teacher ? (
        <div style={{ position: "absolute", left: SAFE.left - 30, top: SAFE.bottom - 280, width: 240, height: 240, borderRadius: 999, overflow: "hidden", border: `6px solid ${b.colors.surface}`, boxShadow: depth(b, 1) }}>
          <Clip src={p.teacher.src} from={p.teacher.from ?? 0} duration={toReal(total)} zoom={[1.15, 1.15]} volume={p.teacher.volume ?? 1} />
        </div>
      ) : null}
      {p.voiceover?.src ? <Html5Audio src={staticFile(p.voiceover.src)} volume={p.voiceover.volume ?? 1} /> : null}
      {(p.voiceover?.segments ?? []).map((sg, i) => (
        <Sequence key={`vo${i}`} from={toReal(segmentStart(ph, sg, p.perOption))} durationInFrames={toReal(sg.frames + 6)} layout="none" name={`vo:${sg.phase}${sg.option ?? ""}`}>
          <Html5Audio src={staticFile(sg.src)} volume={p.voiceover?.volume ?? 1} />
        </Sequence>
      ))}
      {p.music ? (
        <Html5Audio src={staticFile(p.music.src)} volume={(f) => musicDuck({ base: p.music?.volume ?? 0.5, total,
          ducks: p.voiceover?.ducks ?? [
            ...(p.voiceover?.segments ?? []).map((sg) => { const a = segmentStart(ph, sg, p.perOption); return { from: a - 16, to: a + sg.frames + 6, level: 0.25 }; }), // ≈ −12 dB, fully down 4 f before the first word
            ...(p.voiceover?.src ? [{ from: 0, to: total, level: 0.35 }] : []),
          ] })((f * BASE_FPS) / fps)} />
      ) : null}
      {p.sfx === false ? null : (
        <ScaledSfx
          cues={stepCues(ev, outro.from, formulaChips(p.rule.pattern).map((c, i) => (c === "+" || c === "→" ? -1 : i)).filter((i) => i >= 0), p.sfxVolume ?? 1)}
          speech={(p.voiceover?.segments ?? []).map((sg) => { const a = segmentStart(ph, sg, p.perOption); return { from: a, to: a + sg.frames }; })}
        />
      )}
    </AbsoluteFill>
  );
};

export const StepDecode: React.FC<StepDecodeProps> = (p) => (
  <BrandProvider id={p.brand ?? "lef-step"}>
    <Surface mode="graphic">
      <Inner {...p} />
    </Surface>
  </BrandProvider>
);
