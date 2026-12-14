import React, { useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import "./fonts";
import { FilmConfig, DataSource } from "./config";
import { Timing, TimingContext, useTiming } from "./timing";
import { CameraContext, Key, applyCamera, cameraAt, project, useCameraKeys } from "./camera";
import { LAYER_SIZE, LAYER_Y } from "./layout";
import { prog, easeOut } from "./anim";
import { arabic, mono, text } from "./fonts";
import { Stage } from "./three/Stage";
import { DataSourceNode } from "./three/DataSourceNode";
import { LightPath, ParticleFlow } from "./three/Streams";
import { Layer } from "./three/Layer";
import { LookContext, lookFor } from "./three/look";
import { Captions } from "./overlays/Captions";
import { EndCard } from "./overlays/EndCard";
import { ConceptNote, Finish } from "./overlays/Finish";
import { Cue, Sound } from "./Sound";
import { Story } from "./story";

/**
 * "Outsmart a competitor" — ~23 s simulation (illustrative):
 * TAWSAM files the competitor's public data → finds their pattern (discount every 4 weeks, then stock-out) →
 * predicts the next move → recommends a move without a price war → expected (simulated) result → TAWSAM.
 */
type V3 = [number, number, number];
export const COMPETITOR_DURATION = 690;

type CT = Timing & { fileIn: number; fileOut: number; chartIn: number; chartOut: number; cardsOut: number; resultIn: number; resultOut: number; flipToYou: number };
const C: CT = {
  duration: COMPETITOR_DURATION,
  sourcesIn: 10,
  sourceStagger: 16,
  labelsOut: 9999,
  pathsDraw: 40,
  flowStart: 50,
  flowEnd: 600,
  coreCharge: 0,
  layerForm: 30,
  layerImpact: 44,
  layerTitle: 9999,
  scan: 215,
  refineStart: 9999,
  cardsIn: 352,
  cardStagger: 18,
  fileIn: 40,
  fileOut: 196,
  chartIn: 205,
  chartOut: 345,
  cardsOut: 520,
  flipToYou: 380,
  resultIn: 528,
  resultOut: 598,
  endStart: 600,
  endTitle: 612,
  endTagline: 628,
};
const C_PORTRAIT: CT = { ...C, narrow: true };

export const competitorSources: DataSource[] = [
  { id: "competitor", labelAr: "المنافس أ", labelEn: "Competitor A", shape: "icosahedron" },
  { id: "you", labelAr: "أنت", labelEn: "Your business", shape: "box" },
];

const nodePos = (i: number, narrow?: boolean): V3 => [(i === 0 ? 1 : -1) * (narrow ? 2.5 : 4.9), 0.55, 0.6];

const CAM: Key[] = [
  { f: 0, pos: [0, 4.4, 18.5], target: [0, 1.2, 0], fov: 30 },
  { f: 300, pos: [-1.6, 4.9, 16.2], target: [0, 1.3, 0], fov: 30 },
  { f: 600, pos: [1.2, 5.2, 15.4], target: [0, 1.5, 0], fov: 30 },
  { f: 690, pos: [0, 6.6, 20], target: [0, 4.6, 0], fov: 30 },
];
const CAM_PORTRAIT: Key[] = CAM.map((k) => ({
  ...k,
  fov: 52,
  target: [k.target[0], k.target[1] + 3.9, k.target[2]],
  pos: [0, 1, 2].map((j) => k.target[j] + (k.pos[j] - k.target[j]) * 0.95 + (j === 1 ? 3.9 : 0)) as V3,
}));

const story: Story = {
  chapters: [
    { num: "01", kickerAr: "محاكاة", titleAr: "اعرف منافسك… قبل أن يتحرك", bodyAr: "يجمع توسام بياناته المنشورة للعموم، ويحفظها بتاريخها.", from: 16, to: 198 },
    { num: "02", kickerAr: "التحليل", titleAr: "يكشف نمطه", bodyAr: "خصم كل ٤ أسابيع… ثم ينفد مخزونه بعده بأيام.", from: 206, to: 346 },
    { num: "03", kickerAr: "التوصية", titleAr: "تتحرك أنت… قبل أن يتحرك", bodyAr: "بدون حرب أسعار.", from: 354, to: 520 },
    { num: "04", kickerAr: "النتيجة المتوقعة", titleAr: "تكسب عملاءه… بدون خصم واحد", bodyAr: "", from: 528, to: 598 },
  ],
  events: [],
  clusters: [],
  pattern: { from: 0, to: 0, textAr: "" },
  kindLabelAr: {} as Story["kindLabelAr"],
};

const FILE_ROWS = ["أسعاره · ١٥ أسبوعًا", "عروضه وخصوماته", "حملاته الإعلانية", "الكلمات التي يستهدفها", "توفّر مخزونه", "تقييمات عملائه"];
const CARDS = [
  { tag: "توقّع", action: "خصم المنافس القادم خلال ٣ أيام", detail: "احتمال مرتفع · بناءً على ٣ دورات سابقة", icon: "alert" as const },
  { tag: "الفرصة", action: "مخزونه سينفد بعد الخصم", detail: "عملاؤه سيبحثون عن بديل", icon: "spark" as const },
  { tag: "التوصية", action: "حملة على كلماته يوم نفاد مخزونه", detail: "بسعرك الحالي · دون حرب أسعار", icon: "check" as const, stamp: "جاهزة للتنفيذ" },
];

const CameraRig: React.FC = () => {
  const frame = useCurrentFrame();
  const keys = useCameraKeys();
  const { camera, size } = useThree();
  applyCamera(camera as THREE.PerspectiveCamera, cameraAt(frame, keys), size.width / size.height);
  return null;
};

const Scene: React.FC<{ config: FilmConfig }> = ({ config }) => {
  const frame = useCurrentFrame();
  const T = useTiming() as CT;
  const c = config.brand.colors;
  const light = config.brand.theme === "light";
  const comp = nodePos(0, T.narrow), you = nodePos(1, T.narrow);
  const under = LAYER_Y - LAYER_SIZE.h / 2;
  // competitor's public data → into the layer; insight → out to you
  const inCurves = useMemo(
    () => [-0.3, 0, 0.3].map((o) => new THREE.CatmullRomCurve3([new THREE.Vector3(comp[0], comp[1] + 0.4, comp[2] + o), new THREE.Vector3(comp[0] * 0.6, 1.9, o * 2), new THREE.Vector3(comp[0] * 0.2, under, o * 2.5)])),
    [comp[0], comp[1], comp[2], under],
  );
  const outCurves = useMemo(
    () => [-0.3, 0, 0.3].map((o) => new THREE.CatmullRomCurve3([new THREE.Vector3(you[0] * 0.2, under, o * 2.5), new THREE.Vector3(you[0] * 0.6, 1.9, o * 2), new THREE.Vector3(you[0], you[1] + 0.4, you[2] + o)])),
    [you[0], you[1], you[2], under],
  );
  const dim = 1 - (light ? 0.55 : 0.7) * prog(frame, T.endStart, T.endStart + 30);
  const look = useMemo(() => lookFor(light, c.background), [light, c.background]);
  const youGlow = prog(frame, T.resultIn, T.resultIn + 30);
  return (
    <LookContext.Provider value={look}>
      <CameraRig />
      <Stage background={c.background} primary={c.primary} raw={c.raw} insight={c.insight} dim={dim} light={light} />
      <DataSourceNode position={comp} shape="icosahedron" color={c.raw} appear={prog(frame, T.sourcesIn, T.sourcesIn + 26, easeOut)} pulse={0} frame={frame} seed={0.4} />
      <DataSourceNode position={you} shape="box" color={c.insight} appear={prog(frame, T.sourcesIn + T.sourceStagger, T.sourcesIn + T.sourceStagger + 26, easeOut)} pulse={0.6 * youGlow * dim} frame={frame} seed={2.1} />
      {inCurves.map((cv, i) => (
        <LightPath key={i} curve={cv} color={c.raw} progress={prog(frame, T.pathsDraw + i * 5, T.pathsDraw + 30 + i * 5)} opacity={0.45 * dim} />
      ))}
      <ParticleFlow curves={inCurves} perCurve={26} frame={frame} start={T.flowStart} end={T.chartOut} travel={44} color={c.raw} size={0.18} intensity={dim} />
      <Layer form={prog(frame, T.layerForm, T.layerForm + 26, easeOut)} edge={prog(frame, T.layerForm + 4, T.layerForm + 34)} grid={prog(frame, T.layerImpact, T.layerImpact + 24)} scan={prog(frame, T.scan, T.scan + 30)} flash={Math.max(0, 1 - Math.abs(frame - T.layerImpact) / 12) ** 2 * 0.5} primary={c.primary} insight={c.insight} />
      {outCurves.map((cv, i) => (
        <LightPath key={i} curve={cv} color={c.insight} progress={prog(frame, T.flipToYou + i * 5, T.flipToYou + 30 + i * 5)} opacity={0.7 * dim} />
      ))}
      <ParticleFlow curves={outCurves} perCurve={26} frame={frame} start={T.flipToYou} end={T.endStart + 20} travel={36} color={c.insight} size={0.2} intensity={dim} seed={70} />
    </LookContext.Provider>
  );
};

const usePortrait = () => {
  const { width, height } = useVideoConfig();
  return height > width;
};

const plateStyle = (light: boolean): React.CSSProperties => ({
  background: light ? "rgba(255,255,255,0.9)" : "linear-gradient(160deg, rgba(255,255,255,0.07), rgba(8,14,26,0.72))",
  backdropFilter: "blur(14px)",
  borderRadius: 10,
  boxShadow: light ? "0 18px 40px rgba(20,22,26,0.12)" : "inset 0 1px 0 rgba(255,255,255,0.14)",
  direction: "rtl",
});

const NodeLabels: React.FC<{ config: FilmConfig }> = ({ config }) => {
  const frame = useCurrentFrame();
  const T = useTiming() as CT;
  const keys = useCameraKeys();
  const { width, height } = useVideoConfig();
  const out = 1 - prog(frame, T.endStart - 10, T.endStart + 10);
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {config.sources.map((s, i) => {
        const p = nodePos(i, T.narrow);
        const pr = project([p[0], p[1] - 0.95, p[2]], frame, width, height, keys);
        const o = prog(frame, T.sourcesIn + i * T.sourceStagger + 10, T.sourcesIn + i * T.sourceStagger + 30, easeOut) * out;
        return (
          <div key={s.id} style={{ position: "absolute", left: pr.x, top: pr.y, transform: "translate(-50%,0)", opacity: o, textAlign: "center", whiteSpace: "nowrap", color: i === 1 ? config.brand.colors.insight : config.brand.colors.text }}>
            <div style={{ fontFamily: arabic, fontSize: 28, fontWeight: 500, textShadow: "0 0 18px rgba(0,0,0,0.9)" }}>{s.labelAr}</div>
            <div style={{ fontFamily: mono, fontSize: 12, letterSpacing: 3, opacity: 0.6, textTransform: "uppercase" }}>{s.labelEn}</div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

/** the competitor file filling up, row by row */
const FilePanel: React.FC<{ config: FilmConfig }> = ({ config }) => {
  const frame = useCurrentFrame();
  const T = useTiming() as CT;
  const portrait = usePortrait();
  const c = config.brand.colors;
  const light = config.brand.theme === "light";
  const amber = light ? "#8A5A00" : c.insight;
  const a = prog(frame, T.fileIn, T.fileIn + 20, easeOut) * (1 - prog(frame, T.fileOut - 14, T.fileOut));
  if (a <= 0) return null;
  const W = portrait ? 760 : 620;
  return (
    <div style={{ position: "absolute", ...(portrait ? { left: (1080 - W) / 2, top: 520 } : { left: (1920 - W) / 2, bottom: 110 }), width: W, padding: portrait ? "26px 32px" : "20px 26px", opacity: a, transform: `translateY(${(1 - a) * 14}px)`, ...plateStyle(light), color: c.text }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div style={{ fontFamily: arabic, fontSize: portrait ? 32 : 25, fontWeight: 500 }}>ملف المنافس أ</div>
        <div style={{ fontFamily: text, fontSize: portrait ? 17 : 14, color: "#0B0C0F", background: c.insight, padding: "2px 12px" }}>بيانات منشورة للعموم</div>
      </div>
      {FILE_ROWS.map((r, i) => {
        const t = prog(frame, T.fileIn + 18 + i * 14, T.fileIn + 30 + i * 14, easeOut);
        return (
          <div key={r} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: portrait ? 14 : 10, opacity: 0.25 + 0.75 * t, fontFamily: text, fontSize: portrait ? 26 : 19 }}>
            <span>{r}</span>
            <span style={{ color: amber, fontFamily: mono, fontSize: portrait ? 18 : 14, letterSpacing: 2 }}>{t > 0.5 ? "✓ محفوظ" : "…"}</span>
          </div>
        );
      })}
      <div style={{ fontFamily: text, fontSize: portrait ? 18 : 14, opacity: 0.6, marginTop: portrait ? 16 : 12 }}>مثال توضيحي · مؤرَّخ ومحفوظ</div>
    </div>
  );
};

/** competitor price over 15 weeks: discount every 4 weeks, stock-out a few days later, next discount forecast */
const ChartPanel: React.FC<{ config: FilmConfig }> = ({ config }) => {
  const frame = useCurrentFrame();
  const T = useTiming() as CT;
  const portrait = usePortrait();
  const c = config.brand.colors;
  const light = config.brand.theme === "light";
  const amber = light ? "#8A5A00" : c.insight;
  const a = prog(frame, T.chartIn, T.chartIn + 18, easeOut) * (1 - prog(frame, T.chartOut - 14, T.chartOut));
  if (a <= 0) return null;
  const W = portrait ? 940 : 980, H = portrait ? 330 : 250;
  const weeks = 16;
  const dips = [3, 7, 11];
  const price = (w: number) => (dips.includes(w) ? 0.35 : 0.78 + 0.04 * Math.sin(w * 1.7));
  const x = (w: number) => 30 + (w / (weeks - 1)) * (W - 90);
  const y = (v: number) => H - 50 - v * (H - 90);
  const known = Array.from({ length: 13 }, (_, w) => `${x(w)},${y(price(w))}`).join(" ");
  const fc = [12, 13, 14, 15].map((w) => `${x(w)},${y(w === 15 ? 0.35 : price(w))}`).join(" ");
  const draw = prog(frame, T.chartIn + 8, T.chartIn + 48);
  const pat = prog(frame, T.chartIn + 56, T.chartIn + 72, easeOut);
  const fcA = prog(frame, T.chartIn + 80, T.chartIn + 98);
  const len = 2400;
  return (
    <div style={{ position: "absolute", left: (portrait ? 1080 : 1920) / 2 - W / 2, ...(portrait ? { top: 560 } : { bottom: 110 }), width: W, opacity: a, transform: `translateY(${(1 - a) * 14}px)`, ...plateStyle(light), color: c.text, padding: "16px 0 10px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", padding: "0 28px", fontFamily: text, fontSize: portrait ? 24 : 18 }}>
        <span>سعر المنتج الأبرز للمنافس أ</span>
        <span style={{ opacity: 0.6, fontSize: portrait ? 18 : 14 }}>مثال توضيحي · ١٥ أسبوعًا</span>
      </div>
      <svg width={W} height={H} style={{ direction: "ltr", display: "block" }}>
        <polyline points={known} fill="none" stroke={c.text} strokeOpacity={0.75} strokeWidth={3} strokeDasharray={len} strokeDashoffset={len * (1 - draw)} strokeLinejoin="round" />
        <polyline points={fc} fill="none" stroke={c.insight} strokeWidth={3} strokeDasharray="8 8" opacity={fcA} />
        {dips.map((w, i) => (
          <g key={w} opacity={pat}>
            <circle cx={x(w)} cy={y(0.35)} r={9} fill="none" stroke={c.insight} strokeWidth={2.5} />
            <text x={x(w)} y={y(0.35) + 32} fill={amber} fontSize={portrait ? 18 : 14} textAnchor="middle" fontFamily={text}>خصم</text>
            <rect x={x(w + 0.7) - 8} y={y(0.92) - 8} width={16} height={16} fill="#C8473D" opacity={0.9} transform={`rotate(45 ${x(w + 0.7)} ${y(0.92)})`} />
            {i === 0 && <text x={x(w + 0.7)} y={y(0.92) - 16} fill="#FF7A6B" fontSize={portrait ? 17 : 13} textAnchor="middle" fontFamily={text}>نفاد مخزونه</text>}
          </g>
        ))}
        <g opacity={fcA}>
          <circle cx={x(15)} cy={y(0.35)} r={12} fill={c.insight} opacity={0.25 + 0.2 * Math.sin(frame / 4)} />
          <circle cx={x(15)} cy={y(0.35)} r={8} fill={c.insight} />
          <text x={x(15) - 4} y={y(0.35) + 34} fill={amber} fontSize={portrait ? 19 : 15} textAnchor="end" fontFamily={text} fontWeight={600}>الخصم القادم؟</text>
        </g>
      </svg>
      <div style={{ padding: "0 28px", fontFamily: text, fontSize: portrait ? 23 : 18, color: amber, opacity: pat }}>● نمط مكتشف: بعد كل خصم… ينفد مخزونه خلال أيام</div>
    </div>
  );
};

const Icon: React.FC<{ kind: "alert" | "spark" | "check"; color: string; t: number }> = ({ kind, color, t }) => (
  <svg width={44} height={44} style={{ flexShrink: 0 }}>
    <circle cx={22} cy={22} r={19} fill="none" stroke={color} strokeWidth={2} strokeDasharray={120} strokeDashoffset={120 * (1 - prog(t, 6, 30))} />
    {kind === "check" && <path d="M13 23 l6 6 l12 -13" fill="none" stroke={color} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={30} strokeDashoffset={30 * (1 - prog(t, 22, 40))} />}
    {kind === "alert" && (
      <g opacity={prog(t, 22, 40)}>
        <path d="M22 12 v13" stroke={color} strokeWidth={3.2} strokeLinecap="round" />
        <circle cx={22} cy={31} r={2.2} fill={color} />
      </g>
    )}
    {kind === "spark" && <path d="M22 31 v-17 M15 20 l7 -7 l7 7" fill="none" stroke={color} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={40} strokeDashoffset={40 * (1 - prog(t, 22, 40))} />}
  </svg>
);

const CardsPanel: React.FC<{ config: FilmConfig }> = ({ config }) => {
  const frame = useCurrentFrame();
  const T = useTiming() as CT;
  const portrait = usePortrait();
  const c = config.brand.colors;
  const light = config.brand.theme === "light";
  const amber = light ? "#8A5A00" : c.insight;
  const out = 1 - prog(frame, T.cardsOut - 14, T.cardsOut);
  if (frame < T.cardsIn || out <= 0) return null;
  const W = portrait ? 860 : 520;
  return (
    <div style={{ position: "absolute", left: 0, right: 0, ...(portrait ? { top: 470 } : { bottom: 110 }), display: "flex", flexDirection: portrait ? "column" : "row", alignItems: "center", justifyContent: "center", gap: portrait ? 26 : 26, direction: "rtl" }}>
      {CARDS.map((k, i) => {
        const s = T.cardsIn + i * T.cardStagger;
        const a = prog(frame, s, s + 18, easeOut) * out;
        const t = frame - s;
        return (
          <div key={i} style={{ width: W, minHeight: portrait ? 200 : 178, boxSizing: "border-box", padding: portrait ? "22px 30px" : "18px 24px", position: "relative", opacity: a, transform: `translateY(${(1 - a) * 18}px)`, filter: `blur(${(1 - a) * 6}px)`, ...plateStyle(light), borderTop: `3px solid ${i === 2 ? c.insight : `${c.text}30`}`, color: c.text }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div style={{ fontFamily: arabic, fontSize: portrait ? 30 : 24, fontWeight: 500 }}>{k.tag}</div>
              <div style={{ fontFamily: text, fontSize: portrait ? 16 : 13, color: "#0B0C0F", background: c.insight, padding: "2px 12px 2px 16px", clipPath: "polygon(0 0,100% 0,100% 100%,8px 100%,0 calc(100% - 10px))" }}>مثال توضيحي</div>
            </div>
            <div style={{ display: "flex", gap: 14, alignItems: "center", marginTop: 14 }}>
              <Icon kind={k.icon} color={c.insight} t={t} />
              <div>
                <div style={{ fontFamily: text, fontSize: portrait ? 29 : 23, fontWeight: 500, lineHeight: 1.35, opacity: prog(t, 8, 22) }}>{k.action}</div>
                <div style={{ fontFamily: text, fontSize: portrait ? 22 : 17, color: amber, marginTop: 4, opacity: prog(t, 14, 30) }}>{k.detail}</div>
              </div>
            </div>
            {k.stamp && (
              <div style={{ marginTop: 14, display: "inline-block", fontFamily: text, fontSize: portrait ? 21 : 17, fontWeight: 600, color: "#0B0C0F", background: c.insight, padding: "4px 16px 4px 20px", clipPath: "polygon(0 0,100% 0,100% 100%,10px 100%,0 calc(100% - 12px))", opacity: prog(t, 46, 54), transform: `scale(${1.25 - 0.25 * prog(t, 46, 56, easeOut)})`, transformOrigin: "100% 100%" }}>✓ {k.stamp}</div>
            )}
          </div>
        );
      })}
    </div>
  );
};

/** expected share of demand shifting — simulated, no numbers */
const ResultPanel: React.FC<{ config: FilmConfig }> = ({ config }) => {
  const frame = useCurrentFrame();
  const T = useTiming() as CT;
  const portrait = usePortrait();
  const c = config.brand.colors;
  const light = config.brand.theme === "light";
  const a = prog(frame, T.resultIn, T.resultIn + 16, easeOut) * (1 - prog(frame, T.resultOut - 10, T.resultOut + 4));
  if (a <= 0) return null;
  const share = 0.42 + 0.2 * prog(frame, T.resultIn + 14, T.resultIn + 50, easeOut);
  const W = portrait ? 900 : 900;
  return (
    <div style={{ position: "absolute", left: (portrait ? 1080 : 1920) / 2 - W / 2, ...(portrait ? { top: 640 } : { bottom: 150 }), width: W, opacity: a, ...plateStyle(light), padding: portrait ? "26px 34px" : "20px 28px", color: c.text }}>
      <div style={{ display: "flex", justifyContent: "space-between", fontFamily: text, fontSize: portrait ? 26 : 20 }}>
        <span>الطلب على المنتج</span>
        <span style={{ opacity: 0.6, fontSize: portrait ? 19 : 15 }}>نتيجة متوقعة · محاكاة توضيحية</span>
      </div>
      <div style={{ display: "flex", height: portrait ? 58 : 46, marginTop: 16, borderRadius: 6, overflow: "hidden", direction: "rtl" }}>
        <div style={{ width: `${share * 100}%`, background: `linear-gradient(270deg, ${c.insight}, ${c.insight}aa)`, display: "flex", alignItems: "center", paddingInlineStart: 18, fontFamily: arabic, fontSize: portrait ? 26 : 21, color: "#0B0C0F", fontWeight: 600 }}>أنت</div>
        <div style={{ flex: 1, background: `${c.text}22`, display: "flex", alignItems: "center", justifyContent: "flex-end", paddingInlineEnd: 18, fontFamily: arabic, fontSize: portrait ? 24 : 19 }}>المنافس أ</div>
      </div>
    </div>
  );
};

const cues: Cue[] = [
  ...FILE_ROWS.map((_, i) => ({ at: C.fileIn + 20 + i * 14, file: "tick", volume: 0.18, frames: 15 })),
  { at: C.chartIn + 6, file: "data", volume: 0.1, frames: 60 },
  { at: C.chartIn + 56, file: "chime6", volume: 0.14, frames: 60 },
  { at: C.chartIn + 82, file: "tick", volume: 0.3, frames: 15 },
  ...CARDS.map((_, i) => ({ at: C.cardsIn + i * C.cardStagger + 6, file: "tick", volume: 0.26, frames: 15 })),
  { at: C.cardsIn + 2 * C.cardStagger + 46, file: "impact", volume: 0.34, frames: 60 },
  { at: C.resultIn - 20, file: "swell", volume: 0.24, frames: 30 },
  { at: C.resultIn + 14, file: "chime3", volume: 0.16, frames: 66 },
];

export const CompetitorFilm: React.FC<FilmConfig> = (config) => {
  const { width, height } = useVideoConfig();
  const portrait = height > width;
  const timing = portrait ? C_PORTRAIT : C;
  const keys = portrait ? CAM_PORTRAIT : CAM;
  const c = config.brand.colors;
  return (
    <TimingContext.Provider value={timing}>
      <CameraContext.Provider value={keys}>
        <AbsoluteFill style={{ backgroundColor: c.background }}>
          <ThreeCanvas width={width} height={height} dpr={1} gl={{ antialias: true, powerPreference: "high-performance" }}>
            <TimingContext.Provider value={timing}>
              <CameraContext.Provider value={keys}>
                <Scene config={config} />
              </CameraContext.Provider>
            </TimingContext.Provider>
          </ThreeCanvas>
          <NodeLabels config={config} />
          <FilePanel config={config} />
          <ChartPanel config={config} />
          <CardsPanel config={config} />
          <ResultPanel config={config} />
          <Captions config={config} story={story} />
          <EndCard config={config} />
          <Finish light={config.brand.theme === "light"} background={c.background} />
          <ConceptNote config={config} />
          <Sound config={config} extra={cues} bed="bed-long" />
        </AbsoluteFill>
      </CameraContext.Provider>
    </TimingContext.Provider>
  );
};
