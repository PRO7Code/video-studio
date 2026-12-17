// STEP DECODE v5.4 — pure model (no React): timing with reading time, row tiers, hook kind, layout-audit frames.
// Everything here is driven by v54.config.json + the episode JSON, and is unit-tested (tests/stepDecodeV54.test.ts).
import { stepPhases, stepTotal, phaseAt, ELIMINATE_PER_OPTION, type Phase, type PhaseName } from "../stepDecodeTiming.ts";
import { stepEvents, type StepEvents } from "../stepDecodeEvents.ts";
import type { StepDecodeProps } from "../StepDecode";
import type CONFIG from "./v54.config.json";

export type V54Config = typeof CONFIG;
export type HookKind = keyof V54Config["hook"]["kinds"];
export type V54Question = StepDecodeProps["question"] & {
  translationAr?: string; // Arabic translation of the key sentence, shown after the reveal (markup like hookAr)
  translationSrc?: string; // the English sentence it translates (for review only, not rendered)
};
export type V54Props = Omit<StepDecodeProps, "question"> & {
  question: V54Question;
  hookType?: HookKind; // trap · rule · evidence · context · listen (default by skill, see config)
  audit?: boolean; // layout audit: fail the render if anything overflows / overlaps (used by `step_series.py audit`)
};

/** words a learner actually reads (markup stripped, glued terms counted per word) */
export const readWords = (text?: string | null) =>
  (text ?? "").replace(/[*^]/g, "").replace(/_/g, " ").split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

const chipCount = (pattern?: string) => (pattern ?? "").split(/\s*(?:\+|→|->)\s*/).filter((x) => x.trim()).length;

/** frames each analysis step needs on screen: animation lead + reading time, never below minStep */
export const ruleNeeds = (rule: V54Props["rule"], cfg: V54Config): [number, number, number] => {
  const r = cfg.timing.reading;
  const need = (words: number) => Math.max(r.minStep, Math.round(r.lead + (30 * words) / r.wordsPerSecond));
  return [rule.clueAr ? need(readWords(rule.clueAr)) : 0, need(readWords(rule.titleAr) + r.chipWords * chipCount(rule.pattern)), need(readWords(rule.explainAr))];
};
export const ruleFrames = (rule: V54Props["rule"], cfg: V54Config) => {
  const n = ruleNeeds(rule, cfg);
  return Math.max(cfg.timing.reading.minRule, 8 + n[0] + n[1] + n[2] + cfg.timing.reading.tail);
};

/** frames per eliminated option: long enough to read the longest reason (lead + words / wordsPerSecond), never below the props' value */
export const perOptionOf = (p: V54Props, cfg: V54Config) => {
  const r = cfg.timing.reading;
  const longest = Math.max(0, ...p.options.filter((_, i) => i !== p.correct).map((o) => readWords(o.whyAr)));
  return Math.max(p.perOption ?? ELIMINATE_PER_OPTION, Math.round(r.reasonLead + (30 * longest) / r.wordsPerSecond));
};
export const v54Phases = (p: V54Props, cfg: V54Config): Phase[] => {
  const rule = Math.max(ruleFrames(p.rule, cfg), p.timing?.rule ?? 0);
  return stepPhases({ wrongCount: p.options.length - 1, thinkSeconds: p.thinkSeconds, perOption: perOptionOf(p, cfg), overrides: { ...cfg.timing.phases, ...p.timing, rule } });
};
export const v54Total = (p: V54Props, cfg: V54Config) => stepTotal(v54Phases(p, cfg));

/** v5.4 events: the shared event model, with analysis steps placed by reading time (not by proportion) */
export const v54Events = (p: V54Props, cfg: V54Config, ph = v54Phases(p, cfg)): StepEvents & { translationIn: number } => {
  const ev = stepEvents(ph, p.options.length, perOptionOf(p, cfg));
  // options read aloud: each option pops in just before its letter is spoken
  const read = (p.voiceover?.segments ?? []).find((s) => s.phase === "options" && (s as { marks?: number[] }).marks?.length) as { offset?: number; marks: number[] } | undefined;
  if (read && read.marks.length === p.options.length) ev.optionIn = read.marks.map((m) => phaseAt(ph, "options").from + (read.offset ?? 6) + Math.round(m) - 3);
  const rule = phaseAt(ph, "rule");
  const n = ruleNeeds(p.rule, cfg);
  const a = rule.from + 8;
  const ruleSteps: [number, number, number] = [a, a + n[0], a + n[0] + n[1]];
  return { ...ev, ruleSteps, formulaFrom: ruleSteps[1] + 16, translationIn: rule.from + cfg.timing.translationLead };
};

export const hookKindOf = (p: V54Props, cfg: V54Config): HookKind => {
  const bySkill = cfg.hook.defaultBySkill as Record<string, HookKind>;
  const k = p.hookType ?? bySkill[(p.episodeId ?? "").split("-")[0]] ?? "rule";
  return k in cfg.hook.kinds ? k : "rule";
};

export type Rows = { top: number; font: number; badge: number; row: number; why: number; cardScale: number };
/** rendered heights: reason chip = line (1.35 em) + padding 8 + border 4; option pill = max(badge, text line) + padding + border */
export const chipH = (why: number) => Math.ceil(why * 1.35) + 14;
export const pillH = (t: { row: number; font: number; badge: number }) => Math.max(t.row, Math.max(t.badge, Math.ceil(t.font * 1.3)) + 2 * (t.font >= 72 ? 16 : 14) + 4);
export const ROW_GAP = 16;
/** room a reason chip opens under its row (chip + 8 px above; the 4 % pop of the newest reason stays inside ROW_GAP) */
export const reasonRoom = (why: number) => 8 + chipH(why);
/**
 * Row tops. Rows start compact (only the pill + ROW_GAP); each wrong option opens room for its reason as it is struck
 * (open[i] 0→1), so the rows below slide down. The correct option never reserves reason room.
 */
export const rowTops = (r: Pick<Rows, "top" | "row" | "why">, reasons: boolean[], open: number[] = reasons.map(() => 1)) => {
  const tops: number[] = [];
  let y = r.top;
  reasons.forEach((has, i) => { tops.push(y); y += r.row + (has ? reasonRoom(r.why) * (open[i] ?? 1) : 0) + ROW_GAP; });
  return { tops, end: y - ROW_GAP };
};
/** height of the fully opened option block (every reason on screen) */
export const rowsBlock = (r: Pick<Rows, "row" | "why">, reasons: boolean[]) => rowTops({ ...r, top: 0 }, reasons).end;
/**
 * Largest row tier that fits between the card and the rows limit once every reason is open. Short cards get the big tier
 * (fills the space that used to stay empty); tall cards (passage / prompt) ease the card down a little before the type shrinks.
 */
export const pickRows = (cardH: number, reasons: boolean[], cfg: V54Config): Rows => {
  const top0 = cfg.safe.top;
  const tiers = cfg.rows.tiers.map((t) => ({ ...t, row: pillH(t) }));
  const scaleFor = (r: (typeof tiers)[number]) => (cfg.rows.bottom - rowsBlock(r, reasons) - 20 - top0) / cardH;
  const at = (r: (typeof tiers)[number], sc: number): Rows => ({ ...r, cardScale: sc, top: Math.round(top0 + cardH * sc + 20) });
  for (const r of tiers) if (scaleFor(r) >= 1) return at(r, 1);
  for (const r of tiers) if (scaleFor(r) >= 0.9) return at(r, Math.min(1, scaleFor(r)));
  const last = tiers[tiers.length - 1];
  return at(last, Math.max(cfg.rows.minCardScale, Math.min(1, scaleFor(last))));
};
export const reasonsOf = (p: Pick<V54Props, "options" | "correct">) => p.options.map((o, i) => i !== p.correct && !!o.whyAr);

/** settled moments the layout audit renders and checks (base 30-fps frames) */
export const auditFrames = (p: V54Props, cfg: V54Config, ph = v54Phases(p, cfg)) => {
  const ev = v54Events(p, cfg, ph);
  const at = (n: PhaseName) => phaseAt(ph, n);
  const rule = at("rule"), think = at("think"), outro = at("outro");
  return [
    { name: "hook", frame: Math.max(1, at("question").from - 10) },
    { name: "question", frame: at("options").from - 4 },
    { name: "think", frame: think.from + Math.floor(think.frames / 2) },
    { name: "eliminated", frame: ev.reveal - 2 },
    { name: "translation", frame: Math.min(ev.translationIn + 24, rule.from - 12) },
    { name: "clue", frame: ev.ruleSteps[1] - 4 },
    { name: "rule", frame: ev.ruleSteps[2] - 4 },
    { name: "meaning", frame: rule.from + rule.frames - 14 },
    { name: "outro", frame: outro.from + outro.frames - 2 },
  ];
};
