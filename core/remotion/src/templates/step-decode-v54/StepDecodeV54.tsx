import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill, delayRender, continueRender, cancelRender, type CalculateMetadataFunction } from "remotion";
import { BrandProvider, Surface } from "../../lib/brand";
import { useBrandMedia } from "../../lib/BrandAssets";
import { useT, springT, ease, BASE_FPS } from "../../lib/Kinetic";
import { phaseAt, type PhaseName } from "../stepDecodeTiming";
import { segmentStart, type VoSegment } from "../StepDecode";
import { CFG } from "./config";
import { v54Phases, v54Events, v54Total, hookKindOf, pickRows, rowTops, reasonsOf, type V54Props } from "./model";
import { runLayoutAudit } from "./audit";
import { Backdrop, Wordmark, Character, PracticeLabel, CHAR_SLOT, useMeasureAll } from "./ui/primitives";
import { Hook } from "./ui/Hook";
import { QuestionCard, CardBody, CARD_BOX, compactOf, stemSizeOf, type Spoken } from "./ui/QuestionCard";
import { OptionRow, OptionMeasures, optionFont, reasonFont, Countdown, ListenBadge, RevealBurst } from "./ui/Options";
import { Analysis } from "./ui/Analysis";
import { Outro } from "./ui/Outro";
import { SoundTrack } from "./ui/Audio";

/**
 * STEP DECODE v5.4 MASTER (LEF.one) — the production engine for the series, built on the approved v5.3
 * (StepDecodeMaster, kept unchanged). Same identity, colours, fonts, motion, sound kit and explanation order:
 * hook → question → options → think → eliminate → reveal (+ Arabic translation) → clue → rule → meaning → LEF.one end card.
 * Content = episode JSON; design = v54.config.json; pure timing/layout = model.ts; each stage = a component in ui/.
 * With `audit: true` the render fails when any block overflows, overlaps or is cut off (audit.ts).
 */
export const calcV54Metadata: CalculateMetadataFunction<V54Props> = ({ props }) => {
  const fps = props.fps ?? 30;
  return { fps, durationInFrames: Math.round((v54Total(props, CFG) * fps) / BASE_FPS) };
};

const useLayoutAudit = (root: React.RefObject<HTMLDivElement | null>, on: boolean, t: number) => {
  useLayoutEffect(() => {
    if (!on) return;
    const h = delayRender("layout audit");
    requestAnimationFrame(() => {
      const issues = root.current ? runLayoutAudit(root.current, CFG) : ["no root"];
      if (issues.length) cancelRender(new Error(`LAYOUT_AUDIT @${t.toFixed(0)}: ${issues.join(" | ")}`));
      else continueRender(h);
    });
  }, [on, t, root]);
};

const Inner: React.FC<V54Props> = (p) => {
  const t = useT();
  const root = useRef<HTMLDivElement>(null);
  const ph = v54Phases(p, CFG);
  const ev = v54Events(p, CFG, ph);
  const P = (n: PhaseName) => phaseAt(ph, n);
  const think = P("think"), rule = P("rule"), outro = P("outro"), opts = P("options");
  const total = outro.from + outro.frames;
  const wrong = p.options.map((_, i) => i).filter((i) => i !== p.correct);
  const between = (a: number, z: number) => t >= a && t < z;
  const media = useBrandMedia();
  const withCharacter = p.character !== false && !!media.character;

  // ── measured layout (once, after fonts): rows follow the real card; option/reason/analysis type fills the free space
  const [mRef, m] = useMeasureAll("v54");
  const cardH = m?.card?.h ?? 420;
  const reasons = reasonsOf(p);
  const L = pickRows(cardH, reasons, CFG);
  const font = optionFont(p, L, m);
  const whyFonts = p.options.map((_, i) => reasonFont(i, L, m));
  // rows open room for each reason as it is struck (rows below slide down); compact until then
  const open = p.options.map((_, i) => (reasons[i] ? ease(t, ev.strike[wrong.indexOf(i)] - 2, ev.strike[wrong.indexOf(i)] + 10) : 0));
  const rows = rowTops(L, reasons, open);
  const compactEnd = rowTops(L, reasons, reasons.map(() => 0)).end;
  const fullEnd = rowTops(L, reasons).end;
  const headerTimer = compactEnd + 150 > CFG.rows.bottom;
  const labelTop = fullEnd > CFG.safe.bottom - 10 && t >= opts.from - 4 && t < rule.from;
  const anTop = CFG.safe.top - 24 + (m?.card2?.h ?? cardH) * compactOf(p.question) + 22;
  const anLimit = (withCharacter ? CHAR_SLOT.top - 18 : CFG.safe.bottom - 30) - anTop;
  const anK = CFG.analysis.scales.find((k) => (m?.[`an-${k}`]?.h ?? Infinity) <= anLimit) ?? 1;
  const anH = m?.[`an-${anK}`]?.h;
  const anFit = anH && anH > anLimit + 4 ? anLimit / anH : 1;
  const noPassage = { ...p, question: { ...p.question, passage: undefined, prompt: undefined, _stemSize: stemSizeOf(p.question) } };

  // ── karaoke word timings of the English read-aloud
  type Seg = VoSegment & { role?: string; accent?: string };
  const segs = (p.voiceover?.segments ?? []) as Seg[];
  const segQ = segs.find((sg) => sg.phase === "question" && sg.words?.length && sg.role !== "passage");
  const segP = segs.find((sg) => sg.phase === "question" && sg.words?.length && sg.role === "passage");
  const segA = (p.voiceover?.segments ?? []).find((sg) => sg.phase === "reveal" && sg.words?.length);
  const segL = (p.voiceover?.segments ?? []).find((sg) => sg.phase === "question" && sg.lines?.length);
  const st = (sg?: VoSegment) => (sg ? segmentStart(ph, sg, p.perOption) : 0);
  const spoken: Spoken = {
    q: segQ ? segQ.words!.map((w) => st(segQ) + w) : undefined, qEnd: segQ ? st(segQ) + segQ.frames : undefined,
    p: segP ? segP.words!.map((w) => st(segP) + w) : undefined, pEnd: segP ? st(segP) + segP.frames : undefined,
    a: segA ? segA.words!.map((w) => st(segA) + w) : undefined, aEnd: segA ? st(segA) + segA.frames : undefined,
  };

  const focus = between(think.from, think.from + think.frames) ? Math.min(ease(t, think.from, think.from + 10), 1 - ease(t, think.from + think.frames - 8, think.from + think.frames)) : 0;
  const optsOut = 1 - ease(t, rule.from - 10, rule.from + 2);
  const cardOut = 1 - ease(t, outro.from - 10, outro.from + 2);
  // ONE character slot: opening (until the options) · explanation · end card. Never while the options are up.
  const slot = !withCharacter ? 0
    : t < rule.from ? springT(t, -3, { damping: 16, stiffness: 210, mass: 0.8 }) * (1 - ease(t, opts.from - 8, opts.from))
    : springT(t, rule.from + 10, { damping: 14, stiffness: 170 });
  const listenY = CFG.safe.top + cardH + 50;

  useLayoutAudit(root, !!p.audit && !!m, t);

  return (
    <AbsoluteFill ref={root}>
      <Backdrop t={t} focus={focus} />
      <Wordmark t={t} episodeId={p.episodeId} />
      {between(0, ev.hookExit + 10) ? <Hook p={p} kind={hookKindOf(p, CFG)} t={t} exitAt={ev.hookExit} /> : null}
      {between(ev.questionIn - 4, outro.from + 2) ? (
        <div style={{ opacity: cardOut }}>
          <QuestionCard p={p} t={t} ev={ev} think={think} spoken={spoken} ruleFrom={rule.from} optsAt={opts.from} optsScale={L.cardScale} passageH={m?.passage?.h}
            hideIcon={headerTimer && t >= think.from - 4 && t < think.from + think.frames + 2} />
        </div>
      ) : null}
      {between(opts.from, rule.from + 2) ? (
        <div style={{ opacity: optsOut }}>{p.options.map((_, i) => <OptionRow key={i} p={p} t={t} ev={ev} i={i} k={wrong.indexOf(i)} think={think} L={L} top={rows.tops[i]} font={font} whyFont={whyFonts[i]} />)}</div>
      ) : null}
      <Countdown t={t} think={think} rowsBottom={compactEnd} header={headerTimer} cardScale={L.cardScale} />
      {segL ? <ListenBadge t={t} from={st(segL)} to={Math.min(st(segL) + segL.frames, opts.from - 2)} lines={segL.lines} y={listenY} />
        : spoken.q && spoken.qEnd !== undefined ? <ListenBadge t={t} from={spoken.p?.[0] ?? spoken.q[0]} to={Math.min(spoken.qEnd, opts.from - 2)} accent={segQ?.accent} y={listenY} label={spoken.p ? "استمع للنص والسؤال" : undefined} /> : null}
      <RevealBurst t={t} at={ev.reveal} y={rows.tops[p.correct] + Math.round(L.row * 0.45)} />
      {between(rule.from - 4, outro.from + 2) ? <div style={{ opacity: cardOut }}><Analysis p={p} t={t} ev={ev} rule={rule} top={anTop} k={anK} fit={anFit} /></div> : null}
      <div ref={mRef} aria-hidden data-audit-skip style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 0, overflow: "hidden", visibility: "hidden", pointerEvents: "none" }}>
        <div data-m="card" style={{ position: "absolute", top: 0, left: CFG.safe.cardSide, right: CFG.safe.cardSide, ...CARD_BOX, border: "1.5px solid transparent" }}><CardBody p={p} t={ev.reveal - 2} ev={ev} think={think} spoken={spoken} ruleFrom={rule.from} still /></div>
        <div data-m="card2" style={{ position: "absolute", top: 0, left: CFG.safe.cardSide, right: CFG.safe.cardSide, ...CARD_BOX, border: "1.5px solid transparent" }}><CardBody p={noPassage} t={rule.from + 30} ev={ev} think={think} spoken={spoken} ruleFrom={rule.from} still /></div>
        {CFG.analysis.scales.map((k) => <Analysis key={k} p={p} t={rule.from + rule.frames - 2} ev={ev} rule={rule} top={0} k={k} measure={`an-${k}`} />)}
        <OptionMeasures p={p} />
      </div>
      <Character t={t} show={slot} />
      {t >= outro.from - 2 ? <Outro p={p} t={t} ev={ev} withCharacter={withCharacter} from={outro.from} /> : null}
      {p.sampleLabelAr && (labelTop || !between(think.from, think.from + think.frames)) ? <PracticeLabel text={p.sampleLabelAr} top={labelTop} /> : null}
      <SoundTrack p={p} ph={ph} ev={ev} total={total} outroFrom={outro.from} />
    </AbsoluteFill>
  );
};

export const StepDecodeV54: React.FC<V54Props> = (p) => (
  <BrandProvider id={p.brand ?? "lef-step"}>
    <Surface mode="graphic">
      <Inner {...p} />
    </Surface>
  </BrandProvider>
);
