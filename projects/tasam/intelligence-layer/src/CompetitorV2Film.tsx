import React, { useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import "./fonts";
import { FilmConfig } from "./config";
import { Timing, TimingContext, useTiming } from "./timing";
import { CameraContext, Key, applyCamera, cameraAt, project, useCameraKeys } from "./camera";
import { LAYER_SIZE, LAYER_Y } from "./layout";
import { prog, easeOut } from "./anim";
import { arabic, text } from "./fonts";
import { Stage } from "./three/Stage";
import { DataSourceNode } from "./three/DataSourceNode";
import { LightPath, ParticleFlow } from "./three/Streams";
import { Layer } from "./three/Layer";
import { Glow } from "./three/Glow";
import { LookContext, lookFor } from "./three/look";
import { Captions } from "./overlays/Captions";
import { EndCard } from "./overlays/EndCard";
import { ConceptNote, Finish } from "./overlays/Finish";
import { Cue, Sound } from "./Sound";
import { Story } from "./story";

/**
 * TAWSAM — Competitor Intelligence, V2 (23 s, 1920×1080).
 * Beats: Hook (0–3 s) → Collection (3–6) → Pattern & foresight (6–11) → Executive decision (11–17)
 *        → Business impact (17–20) → Brand reveal (20–23).
 * The glass layer is the TAWSAM engine; a stage strip under it reads
 * incoming data → analysis → foresight → executive recommendation, lighting up as the film advances.
 * Gold is reserved for outputs of executive value. All data is illustrative; no results are claimed.
 */
type V3 = [number, number, number];
export const COMPETITOR_V2_DURATION = 690;

export type VT = Timing & {
  collectIn: number;
  chipStagger: number;
  chartIn: number;
  chartOut: number;
  stages: [number, number, number, number];
  decideIn: number;
  stepStagger: number;
  decideOut: number;
  toYou: number;
  impactIn: number;
  impactOut: number;
};
export const V: VT = {
  duration: COMPETITOR_V2_DURATION,
  sourcesIn: 4,
  sourceStagger: 8,
  labelsOut: 9999,
  pathsDraw: 22,
  flowStart: 96,
  flowEnd: 330,
  coreCharge: 0,
  layerForm: 8,
  layerImpact: 22,
  layerTitle: 9999,
  scan: 248,
  refineStart: 9999,
  cardsIn: 9999,
  cardStagger: 0,
  collectIn: 98,
  chipStagger: 14,
  chartIn: 186,
  chartOut: 330,
  stages: [96, 186, 262, 338],
  decideIn: 340,
  stepStagger: 34,
  decideOut: 510,
  toYou: 412,
  impactIn: 516,
  impactOut: 598,
  endStart: 600,
  endTitle: 612,
  endTagline: 630,
};

/** two copy decks: formal executive (investors, CEOs) and short Saudi marketing */
export type CopyVariant = "exec" | "saudi" | "price" | "priceSaif";
export type Deck = {
  chapters: { kickerAr: string; titleAr: string }[];
  chips: string[];
  stages: string[];
  chartTitle: string;
  pattern: string;
  forecast: string;
  steps: { tag: string; action: string; detail: string }[];
  stamp: string;
  impactLabel: string;
  impact: string[];
  you: string;
  rival: string;
  /** price-watch variant: pages shown in turn on the analysis panel, replacing the trend chart */
  pages?: Page[];
};
export type Page =
  | { kind: "grid"; title: string; channels: string[]; products: { name: string; agreed: number; prices: number[] }[]; note: string }
  | { kind: "offers"; title: string; rows: { who: string; what: string; until: string; hot?: boolean }[]; note: string };

/** push every beat at or after `from` later by `d` frames (for variants that need a longer analysis beat) */
export const shiftTiming = (t: VT, from: number, d: number): VT => {
  const f = (v: unknown): unknown => (Array.isArray(v) ? v.map(f) : typeof v === "number" && v >= from && v < 9999 ? v + d : v);
  const o = Object.fromEntries(Object.entries(t).map(([k, v]) => [k, k === "duration" ? (v as number) + d : f(v)]));
  return o as unknown as VT;
};

export const DECKS: Record<CopyVariant, Deck> = {
  priceSaif: undefined as unknown as Deck,
  exec: {
    chapters: [
      { kickerAr: "ذكاء تنافسي", titleAr: "اعرف منافسك… قبل أن يتحرك." },
      { kickerAr: "الرصد", titleAr: "يرصد تحركات السوق." },
      { kickerAr: "التحليل والاستشراف", titleAr: "يكتشف النمط… ويستشرف الخطوة القادمة." },
      { kickerAr: "القرار التنفيذي", titleAr: "تحرّك قبل منافسك." },
      { kickerAr: "الأثر", titleAr: "قرارات أذكى. تنافس أقوى." },
    ],
    chips: ["خفض سعر", "عرض جديد", "حملة إعلانية", "كلمة مفتاحية جديدة", "نفاد مخزون"],
    stages: ["بيانات واردة", "تحليل", "استشراف", "توصية تنفيذية"],
    chartTitle: "سعر المنتج الأبرز لدى المنافس",
    pattern: "نمط متكرر: بعد كل خصم… ينفد مخزونه خلال أيام",
    forecast: "الخطوة المتوقعة",
    steps: [
      { tag: "التوقع", action: "خصم مرتقب خلال ٣ أيام", detail: "استنادًا إلى ثلاث دورات سابقة" },
      { tag: "الفرصة", action: "نفاد مخزونه بعد الخصم", detail: "عملاؤه سيبحثون عن بديل" },
      { tag: "التوصية التنفيذية", action: "حملة قيمة على كلماته عند نفاد مخزونه", detail: "منافسة دون خفض السعر" },
    ],
    stamp: "جاهزة للتنفيذ",
    impactLabel: "القيمة المحتملة",
    impact: ["استباق تحركات المنافس", "حماية هامش الربح", "قرارات مبنية على البيانات"],
    you: "منشأتك",
    rival: "المنافس",
  },
  saudi: {
    chapters: [
      { kickerAr: "ذكاء تنافسي", titleAr: "اعرف منافسك… قبل لا يتحرك." },
      { kickerAr: "الرصد", titleAr: "يتابع تحركات السوق." },
      { kickerAr: "التحليل والاستشراف", titleAr: "يلقط النمط… ويتوقع خطوته الجاية." },
      { kickerAr: "القرار", titleAr: "تحرّك قبله." },
      { kickerAr: "الأثر", titleAr: "قرار أذكى… ومنافسة أقوى." },
    ],
    chips: ["نزّل سعره", "عرض جديد", "حملة إعلانية", "كلمة بحث جديدة", "خلص مخزونه"],
    stages: ["بيانات داخلة", "تحليل", "توقّع", "توصية"],
    chartTitle: "سعر منتجه الأبرز",
    pattern: "النمط: كل ما نزّل سعره… خلص مخزونه بعدها بأيام",
    forecast: "خطوته الجاية",
    steps: [
      { tag: "التوقع", action: "خصم جاي خلال ٣ أيام", detail: "نفس اللي صار ٣ مرات قبل" },
      { tag: "الفرصة", action: "مخزونه بيخلص بعده", detail: "عملاؤه بيدوّرون بديل" },
      { tag: "التوصية", action: "حملة على كلماته يوم يخلص مخزونه", detail: "بدون ما تنزّل سعرك" },
    ],
    stamp: "جاهزة للتنفيذ",
    impactLabel: "وش تكسب",
    impact: ["تسبق منافسك بخطوة", "تحافظ على ربحك", "قرارك مبني على بيانات"],
    you: "منشأتك",
    rival: "المنافس",
  },
  price: {
    chapters: [
      { kickerAr: "مثال حي · الأسعار والعروض", titleAr: "منتجاتك نفسها… أرخص عند غيرك؟" },
      { kickerAr: "الرصد", titleAr: "يتابع المواقع والتطبيقات… كل ساعة." },
      { kickerAr: "التحليل", titleAr: "يكشف فرق الأسعار… ويرصد عروضهم الحالية." },
      { kickerAr: "القرار", titleAr: "تنبيه فوري… وعرض مضاد جاهز." },
      { kickerAr: "الأثر", titleAr: "سعر واحد… وربح محفوظ." },
    ],
    chips: ["قلاية · أمازون ٢٨٩", "ثلاجة · نون ٢٢٩٩", "عرض إكسترا ١٥٪", "قهوة · نون ٥٢٩", "غسالة · ترينديول"],
    stages: ["أسعار المنصات", "مقارنة", "عروض المنافسين", "توصية"],
    chartTitle: "",
    pattern: "",
    forecast: "",
    steps: [
      { tag: "التنبيه", action: "٥ أسعار أقل في المواقع والتطبيقات", detail: "أعلى فرق: ثلاجة في تطبيق نون" },
      { tag: "عرض منافس", action: "إكسترا: ١٥٪ على الثلاجات", detail: "رُصد اليوم · ينتهي الخميس" },
      { tag: "التوصية", action: "عرض الثلاجات: توصيل وتركيب مجاني", detail: "قبل الخميس · بدون كسر سعرك" },
    ],
    stamp: "جاهزة للتنفيذ",
    impactLabel: "وش تكسب",
    impact: ["سعر موحّد في كل المنصات", "ترد على عروضهم في وقتها", "بدون متابعة يدوية"],
    you: "متجرك",
    rival: "المنصات",
    pages: [
      {
        kind: "grid",
        title: "المواقع · السعر اليوم",
        channels: ["موقعك", "إكسترا", "أمازون", "نون"],
        products: [
          { name: "قلاية هوائية", agreed: 299, prices: [299, 299, 289, 299] },
          { name: "ماكينة قهوة", agreed: 549, prices: [549, 549, 549, 529] },
          { name: "مكنسة روبوت", agreed: 899, prices: [899, 899, 899, 899] },
        ],
        note: "فرقان تحت السعر المتفق · أمازون يتكرر كل نهاية أسبوع",
      },
      {
        kind: "grid",
        title: "التطبيقات · السعر اليوم",
        channels: ["تطبيقك", "إكسترا", "أمازون", "نون", "ترينديول"],
        products: [
          { name: "ثلاجة ١٨ قدم", agreed: 2499, prices: [2499, 2499, 2499, 2299, 2499] },
          { name: "غسالة ٩ كجم", agreed: 1899, prices: [1899, 1899, 1849, 1899, 1749] },
          { name: "تلفزيون ٥٥ بوصة", agreed: 1999, prices: [1999, 1999, 1999, 1999, 1999] },
        ],
        note: "٣ فروق في التطبيقات · أكبرها ثلاجة في نون (٢٠٠ ر.س)",
      },
      {
        kind: "offers",
        title: "العروض الحالية عند المنافسين",
        rows: [
          { who: "إكسترا", what: "خصم ١٥٪ على الثلاجات + توصيل مجاني", until: "ينتهي الخميس", hot: true },
          { who: "نون", what: "كوبون ١٠٪ على الأجهزة الكبيرة", until: "ينتهي السبت" },
          { who: "أمازون", what: "تقسيط بدون فوائد على الثلاجات", until: "مستمر" },
          { who: "ترينديول", what: "شحن مجاني على الأجهزة المنزلية", until: "مستمر" },
        ],
        note: "الأهم الآن: عرض إكسترا على الثلاجات",
      },
    ],
  },
};

/** the price-watch example personalised for one client: their name replaces "your store" */
const forClient = (d: Deck, name: string): Deck => ({
  ...d,
  you: name,
  pages: d.pages?.map((pg) => (pg.kind === "grid" ? { ...pg, channels: [name, ...pg.channels.slice(1)] } : pg)),
});
DECKS.priceSaif = forClient(DECKS.price, "السيف جاليري");

export const NODE: Record<"rival" | "you", V3> = { rival: [4.9, 0.55, 0.6], you: [-4.9, 0.55, 0.6] };
const UNDER = LAYER_Y - LAYER_SIZE.h / 2;
export const inCurve = (o: number, N: Record<"rival" | "you", V3> = NODE) =>
  new THREE.CatmullRomCurve3([new THREE.Vector3(N.rival[0], N.rival[1] + 0.4, N.rival[2] + o), new THREE.Vector3(N.rival[0] * 0.6, 1.9, o * 2), new THREE.Vector3(N.rival[0] * 0.2, UNDER, o * 2.5)]);
export const outCurve = (o: number, N: Record<"rival" | "you", V3> = NODE) =>
  new THREE.CatmullRomCurve3([new THREE.Vector3(N.you[0] * 0.2, UNDER, o * 2.5), new THREE.Vector3(N.you[0] * 0.6, 1.9, o * 2), new THREE.Vector3(N.you[0], N.you[1] + 0.4, N.you[2] + o)]);
export const CHIP_CURVE = inCurve(0);

/** one slow, continuous move: a wide establishing view that drifts closer, then cranes up for the reveal */
const CAM: Key[] = [
  { f: 0, pos: [0, 5.0, 19.5], target: [0, 1.25, 0], fov: 30 },
  { f: 180, pos: [1.4, 4.8, 17.2], target: [0.3, 1.25, 0], fov: 30 },
  { f: 340, pos: [-1.2, 5.1, 16.6], target: [0, 1.3, 0], fov: 30 },
  { f: 520, pos: [0.6, 5.3, 16.2], target: [0, 1.4, 0], fov: 30 },
  { f: 600, pos: [0, 5.8, 17.4], target: [0, 2.2, 0], fov: 30 },
  { f: 690, pos: [0, 7.2, 20.5], target: [0, 4.8, 0], fov: 30 },
];

const CameraRig: React.FC = () => {
  const frame = useCurrentFrame();
  const keys = useCameraKeys();
  const { camera, size } = useThree();
  applyCamera(camera as THREE.PerspectiveCamera, cameraAt(frame, keys), size.width / size.height);
  return null;
};

const Engine: React.FC<{ config: FilmConfig }> = ({ config }) => {
  const frame = useCurrentFrame();
  const T = useTiming() as VT;
  const c = config.brand.colors;
  const light = config.brand.theme === "light";
  const ins = useMemo(() => [-0.3, 0, 0.3].map((o) => inCurve(o)), []);
  const outs = useMemo(() => [-0.3, 0, 0.3].map((o) => outCurve(o)), []);
  const dim = 1 - (light ? 0.55 : 0.72) * prog(frame, T.endStart, T.endStart + 34);
  const look = useMemo(() => lookFor(light, c.background), [light, c.background]);
  // each data chip landing gives the engine a soft pulse; the recommendation gives a stronger one
  const landings = [0, 1, 2, 3, 4].map((i) => T.collectIn + i * T.chipStagger + 40);
  const pulse = Math.max(0, ...landings.map((l) => 1 - Math.abs(frame - l) / 8)) * 0.35;
  const decide = T.decideIn + 2 * T.stepStagger + 8;
  const flash = Math.max(pulse, Math.max(0, 1 - Math.abs(frame - decide) / 12) ** 2 * 0.8, Math.max(0, 1 - Math.abs(frame - T.layerImpact) / 12) ** 2 * 0.5);
  const youGlow = prog(frame, T.impactIn, T.impactIn + 24);
  return (
    <LookContext.Provider value={look}>
      <CameraRig />
      <Stage background={c.background} primary={c.primary} raw={c.raw} insight={c.insight} dim={dim} light={light} />
      <DataSourceNode position={NODE.rival} shape="icosahedron" color={c.raw} appear={prog(frame, T.sourcesIn, T.sourcesIn + 26, easeOut)} pulse={0} frame={frame} seed={0.4} />
      <DataSourceNode position={NODE.you} shape="box" color={c.insight} appear={prog(frame, T.sourcesIn + T.sourceStagger, T.sourcesIn + T.sourceStagger + 26, easeOut)} pulse={0.7 * youGlow * dim} frame={frame} seed={2.1} />
      {ins.map((cv, i) => (
        <LightPath key={i} curve={cv} color={c.raw} progress={prog(frame, T.pathsDraw + i * 5, T.pathsDraw + 34 + i * 5)} opacity={0.4 * dim * (1 - 0.5 * prog(frame, T.chartOut, T.chartOut + 30))} />
      ))}
      <ParticleFlow curves={ins} perCurve={22} frame={frame} start={T.flowStart} end={T.flowEnd} travel={44} color={c.raw} size={0.17} intensity={dim} />
      <Layer
        form={prog(frame, T.layerForm, T.layerForm + 26, easeOut)}
        edge={prog(frame, T.layerForm + 4, T.layerForm + 34)}
        grid={prog(frame, T.layerImpact, T.layerImpact + 24)}
        scan={prog(frame, T.scan, T.scan + 30)}
        flash={flash}
        primary={c.primary}
        insight={c.insight}
      />
      {/* the engine warms to gold once it is producing executive output */}
      <Glow position={[0, LAYER_Y + 0.1, 0]} color={c.insight} size={6} opacity={0.18 * prog(frame, T.stages[3], T.stages[3] + 30) * dim} />
      {outs.map((cv, i) => (
        <LightPath key={i} curve={cv} color={c.insight} progress={prog(frame, T.toYou + i * 5, T.toYou + 30 + i * 5)} opacity={0.75 * dim} />
      ))}
      <ParticleFlow curves={outs} perCurve={24} frame={frame} start={T.toYou} end={T.endStart + 20} travel={36} color={c.insight} size={0.2} intensity={dim} seed={70} />
    </LookContext.Provider>
  );
};

export const plate = (light: boolean): React.CSSProperties => ({
  background: light ? "rgba(255,255,255,0.92)" : "linear-gradient(160deg, rgba(255,255,255,0.08), rgba(8,12,20,0.82))",
  backdropFilter: "blur(14px)",
  borderRadius: 10,
  boxShadow: light ? "0 18px 40px rgba(20,22,26,0.12)" : "inset 0 1px 0 rgba(255,255,255,0.14), 0 20px 50px rgba(0,0,0,0.35)",
  direction: "rtl",
});

export type OverlayProps = { config: FilmConfig; deck: Deck };

/** node names: short, Arabic only */
export const NodeLabels: React.FC<OverlayProps & { node?: Record<"rival" | "you", V3> }> = ({ config, deck, node = NODE }) => {
  const frame = useCurrentFrame();
  const T = useTiming() as VT;
  const keys = useCameraKeys();
  const { width, height } = useVideoConfig();
  const out = 1 - prog(frame, T.endStart - 10, T.endStart + 10);
  const c = config.brand.colors;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {(["rival", "you"] as const).map((k, i) => {
        const p = node[k];
        const pr = project([p[0], p[1] - 0.8, p[2]], frame, width, height, keys);
        const o = prog(frame, T.sourcesIn + i * T.sourceStagger + 12, T.sourcesIn + i * T.sourceStagger + 32, easeOut) * out;
        return (
          <div key={k} style={{ position: "absolute", left: pr.x, top: pr.y, transform: "translate(-50%,0)", opacity: o, whiteSpace: "nowrap", fontFamily: arabic, fontSize: 32, fontWeight: 500, color: k === "you" ? c.insight : c.text, textShadow: "0 0 20px rgba(0,0,0,0.9)" }}>
            {k === "you" ? deck.you : deck.rival}
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

/** what the engine does, read as a pipeline under the layer; the current stage lights up (gold = executive output) */
export const EngineStrip: React.FC<OverlayProps> = ({ config, deck }) => {
  const frame = useCurrentFrame();
  const T = useTiming() as VT;
  const keys = useCameraKeys();
  const { width, height } = useVideoConfig();
  const c = config.brand.colors;
  const light = config.brand.theme === "light";
  const o = prog(frame, 26, 50, easeOut) * (1 - prog(frame, T.endStart - 12, T.endStart + 6));
  if (o <= 0) return null;
  const pr = project([0, LAYER_Y - 0.1, LAYER_SIZE.d / 2], frame, width, height, keys);
  const active = T.stages.reduce((a, s, i) => (frame >= s ? i : a), -1);
  return (
    <div style={{ position: "absolute", left: pr.x, top: pr.y + 22, transform: "translate(-50%, 0)", opacity: o, display: "flex", alignItems: "center", gap: 12, direction: "rtl", whiteSpace: "nowrap" }}>
      <div style={{ fontFamily: arabic, fontSize: 23, fontWeight: 500, color: c.text, opacity: 0.9, marginInlineEnd: 6 }}>محرك توسام</div>
      {deck.stages.map((s, i) => {
        const on = prog(frame, T.stages[i], T.stages[i] + 14);
        const isActive = active === i;
        const gold = i === 3;
        const col = gold ? (light ? "#8A5A00" : c.insight) : c.text;
        return (
          <React.Fragment key={s}>
            {i > 0 && <div style={{ width: 22, height: 1.5, background: on > 0 ? c.insight : `${c.text}40`, opacity: 0.4 + 0.6 * on }} />}
            <div
              style={{
                fontFamily: text,
                fontSize: 22,
                fontWeight: isActive ? 600 : 400,
                color: col,
                opacity: 0.38 + 0.62 * on * (isActive ? 1 : 0.75),
                padding: "5px 14px",
                borderRadius: 4,
                background: isActive ? (light ? "rgba(255,255,255,0.92)" : "rgba(11,12,15,0.82)") : "transparent",
                border: `1px solid ${isActive ? (gold ? c.insight : `${c.text}60`) : "transparent"}`,
              }}
            >
              {s}
            </div>
          </React.Fragment>
        );
      })}
    </div>
  );
};

/** collection: market signals travel from the competitor into the engine, one after another */
const DataChips: React.FC<OverlayProps> = ({ config, deck }) => {
  const frame = useCurrentFrame();
  const T = useTiming() as VT;
  const keys = useCameraKeys();
  const { width, height } = useVideoConfig();
  const c = config.brand.colors;
  const light = config.brand.theme === "light";
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {deck.chips.map((label, i) => {
        const s = T.collectIn + i * T.chipStagger;
        const t = prog(frame, s, s + 44);
        if (t <= 0 || t >= 1) return null;
        const p = CHIP_CURVE.getPoint(Math.min(0.97, t));
        const pr = project([p.x, p.y + 0.35, p.z], frame, width, height, keys);
        const o = prog(t, 0, 0.15) * (1 - prog(t, 0.78, 1));
        return (
          <div key={label} style={{ position: "absolute", left: pr.x, top: pr.y, transform: `translate(-50%, -100%) scale(${0.9 + 0.1 * o})`, opacity: o, fontFamily: text, fontSize: 24, fontWeight: 500, color: c.text, whiteSpace: "nowrap", padding: "7px 18px", borderRadius: 20, background: light ? "rgba(255,255,255,0.92)" : "rgba(11,12,15,0.85)", border: `1px solid ${c.text}45`, direction: "rtl" }}>
            {label}
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

/** pattern & foresight: historical (solid) vs. forecast (dashed), drawn progressively */
const Chart: React.FC<OverlayProps> = ({ config, deck }) => {
  const frame = useCurrentFrame();
  const T = useTiming() as VT;
  const c = config.brand.colors;
  const light = config.brand.theme === "light";
  const amber = light ? "#8A5A00" : c.insight;
  const a = prog(frame, T.chartIn, T.chartIn + 18, easeOut) * (1 - prog(frame, T.chartOut - 14, T.chartOut));
  if (a <= 0) return null;
  const W = 960, H = 250;
  const weeks = 16, dips = [3, 7, 11];
  const price = (w: number) => (dips.includes(w) || w === 15 ? 0.32 : 0.8 + 0.035 * Math.sin(w * 1.7));
  const x = (w: number) => 40 + (w / (weeks - 1)) * (W - 110);
  const y = (v: number) => H - 46 - v * (H - 86);
  const hist = Array.from({ length: 13 }, (_, w) => `${x(w)},${y(price(w))}`).join(" ");
  const fc = [12, 13, 14, 15].map((w) => `${x(w)},${y(price(w))}`).join(" ");
  const draw = prog(frame, T.chartIn + 10, T.chartIn + 60);
  const pat = prog(frame, T.chartIn + 64, T.chartIn + 80, easeOut);
  const fcA = prog(frame, T.stages[2], T.stages[2] + 26);
  const len = 2600;
  return (
    <div style={{ position: "absolute", left: 1920 / 2 - W / 2, bottom: 104, width: W, opacity: a, transform: `translateY(${(1 - a) * 14}px)`, ...plate(light), color: c.text, padding: "18px 0 14px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "0 30px" }}>
        <span style={{ fontFamily: text, fontSize: 24, fontWeight: 500 }}>{deck.chartTitle}</span>
        <span style={{ display: "flex", gap: 22, alignItems: "center", fontFamily: text, fontSize: 18, opacity: 0.85 }}>
          <span style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <span style={{ width: 26, height: 3, background: c.text, opacity: 0.8 }} />
            تاريخي
          </span>
          <span style={{ display: "flex", gap: 8, alignItems: "center", color: amber, opacity: 0.35 + 0.65 * fcA }}>
            <span style={{ width: 26, height: 0, borderTop: `3px dashed ${c.insight}` }} />
            متوقع
          </span>
        </span>
      </div>
      <svg width={W} height={H} style={{ direction: "ltr", display: "block" }}>
        <line x1={x(12.5)} x2={x(12.5)} y1={18} y2={H - 30} stroke={c.text} strokeOpacity={0.22 * fcA} strokeDasharray="3 5" />
        <text x={x(12.5) + 8} y={30} fill={c.text} fillOpacity={0.6 * fcA} fontSize={16} fontFamily={text}>اليوم</text>
        <polyline points={hist} fill="none" stroke={c.text} strokeOpacity={0.8} strokeWidth={3.2} strokeDasharray={len} strokeDashoffset={len * (1 - draw)} strokeLinejoin="round" strokeLinecap="round" />
        <polyline points={fc} fill="none" stroke={c.insight} strokeWidth={3.2} strokeDasharray="9 9" strokeDashoffset={-frame * 0.6} opacity={fcA} strokeLinejoin="round" />
        {dips.map((w, i) => (
          <g key={w} opacity={prog(frame, T.chartIn + 64 + i * 6, T.chartIn + 76 + i * 6)}>
            <circle cx={x(w)} cy={y(0.32)} r={9} fill="none" stroke={c.text} strokeOpacity={0.9} strokeWidth={2.4} />
            <text x={x(w)} y={y(0.32) + 30} fill={c.text} fillOpacity={0.8} fontSize={17} textAnchor="middle" fontFamily={text}>خصم</text>
            <rect x={x(w + 0.75) - 7} y={y(0.95) - 7} width={14} height={14} fill="none" stroke={c.text} strokeOpacity={0.75} strokeWidth={2} transform={`rotate(45 ${x(w + 0.75)} ${y(0.95)})`} />
          </g>
        ))}
        <text x={x(3.75)} y={y(0.95) - 16} fill={c.text} fillOpacity={0.7 * pat} fontSize={16} textAnchor="middle" fontFamily={text}>نفاد مخزون</text>
        <g opacity={fcA}>
          <circle cx={x(15)} cy={y(0.32)} r={15 + 3 * Math.sin(frame / 5)} fill={c.insight} opacity={0.22} />
          <circle cx={x(15)} cy={y(0.32)} r={9} fill={c.insight} />
          <text x={x(15) - 22} y={y(0.32) + 6} fill={amber} fontSize={20} textAnchor="end" fontFamily={text} fontWeight={600}>{deck.forecast}</text>
        </g>
      </svg>
      <div style={{ padding: "0 30px", fontFamily: text, fontSize: 23, color: c.text, opacity: 0.9 * pat }}>{deck.pattern}</div>
    </div>
  );
};

export const Icon: React.FC<{ kind: number; color: string; t: number }> = ({ kind, color, t }) => (
  <svg width={46} height={46} style={{ flexShrink: 0 }}>
    <circle cx={23} cy={23} r={20} fill="none" stroke={color} strokeWidth={2} strokeDasharray={126} strokeDashoffset={126 * (1 - prog(t, 4, 26))} />
    {kind === 0 && (
      <g opacity={prog(t, 18, 34)}>
        <path d="M23 12 v14" stroke={color} strokeWidth={3.2} strokeLinecap="round" />
        <circle cx={23} cy={33} r={2.3} fill={color} />
      </g>
    )}
    {kind === 1 && <path d="M23 33 v-19 M16 21 l7 -7 l7 7" fill="none" stroke={color} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={42} strokeDashoffset={42 * (1 - prog(t, 18, 34))} />}
    {kind === 2 && <path d="M14 24 l6 6 l13 -14" fill="none" stroke={color} strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={32} strokeDashoffset={32 * (1 - prog(t, 18, 34))} />}
  </svg>
);

/** executive decision: three connected steps — forecast → opportunity → recommendation */
const Decision: React.FC<OverlayProps> = ({ config, deck }) => {
  const frame = useCurrentFrame();
  const T = useTiming() as VT;
  const c = config.brand.colors;
  const light = config.brand.theme === "light";
  const amber = light ? "#8A5A00" : c.insight;
  const out = 1 - prog(frame, T.decideOut - 14, T.decideOut);
  if (frame < T.decideIn || out <= 0) return null;
  const W = 500;
  return (
    <div style={{ position: "absolute", left: 0, right: 0, bottom: 112, display: "flex", alignItems: "stretch", justifyContent: "center", direction: "rtl" }}>
      {deck.steps.map((k, i) => {
        const s = T.decideIn + i * T.stepStagger;
        const a = prog(frame, s, s + 18, easeOut) * out;
        const t = frame - s;
        const gold = i === 2;
        const link = prog(frame, s + 16, s + T.stepStagger) * out;
        return (
          <React.Fragment key={i}>
            <div style={{ width: W, boxSizing: "border-box", padding: "20px 26px 22px", position: "relative", opacity: a, transform: `translateY(${(1 - a) * 18}px)`, filter: `blur(${(1 - a) * 6}px)`, ...plate(light), borderTop: `3px solid ${gold ? c.insight : `${c.text}35`}`, color: c.text }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div style={{ fontFamily: arabic, fontSize: 26, fontWeight: 500, color: gold ? amber : c.text }}>
                  <span style={{ fontFamily: text, fontSize: 18, opacity: 0.6, marginInlineEnd: 10 }}>{["١", "٢", "٣"][i]}</span>
                  {k.tag}
                </div>
                <div style={{ fontFamily: text, fontSize: 14, color: c.text, opacity: 0.55 }}>مثال توضيحي</div>
              </div>
              <div style={{ display: "flex", gap: 14, alignItems: "center", marginTop: 16 }}>
                <Icon kind={i} color={gold ? c.insight : c.text} t={t} />
                <div>
                  <div style={{ fontFamily: text, fontSize: 26, fontWeight: 500, lineHeight: 1.35, opacity: prog(t, 8, 22) }}>{k.action}</div>
                  <div style={{ fontFamily: text, fontSize: 20, color: gold ? amber : c.text, opacity: (gold ? 1 : 0.75) * prog(t, 14, 30), marginTop: 4 }}>{k.detail}</div>
                </div>
              </div>
              {gold && (
                <div style={{ marginTop: 16, display: "inline-block", fontFamily: text, fontSize: 18, fontWeight: 600, color: "#0B0C0F", background: c.insight, padding: "4px 16px 4px 20px", clipPath: "polygon(0 0,100% 0,100% 100%,10px 100%,0 calc(100% - 12px))", opacity: prog(t, 44, 52), transform: `scale(${1.2 - 0.2 * prog(t, 44, 56, easeOut)})`, transformOrigin: "100% 100%" }}>
                  ✓ {deck.stamp}
                </div>
              )}
            </div>
            {i < 2 && (
              <div style={{ width: 54, display: "flex", alignItems: "center", justifyContent: "center", opacity: link }}>
                <svg width={44} height={16} style={{ transform: "scaleX(-1)" }}>
                  <path d={`M2 8 H${2 + 34 * link}`} stroke={c.insight} strokeWidth={2} />
                  <path d="M30 2 l8 6 l-8 6" fill="none" stroke={c.insight} strokeWidth={2} opacity={link > 0.9 ? 1 : 0} />
                </svg>
              </div>
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
};

/** business impact: value statements only — no invented percentages or results */
const Impact: React.FC<OverlayProps> = ({ config, deck }) => {
  const frame = useCurrentFrame();
  const T = useTiming() as VT;
  const c = config.brand.colors;
  const light = config.brand.theme === "light";
  const out = 1 - prog(frame, T.impactOut - 12, T.impactOut + 4);
  if (frame < T.impactIn || out <= 0) return null;
  return (
    <div style={{ position: "absolute", left: 0, right: 0, bottom: 130, display: "flex", flexDirection: "column", alignItems: "center", gap: 16, direction: "rtl" }}>
      <div style={{ fontFamily: text, fontSize: 21, color: c.text, opacity: 0.7 * prog(frame, T.impactIn, T.impactIn + 14) * out }}>{deck.impactLabel}</div>
      <div style={{ display: "flex", gap: 20 }}>
        {deck.impact.map((v, i) => {
          const a = prog(frame, T.impactIn + 6 + i * 10, T.impactIn + 24 + i * 10, easeOut) * out;
          return (
            <div key={v} style={{ opacity: a, transform: `translateY(${(1 - a) * 12}px)`, fontFamily: text, fontSize: 26, fontWeight: 500, color: c.text, padding: "12px 28px", ...plate(light), border: `1px solid ${c.insight}`, borderRadius: 0, clipPath: "polygon(0 0,100% 0,100% 100%,14px 100%,0 calc(100% - 16px))", whiteSpace: "nowrap" }}>
              <span style={{ color: light ? "#8A5A00" : c.insight, marginInlineEnd: 10 }}>◆</span>
              {v}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const storyFor = (deck: Deck, T: VT = V): Story => {
  const spans: [number, number][] = [
    [6, 90],
    [96, 180],
    [T.chartIn, T.chartOut],
    [T.decideIn - 2, T.decideOut],
    [T.impactIn, T.impactOut],
  ];
  return {
    chapters: deck.chapters.map((ch, i) => ({ num: `0${i + 1}`, kickerAr: ch.kickerAr, titleAr: ch.titleAr, bodyAr: "", from: spans[i][0], to: spans[i][1] })),
    events: [],
    clusters: [],
    pattern: { from: 0, to: 0, textAr: "" },
    kindLabelAr: {} as Story["kindLabelAr"],
  };
};

/** sound follows the information: data landing, pattern found, forecast, decision, value, reveal */
export const cuesFor = (V: VT): Cue[] => [
  ...[0, 1, 2, 3, 4].map((i) => ({ at: V.collectIn + i * V.chipStagger + 40, file: "tick", volume: 0.2, frames: 15 })),
  { at: V.collectIn, file: "data", volume: 0.09, frames: 90 },
  { at: V.chartIn + 10, file: "data", volume: 0.07, frames: 50 },
  { at: V.chartIn + 64, file: "chime6", volume: 0.15, frames: 60 },
  { at: V.stages[2], file: "tick", volume: 0.3, frames: 15 },
  { at: V.stages[2] + 2, file: "chime2", volume: 0.12, frames: 60 },
  ...[0, 1, 2].map((i) => ({ at: V.decideIn + i * V.stepStagger + 4, file: "tick", volume: 0.24, frames: 15 })),
  { at: V.decideIn + 2 * V.stepStagger + 40, file: "swell", volume: 0.2, frames: 30 },
  { at: V.decideIn + 2 * V.stepStagger + 46, file: "impact", volume: 0.34, frames: 60 },
  ...[0, 1, 2].map((i) => ({ at: V.impactIn + 8 + i * 10, file: "tick", volume: 0.18, frames: 15 })),
  { at: V.impactIn + 4, file: "chime3", volume: 0.14, frames: 66 },
  { at: V.endTitle - 30, file: "swell", volume: 0.24, frames: 30 },
];
export const cuesV2: Cue[] = cuesFor(V);

export type CompetitorV2Props = FilmConfig & { copy: CopyVariant };

export const CompetitorV2Film: React.FC<CompetitorV2Props> = ({ copy, ...config }) => {
  const { width, height } = useVideoConfig();
  const deck = DECKS[copy] ?? DECKS.exec;
  const story = useMemo(() => storyFor(deck), [deck]);
  const c = config.brand.colors;
  return (
    <TimingContext.Provider value={V}>
      <CameraContext.Provider value={CAM}>
        <AbsoluteFill style={{ backgroundColor: c.background }}>
          <ThreeCanvas width={width} height={height} dpr={1} gl={{ antialias: true, powerPreference: "high-performance" }}>
            <TimingContext.Provider value={V}>
              <CameraContext.Provider value={CAM}>
                <Engine config={config} />
              </CameraContext.Provider>
            </TimingContext.Provider>
          </ThreeCanvas>
          <NodeLabels config={config} deck={deck} />
          <EngineStrip config={config} deck={deck} />
          <DataChips config={config} deck={deck} />
          <Chart config={config} deck={deck} />
          <Decision config={config} deck={deck} />
          <Impact config={config} deck={deck} />
          <Captions config={config} story={story} />
          <EndCard config={config} />
          <Finish light={config.brand.theme === "light"} background={c.background} />
          <ConceptNote config={config} />
          <Sound config={config} extra={cuesV2} bed="bed-long" />
        </AbsoluteFill>
      </CameraContext.Provider>
    </TimingContext.Provider>
  );
};
