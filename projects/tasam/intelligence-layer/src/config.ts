/**
 * Everything a client can change lives here (or in a JSON passed with --props / the Studio props panel).
 * The scene code reads only this object: swap the brand, the data sources, the outputs and the copy
 * without touching any component.
 */
export type SourceShape = "octahedron" | "icosahedron" | "torus" | "dodecahedron" | "box" | "knot";

export type DataSource = {
  id: string;
  labelAr: string;
  labelEn: string;
  shape: SourceShape;
};

/** live = the client confirms this function exists today; concept = future vision (gets a visible badge) */
export type OutputStatus = "live" | "concept";

export type Output =
  | { kind: "kpi"; titleAr: string; titleEn: string; value: number; decimals: number; prefix: string; suffix: string; captionAr: string; series: number[]; status: OutputStatus }
  | { kind: "bars"; titleAr: string; titleEn: string; captionAr: string; bars: { label: string; value: number; highlight?: boolean }[]; status: OutputStatus }
  | { kind: "decision"; titleAr: string; titleEn: string; actionAr: string; detailAr: string; status: OutputStatus; stampAr?: string; icon?: "check" | "alert" | "spark"; badgeAr?: string; alert?: { titleAr: string; titleEn: string; actionAr: string; detailAr: string } };

export type FilmConfig = {
  /** optional client the film is prepared for: name + logo (path inside public/) shown at the open and on the end card */
  client?: { nameAr: string; nameEn: string; logo: string; color: string };
  brand: {
    /** "light" = paper set (white/off-white), "dark" = void set */
    theme: "light" | "dark";
    /** wordmark shown on the end card when no logo is given */
    name: string;
    /** name of the glass layer (shown on the layer) */
    layerName: string;
    taglineAr: string;
    /** optional logo, path inside public/ (e.g. "brand/logo.svg"); replaces the wordmark on the end card */
    logo: string | null;
    /** optional backing for the logo on the end card: keeps the original ink-on-paper H2 untouched on a dark film */
    logoPlate?: "paper" | "glass";
    colors: {
      background: string;
      /** raw data (cool) */
      raw: string;
      /** structure / glass edges */
      primary: string;
      /** refined insight (warm) */
      insight: string;
      text: string;
    };
  };
  sources: DataSource[];
  outputs: Output[];
  /** "illustrative data / concept" caption — keep on unless every number on screen is real and approved */
  showConceptNote: boolean;
  conceptNoteAr: string;
  conceptNoteEn: string;
  /** sound on/off (e.g. for silent loops) */
  sound: boolean;
  /** explainer only: wording of the three opening problems (role, headline, sub-line) */
  faults?: { roleAr: string; labelAr: string; subAr: string }[];
};

export const tasamConfig: FilmConfig = {
  brand: {
    theme: "light",
    name: "TAWSAM",
    layerName: "TAWSAM Intelligence Layer",
    taglineAr: "طبقة ذكاء فوق أعمالك",
    // Approved H2 logo, unchanged (PRO7Code/Tawsam-edu/assets/brand/tawsam-h2.svg): ink on paper.
    logo: "brand/tawsam-h2.svg",
    // TAWSAM tokens, paper theme (Tawsam-edu/tokens/tokens.css · theme.paper):
    // paper #F3F3EF · ink #14161A · slab #2A2E35 · muted #5C616A · amber #E2A21D (the single accent)
    colors: {
      background: "#F3F3EF",
      raw: "#5C616A",
      primary: "#14161A",
      insight: "#E2A21D",
      text: "#14161A",
    },
  },
  sources: [
    { id: "sales", labelAr: "المبيعات", labelEn: "Sales", shape: "octahedron" },
    { id: "competitors", labelAr: "المنافسون", labelEn: "Competitors", shape: "icosahedron" },
    { id: "ads", labelAr: "الإعلانات", labelEn: "Ads", shape: "torus" },
    { id: "web", labelAr: "المواقع", labelEn: "Web", shape: "dodecahedron" },
    { id: "ops", labelAr: "أنظمة التشغيل", labelEn: "Operations", shape: "box" },
    { id: "api", labelAr: "واجهات API", labelEn: "API", shape: "knot" },
  ],
  outputs: [
    {
      kind: "kpi",
      titleAr: "مؤشرات",
      titleEn: "KPIs",
      value: 18.4,
      decimals: 1,
      prefix: "+",
      suffix: "%",
      captionAr: "نمو المبيعات الشهري",
      series: [0.32, 0.38, 0.35, 0.46, 0.44, 0.55, 0.61, 0.58, 0.72, 0.8, 0.86],
      status: "concept",
    },
    {
      kind: "bars",
      titleAr: "تحليلات",
      titleEn: "Analytics",
      captionAr: "الحصة السوقية مقابل المنافسين",
      bars: [
        { label: "A", value: 0.48 },
        { label: "B", value: 0.62 },
        { label: "أنت", value: 0.86, highlight: true },
        { label: "C", value: 0.4 },
      ],
      status: "concept",
    },
    {
      kind: "decision",
      titleAr: "قرارات تنفيذية",
      titleEn: "Decisions",
      actionAr: "حوّل ٢٠٪ من ميزانية الإعلانات",
      detailAr: "إلى القناة الأعلى عائدًا",
      status: "concept",
    },
  ],
  showConceptNote: true,
  conceptNoteAr: "تصوّر توضيحي — الأرقام افتراضية والوظائف المعروضة تمثل رؤية مستقبلية",
  conceptNoteEn: "Concept visualization · illustrative data",
  sound: true,
};

/** same film on the void (dark) theme: tokens theme.dark, logo = colour-swapped H2 (awaiting approval) */
export const tasamDarkConfig: FilmConfig = {
  ...tasamConfig,
  brand: {
    ...tasamConfig.brand,
    theme: "dark",
    logo: "brand/tawsam-h2-on-void.svg",
    colors: { background: "#0B0C0F", raw: "#AEB6C2", primary: "#F3F3EF", insight: "#E2A21D", text: "#F3F3EF" },
  },
};

/** explainer sources: scene-01 sources + competitor pricing */
export const explainerSources: DataSource[] = [
  // short names in the middle (those sit furthest back and closest together on screen)
  tasamConfig.sources[0], // المبيعات
  { id: "marketplaces", labelAr: "أمازون والمنصات", labelEn: "Marketplaces", shape: "box" },
  { id: "pricing", labelAr: "الأسعار", labelEn: "Pricing", shape: "icosahedron" },
  tasamConfig.sources[2], // الإعلانات
  tasamConfig.sources[1], // المنافسون
  { id: "keywords", labelAr: "الكلمات المفتاحية", labelEn: "Keywords", shape: "octahedron" },
  { id: "inventory", labelAr: "المخزون", labelEn: "Inventory", shape: "box" },
];

/** explainer outputs, read right → left: signal → analysis → actionable recommendation (an illustrative example, labelled as such) */
// each card opens as an early warning, then flips to its recommendation (all illustrative)
const warn = (role: string, actionAr: string, detailAr: string) => ({ titleAr: `تنبيه مبكر · ${role}`, titleEn: "", actionAr, detailAr });
export const explainerOutputs: Output[] = [
  { kind: "decision", icon: "check", titleAr: "توصية · المتجر", titleEn: "", actionAr: "تحويل الدفع إلى بوابة احتياطية فورًا", detailAr: "المبيعات تستمر بلا انقطاع", status: "concept", badgeAr: "مثال توضيحي", stampAr: "جاهزة للتنفيذ", alert: warn("المتجر", "معدّل رفض الدفع يرتفع الآن", "احتمال مرتفع · قبل خسارة مبيعات اليوم") },
  { kind: "decision", icon: "check", titleAr: "توصية · المبيعات", titleEn: "", actionAr: "تواصل معه هذا الأسبوع بعرض مخصّص", detailAr: "قبل أن يذهب إلى المنافس", status: "concept", badgeAr: "مثال توضيحي", stampAr: "جاهزة للتنفيذ", alert: warn("المبيعات", "عميل رئيسي قد يتوقف خلال شهر", "احتمال مرتفع · طلباته تتراجع بهدوء") },
  { kind: "decision", icon: "check", titleAr: "توصية · التسويق", titleEn: "", actionAr: "عرض مضاد محدود على المنتج نفسه", detailAr: "تحافظ على حصتك دون حرب أسعار", status: "concept", badgeAr: "مثال توضيحي", stampAr: "جاهزة للتنفيذ", alert: warn("التسويق", "تخفيض المنافس يهدد مبيعاتك خلال ٣ أيام", "احتمال مرتفع · على منتجك الأبرز") },
];

/** the explainer ends on its own line; the intro film keeps the brand tagline */
export const EXPLAINER_TAGLINE_AR = "يشوف المشكلة قبل ما تشوفك";
export const forExplainer = (c: FilmConfig): FilmConfig => ({ ...c, brand: { ...c.brand, taglineAr: EXPLAINER_TAGLINE_AR } });
