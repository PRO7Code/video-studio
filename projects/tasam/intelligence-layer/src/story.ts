import { Timing } from "./timing";
import type { Key } from "./camera";

/**
 * Explainer ("how TAWSAM works") — content model. Every event, figure and pattern here is ILLUSTRATIVE
 * (example data) and is labelled as such on screen.
 */
export type EventKind = "competitor" | "price" | "marketplace" | "keyword" | "trend" | "campaign" | "pastCampaign";
export type StoryEvent = { dateAr: string; titleAr: string; kind: EventKind };
export type Chapter = { num: string; titleAr: string; bodyAr: string; from: number; to: number };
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
  coreCharge: 600,
  layerForm: 905,
  layerImpact: 915,
  layerTitle: 930,
  scan: 940,
  patternStart: 965,
  patternCallout: 985,
  fileIn: 640,
  fileOut: 872,
  refineStart: 1060,
  cardsIn: 1068,
  cardStagger: 16,
  cardsRtl: true,
  endStart: 1240,
  endTitle: 1254,
  endTagline: 1268,
};

/** one continuous camera move through the whole story */
export const EXPLAINER_CAMERA: Key[] = [
  { f: 0, pos: [0.0, 1.5, 19.5], target: [0, 0.5, 0], fov: 30 },
  { f: 170, pos: [3.4, 2.4, 15.4], target: [0, 0.6, 0], fov: 30 },
  { f: 330, pos: [0.9, 2.9, 16.0], target: [0, 0.0, 1.9], fov: 30 },
  { f: 470, pos: [-0.9, 2.5, 14.6], target: [0, -0.1, 2.2], fov: 30 },
  { f: 580, pos: [-2.4, 3.6, 12.0], target: [0, 0.6, 0.8], fov: 30 },
  { f: 720, pos: [-4.6, 3.4, 9.6], target: [0, 1.0, 0], fov: 30 },
  { f: 850, pos: [3.6, 3.6, 10.4], target: [0, 1.1, 0], fov: 30 },
  { f: 960, pos: [3.0, 4.8, 13.4], target: [0, 1.6, 0], fov: 30 },
  { f: 1080, pos: [1.5, 5.6, 12.8], target: [0, 2.7, 0], fov: 30 },
  { f: 1230, pos: [1.0, 5.4, 12.9], target: [0, 2.9, 0], fov: 30 },
  { f: 1380, pos: [0.0, 6.2, 17.5], target: [0, 4.6, 0], fov: 30 },
];

export const tawsamStory: Story = {
  chapters: [
    { num: "01", titleAr: "إشارات متفرقة", bodyAr: "مبيعاتك، منافسوك وأسعارهم، أسعارك في أمازون والمنصات، حملاتك، والكلمات المفتاحية… بيانات مبعثرة في أماكن كثيرة.", from: 46, to: 320 },
    { num: "02", titleAr: "استخبارات تنافسية", bodyAr: "يراقب توسام منافسيك باستمرار: أسعارهم وعروضهم ومنتجاتهم وحملاتهم، مع أسعارك في أمازون والمنصات، والكلمات المفتاحية الجديدة وتصدّرها — كل حدث بتاريخه.", from: 345, to: 570 },
    { num: "03", titleAr: "قاعدة معرفة لأعمالك", bodyAr: "يجمع بيانات منافسيك وكل إشارة أخرى، ويحفظها ويربطها ببعضها، فتتراكم المعرفة وتزداد دقتها مع الوقت.", from: 595, to: 890 },
    { num: "04", titleAr: "تحليل يكشف الأنماط", bodyAr: "يربط الأحداث بالنتائج، ويكشف ما لا يُرى بالعين.", from: 925, to: 1050 },
    { num: "05", titleAr: "توصية… ثم قرار", bodyAr: "في النهاية، يحوّل توسام كل ذلك إلى توصيات واضحة ومبرّرة… لتتخذ قرارك بثقة، قبل منافسيك.", from: 1066, to: 1232 },
  ],
  events: [
    { dateAr: "رمضان ٢٠٢٦", titleAr: "حملتك السابقة: أعلى مبيعات في العام", kind: "pastCampaign" },
    { dateAr: "١٢ نوفمبر", titleAr: "المنافس أ يطلق خصم ٣٠٪", kind: "competitor" },
    { dateAr: "١٨ نوفمبر", titleAr: "كلمة «هدايا الشتاء» تتصدّر البحث · ترتيبك ١٢", kind: "keyword" },
    { dateAr: "٢٤ نوفمبر", titleAr: "المنافس أ يخفض سعر منتجه الأبرز ١٥٪", kind: "price" },
    { dateAr: "٢٦ نوفمبر", titleAr: "سعر منتجك في أمازون أعلى من المنافس بـ ٨٪", kind: "marketplace" },
    { dateAr: "٢٨ نوفمبر", titleAr: "المنافس ب يضيف منتجًا جديدًا", kind: "competitor" },
    { dateAr: "٣ ديسمبر", titleAr: "حملتك الحالية «الجمعة البيضاء»", kind: "campaign" },
  ],
  clusters: ["ملفات المنافسين", "الأسعار", "الحملات", "الترندات", "العملاء", "المبيعات", "العمليات", "المنصات", "الكلمات المفتاحية"],
  pattern: { from: 0, to: 5, textAr: "نمط مكتشف: حملات المنافس أ تسبق تراجع مبيعاتك بـ ٤ أيام" },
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
    footAr: "محفوظ ومؤرَّخ · ١٨ شهرًا من البيانات",
  },
  kindLabelAr: { competitor: "منافس", price: "تغيّر سعر", marketplace: "سعرك في المنصات", keyword: "كلمة مفتاحية", trend: "ترند", campaign: "حملة حالية", pastCampaign: "حملة سابقة" },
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
  if (k.f === 1080) return { f: 1080, pos: [1.1, 6.7, 10.9], target: [0, 5.5, 0.6], fov: 52 };
  if (k.f === 1230) return { f: 1230, pos: [0.7, 6.5, 11.2], target: [0, 5.5, 0.6], fov: 52 };
  return pull(k, 1.08, 52);
});
export const E_PORTRAIT: ExplainerTiming = { ...E, cardsStack: true, narrow: true };
