import { Timing } from "./timing";
import type { Key } from "./camera";

/**
 * Explainer ("how TAWSAM works") — content model. Every event, figure and pattern here is ILLUSTRATIVE
 * (example data) and is labelled as such on screen.
 */
export type EventKind = "competitor" | "price" | "marketplace" | "keyword" | "system" | "trend" | "campaign" | "pastCampaign" | "social";
export type StoryEvent = { dateAr: string; titleAr: string; kind: EventKind };
export type Chapter = { num: string; kickerAr?: string; titleAr: string; bodyAr: string; from: number; to: number };
export type Story = {
  chapters: Chapter[];
  events: StoryEvent[]; // chronological (earliest first); drawn right → left (RTL)
  clusters: string[]; // knowledge-base categories
  pattern: { from: number; to: number; textAr: string }; // cluster indices + finding
  kindLabelAr: Record<EventKind, string>;
  /** competitor intelligence file: what TAWSAM has collected and stored about one competitor (illustrative) */
  dossier?: { tagAr: string; titleAr: string; rows: { labelAr: string; value: number }[]; footAr: string };
};

export const EXPLAINER_DURATION = 1380; // 46 s

export type ExplainerTiming = Timing & {
  timelineIn: number;
  eventStagger: number;
  graphStart: number;
  graphFull: number;
  patternStart: number;
  patternCallout: number;
  fileIn: number;
  fileOut: number;
  /** knowledge-base labels leave here */
  graphOut: number;
  /** "your systems stay, TAWSAM sits above them" diagram */
  systemsIn: number;
  systemsOut: number;
  /** the incident: store ↔ inventory sync link fails (faultIn → faultOut), shown fixed from resolveIn */
  faultIn: number;
  faultOut: number;
  resolveIn: number;
  /** cards switch from early warning to recommendation here (staggered like cardsIn) */
  cardsFlip: number;
};

export const E: ExplainerTiming = {
  duration: EXPLAINER_DURATION,
  sourcesIn: 20,
  sourceStagger: 8,
  labelsOut: 330,
  pathsDraw: 110,
  pathsFade: 0.9,
  flowStart: 124,
  flowEnd: 600,
  timelineIn: 345,
  eventStagger: 22,
  graphStart: 585,
  graphFull: 830,
  // the layer now forms in the "solution" beat, right after the problem, and stays over everything
  coreCharge: 130,
  layerForm: 190,
  layerImpact: 200,
  layerTitle: 214,
  titleWindows: [[935, 1062]],
  layerRest: [338, 905],
  systemsIn: 222,
  systemsOut: 334,
  graphOut: 905,
  faultIn: 40,
  faultOut: 340,
  resolveIn: 1150,
  scan: 940,
  patternStart: 965,
  patternCallout: 985,
  fileIn: 640,
  fileOut: 872,
  refineStart: 1060,
  cardsIn: 1068,
  cardStagger: 9,
  cardsFlip: 1132,
  cardsRtl: true,
  endStart: 1240,
  endTitle: 1254,
  endTagline: 1268,
};

/** one continuous camera move through the whole story */
export const EXPLAINER_CAMERA: Key[] = [
  { f: 0, pos: [0.0, 1.5, 19.5], target: [0, 0.5, 0], fov: 30 },
  { f: 170, pos: [3.4, 2.6, 15.8], target: [0, 0.8, 0], fov: 30 },
  { f: 265, pos: [2.0, 3.4, 17.6], target: [0, 1.25, 0.4], fov: 30 },
  { f: 330, pos: [0.9, 2.9, 16.0], target: [0, 0.35, 1.9], fov: 30 },
  { f: 470, pos: [-0.9, 2.5, 14.6], target: [0, 0.25, 2.2], fov: 30 },
  { f: 580, pos: [-2.4, 3.6, 12.0], target: [0, 0.6, 0.8], fov: 30 },
  // a full 360° around the knowledge core while TAWSAM analyses the market
  ...Array.from({ length: 59 }, (_, i): Key => {
    const f = 610 + i * 6;
    const u = (f - 580) / (960 - 580);
    const e = u * u * (3 - 2 * u);
    const ang = ((-12 + (372.6 + 12) * e) * Math.PI) / 180;
    const r = 11.45 + (13.7 - 11.45) * e, h = 3.6 + (4.8 - 3.6) * e;
    const t: Key["target"] = [0, 0.6 + (1.6 - 0.6) * e, 0.8 * (1 - e)];
    return { f, pos: [t[0] + Math.sin(ang) * r, h, t[2] + Math.cos(ang) * r], target: t, fov: 30 };
  }),
  { f: 960, pos: [3.0, 4.8, 13.4], target: [0, 1.6, 0], fov: 30 },
  { f: 1080, pos: [1.5, 6.0, 13.2], target: [0, 3.35, 0], fov: 30 },
  { f: 1230, pos: [1.0, 5.8, 13.3], target: [0, 3.5, 0], fov: 30 },
  { f: 1380, pos: [0.0, 6.2, 17.5], target: [0, 4.6, 0], fov: 30 },
];

export const tawsamStory: Story = {
  chapters: [
    { num: "01", kickerAr: "المشكلة", titleAr: "بيانات كثيرة. أنظمة متفرقة. فرص غير مكتشفة.", bodyAr: "هل يحدث هذا عندك؟ خسائر صامتة… لا تنكشف إلا بعد فوات الأوان.", from: 40, to: 186 },
    { num: "02", kickerAr: "الحل", titleAr: "توسام يربط بيانات أعمالك في طبقة ذكاء واحدة.", bodyAr: "يعمل فوق أنظمتك الحالية… دون أن يستبدلها.", from: 200, to: 332 },
    { num: "03", kickerAr: "كيف يعمل؟ (١ من ٣)", titleAr: "يربط البيانات", bodyAr: "سجلات أنظمتك، أسعار المنافسين، أسعارك في أمازون والمنصات، والكلمات المفتاحية — كل حدث بتاريخه.", from: 345, to: 570 },
    { num: "04", kickerAr: "كيف يعمل؟ (٢ من ٣)", titleAr: "يحلل الأداء والسوق والمنافسين", bodyAr: "قاعدة معرفة تحفظ بيانات أعمالك ومنافسيك، وتزداد دقتها مع الوقت.", from: 595, to: 890 },
    { num: "05", kickerAr: "كيف يعمل؟ (٣ من ٣)", titleAr: "يكتشف الأنماط والفرص", bodyAr: "يربط الأحداث بالنتائج، ويكشف السبب قبل أن يتكرر.", from: 925, to: 1050 },
    { num: "06", kickerAr: "الفائدة", titleAr: "يعرف قبل أن تقع المشكلة", bodyAr: "يرصد عدة مشاكل في وقت واحد، ويتوقّعها قبل وقوعها… ثم يقدّم لكل منها توصية جاهزة.", from: 1066, to: 1232 },
  ],
  events: [
    { dateAr: "٨ نوفمبر", titleAr: "رفض الدفع يرتفع ٣ ساعات · لم ينتبه أحد", kind: "system" },
    { dateAr: "١٢ نوفمبر", titleAr: "المنافس أ يطلق خصم ٣٠٪", kind: "competitor" },
    { dateAr: "١٨ نوفمبر", titleAr: "كلمة «هدايا الشتاء» تتصدّر البحث · ترتيبك ١٢", kind: "keyword" },
    { dateAr: "٢٤ نوفمبر", titleAr: "المنافس أ يخفض سعر منتجه الأبرز ١٥٪", kind: "price" },
    { dateAr: "٢٦ نوفمبر", titleAr: "سعر منتجك في أمازون أعلى من المنافس بـ ٨٪", kind: "marketplace" },
    { dateAr: "٢٩ نوفمبر", titleAr: "بوابة الدفع تتعطل مجددًا · ساعتان بلا مبيعات", kind: "system" },
    { dateAr: "٣ ديسمبر", titleAr: "حملتك الحالية «الجمعة البيضاء»", kind: "campaign" },
  ],
  clusters: ["ملفات المنافسين", "الأسعار", "الحملات", "الترندات", "العملاء", "المبيعات", "العمليات", "المنصات", "الكلمات المفتاحية"],
  pattern: { from: 6, to: 5, textAr: "نمط مكتشف: ارتفاع رفض الدفع يسبق تعطّل البوابة بساعتين" },
  dossier: {
    tagAr: "ملف منافس",
    titleAr: "المنافس أ",
    rows: [
      { labelAr: "تغييرات الأسعار", value: 24 },
      { labelAr: "العروض والخصومات", value: 11 },
      { labelAr: "الحملات الحالية والسابقة", value: 8 },
      { labelAr: "منتجات جديدة", value: 5 },
      { labelAr: "كلمات مفتاحية يستهدفها", value: 32 },
    ],
    footAr: "مثال توضيحي · محفوظ ومؤرَّخ",
  },
  kindLabelAr: { competitor: "منافس", price: "تغيّر سعر", marketplace: "سعرك في المنصات", keyword: "كلمة مفتاحية", system: "عطل تقني", trend: "ترند", campaign: "حملة حالية", pastCampaign: "حملة سابقة", social: "سوشال" },
};

/** layout of the explainer-only objects */
type V3 = [number, number, number];
export const RAIL = { y: -0.75, z: 3.0, x0: 4.0, x1: -4.0 }; // RTL: earliest event on the right
export const eventPosition = (i: number, n: number, narrow = false): V3 => {
  const u = n === 1 ? 0.5 : i / (n - 1);
  const k = narrow ? 0.66 : 1;
  return [(RAIL.x0 + (RAIL.x1 - RAIL.x0) * u) * k, RAIL.y, RAIL.z];
};
/** label lift above an event marker: alternating heights so neighbouring labels never collide */
export const eventLift = (i: number, narrow = false) => (narrow ? [0.9, 2.05, 3.2][i % 3] : i % 2 === 0 ? 0.95 : 1.75);

export const clusterCenter = (i: number, n: number, narrow = false): V3 => {
  const a = Math.PI * 0.5 + (i / n) * Math.PI * 2 + 0.35;
  return [Math.cos(a) * (narrow ? 2.2 : 3.0), 1.15 + Math.sin(i * 2.3) * 0.32, Math.sin(a) * 1.55];
};

/** portrait (9:16) version of the explainer path: wider lens, camera pulled back along the same rays,
 *  and the closing shots raised to frame the vertically stacked cards */
const pull = (k: Key, factor: number, fov: number): Key => ({
  ...k,
  fov,
  target: [k.target[0], k.target[1] + 0.9, k.target[2]],
  pos: [0, 1, 2].map((j) => k.target[j] + (k.pos[j] - k.target[j]) * factor + (j === 1 ? 0.9 : 0)) as Key["pos"],
});
export const EXPLAINER_CAMERA_PORTRAIT: Key[] = EXPLAINER_CAMERA.map((k) => {
  if (k.f === 1080) return { f: 1080, pos: [0.9, 6.8, 9.9], target: [0, 6.05, 0.6], fov: 52 };
  if (k.f === 1230) return { f: 1230, pos: [0.6, 6.6, 10.2], target: [0, 6.05, 0.6], fov: 52 };
  return pull(k, 1.08, 52);
});
export const E_PORTRAIT: ExplainerTiming = { ...E, cardsStack: true, narrow: true };
