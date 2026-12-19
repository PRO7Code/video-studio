import { DataSource, FilmConfig, Output } from "./config";
import { Story } from "./story";

/**
 * Personalised example for Alsaif Gallery (السيف غاليري), told with the full explainer engine.
 * Competitor names are real (eXtra, SACO, Amazon, Noon, Trendyol: public market players in KSA home appliances &
 * kitchenware); every price, offer, ranking, social post, date and count below is ILLUSTRATIVE and is labelled so on screen.
 * The client's name is shown as text only (no logo).
 */
export const ALSAIF = "السيف غاليري";

// short names sit in the middle of the U (furthest back, closest together on screen)
export const alsaifSources: DataSource[] = [
  { id: "site", labelAr: "موقع السيف غاليري", labelEn: "Alsaif web", shape: "box" },
  { id: "amazon", labelAr: "أمازون", labelEn: "Amazon", shape: "octahedron" },
  { id: "noon", labelAr: "نون", labelEn: "Noon", shape: "icosahedron" },
  { id: "extra", labelAr: "إكسترا", labelEn: "eXtra", shape: "dodecahedron" },
  { id: "saco", labelAr: "ساكو", labelEn: "SACO", shape: "torus" },
  { id: "trendyol", labelAr: "ترينديول", labelEn: "Trendyol", shape: "octahedron" },
  { id: "search-social", labelAr: "البحث والسوشال", labelEn: "Search & social", shape: "knot" },
  { id: "app", labelAr: "تطبيق السيف غاليري", labelEn: "Alsaif app", shape: "box" },
];

export const alsaifStory: Story = {
  chapters: [
    { num: "01", kickerAr: `مثال حي · ${ALSAIF}`, titleAr: "منتجاتك أرخص عند غيرك… وآخر من يعرف أنت.", bodyAr: "أسعار تتغيّر كل ساعة، عروض تبدأ وتنتهي، ومنافس يسبقك في البحث… والمتابعة يدوية.", from: 40, to: 186 },
    { num: "02", kickerAr: "الحل", titleAr: "توسام يجمع السوق كله في طبقة ذكاء واحدة.", bodyAr: "فوق موقعك وتطبيقك الحاليين… دون أن يستبدلهم.", from: 200, to: 332 },
    { num: "03", kickerAr: "كيف يعمل؟ (١ من ٣)", titleAr: "يرصد كل حركة", bodyAr: "الأسعار والعروض والمنتجات الجديدة في أمازون ونون وإكسترا وساكو وترينديول، وكلمات البحث، وأقوى حساباتهم ومنشوراتهم — كل حدث بتاريخه.", from: 345, to: 570 },
    { num: "04", kickerAr: "كيف يعمل؟ (٢ من ٣)", titleAr: "يبني ملفًا لكل منافس", bodyAr: "أسعاره وعروضه وحملاته، ومنشوراته الأكثر تفاعلًا… وتزداد دقته مع الوقت.", from: 595, to: 890 },
    { num: "05", kickerAr: "كيف يعمل؟ (٣ من ٣)", titleAr: "يكتشف النمط", bodyAr: "متى ينزلون الأسعار، وأي عرض يسحب عملاءك، وأي منشور وأي كلمة بحث تخسرها.", from: 925, to: 1050 },
    { num: "06", kickerAr: "الفائدة", titleAr: "تنبيه قبل الخسارة… وتوصية جاهزة", bodyAr: "لكل فرق سعر وعرض منافس وكلمة بحث ومنشور قوي: تنبيه فوري، ثم قرار جاهز للتنفيذ.", from: 1066, to: 1232 },
  ],
  events: [
    { dateAr: "٨ ديسمبر", titleAr: "قلاية هوائية في أمازون أقل من سعرك بـ ١٠ ر.س", kind: "marketplace" },
    { dateAr: "٩ ديسمبر", titleAr: "إكسترا: خصم ١٥٪ على الثلاجات + توصيل مجاني", kind: "competitor" },
    { dateAr: "١٠ ديسمبر", titleAr: "«قلاية هوائية» ترتفع في البحث · ترتيبك ١١", kind: "keyword" },
    { dateAr: "١١ ديسمبر", titleAr: "ساكو تضيف تشكيلة أواني طبخ جديدة", kind: "trend" },
    { dateAr: "١٢ ديسمبر", titleAr: "ثلاجة ١٨ قدم في تطبيق نون أقل بـ ٢٠٠ ر.س", kind: "marketplace" },
    { dateAr: "١٣ ديسمبر", titleAr: "منشور إكسترا عن الثلاجات · الأكثر تعليقًا هذا الأسبوع", kind: "social" },
    { dateAr: "١٤ ديسمبر", titleAr: "حملتك الحالية «عروض الشتاء»", kind: "campaign" },
  ],
  clusters: ["ملفات المنافسين", "الأسعار", "العروض", "المنتجات الجديدة", "العملاء", "المبيعات", "السوشال", "المنصات", "كلمات البحث"],
  pattern: { from: 7, to: 1, textAr: "نمط مكتشف: أمازون ينزل تحت سعرك كل نهاية أسبوع" },
  dossier: {
    tagAr: "ملف منافس",
    titleAr: "إكسترا",
    rows: [
      { labelAr: "تغييرات الأسعار", value: 31 },
      { labelAr: "العروض والخصومات", value: 14 },
      { labelAr: "منشورات الأكثر تفاعلًا", value: 12 },
      { labelAr: "منتجات جديدة", value: 6 },
      { labelAr: "كلمات بحث يستهدفها", value: 27 },
    ],
    footAr: "مثال توضيحي · محفوظ ومؤرَّخ",
  },
  kindLabelAr: { competitor: "عرض منافس", price: "فرق سعر", marketplace: "سعرك في المنصات", keyword: "كلمة بحث", system: "عطل تقني", trend: "منتج جديد", campaign: "حملة حالية", pastCampaign: "حملة سابقة", social: "سوشال" },
};

const warn = (role: string, actionAr: string, detailAr: string) => ({ titleAr: `تنبيه مبكر · ${role}`, titleEn: "", actionAr, detailAr });
export const alsaifOutputs: Output[] = [
  { kind: "decision", icon: "check", titleAr: "توصية · المنصات", titleEn: "", actionAr: "راجع التسعير مع البائع اليوم", detailAr: "بدل ما تنزّل سعرك في كل مكان", status: "concept", badgeAr: "مثال توضيحي", stampAr: "جاهزة للتنفيذ", alert: warn("المنصات", "القلاية أرخص في أمازون الآن", "فرق ١٠ ر.س · منذ ٣ ساعات") },
  { kind: "decision", icon: "check", titleAr: "توصية · العروض", titleEn: "", actionAr: "عرض الثلاجات: توصيل وتركيب مجاني", detailAr: "قبل الخميس · بدون كسر سعرك", status: "concept", badgeAr: "مثال توضيحي", stampAr: "جاهزة للتنفيذ", alert: warn("العروض", "إكسترا: ١٥٪ على الثلاجات حتى الخميس", "يهدد مبيعات الثلاجات هذا الأسبوع") },
  { kind: "decision", icon: "check", titleAr: "توصية · البحث", titleEn: "", actionAr: "صفحة مقارنة + حملة على «قلاية هوائية»", detailAr: "هذا الأسبوع · قبل ذروة الطلب", status: "concept", badgeAr: "مثال توضيحي", stampAr: "جاهزة للتنفيذ", alert: warn("البحث", "منافس يسبقك على «قلاية هوائية»", "ترتيبك ١١ · والطلب يرتفع") },
];

export const alsaifFaults: NonNullable<FilmConfig["faults"]> = [
  { roleAr: "مدير المتجر الإلكتروني", labelAr: "القلاية أرخص في أمازون… والعميل عرف قبلك", subAr: "سعرك لم يتغيّر" },
  { roleAr: "مدير المبيعات", labelAr: "إكسترا أطلقت عرض الثلاجات… وعرفت متأخر", subAr: "العرض ينتهي الخميس" },
  { roleAr: "مدير التسويق", labelAr: "منافس سبقك على «قلاية هوائية»", subAr: "ترتيبك نزل للصفحة الثانية" },
];

export const ALSAIF_CLIENT = { nameAr: "السيف غاليري", nameEn: "ALSAIF GALLERY", logo: "client/alsaif-gallery-icon.png", color: "#C8202F" };
export const forAlsaif = (c: FilmConfig): FilmConfig => ({ ...c, client: ALSAIF_CLIENT, sources: alsaifSources, outputs: alsaifOutputs, faults: alsaifFaults });

/* ===================== REAL version (19 Dec 2026) =====================
 * Every price below: Google Shopping Saudi Arabia via DataForSEO, 19 Dec 2026 (06:31 and 09:12 KSA), exact model match.
 * Search volumes: Google Ads average monthly searches via DataForSEO. Recommendations are suggestions, labelled so.
 * See docs/alsaif-price-radar-2026-12-19.md and docs/alsaif-trial-pull-2026-12-19.md. */
export const alsaifRealSources: DataSource[] = [
  { id: "site", labelAr: "موقع السيف غاليري", labelEn: "Alsaif web", shape: "box" },
  { id: "amazon", labelAr: "أمازون", labelEn: "Amazon", shape: "octahedron" },
  { id: "noon", labelAr: "نون", labelEn: "Noon", shape: "icosahedron" },
  { id: "extra", labelAr: "إكسترا", labelEn: "eXtra", shape: "dodecahedron" },
  { id: "saco", labelAr: "ساكو", labelEn: "SACO", shape: "torus" },
  { id: "sbaie", labelAr: "السبيعي", labelEn: "Al Subaie", shape: "octahedron" },
  { id: "search", labelAr: "بحث قوقل", labelEn: "Google search", shape: "knot" },
  { id: "app", labelAr: "تطبيق السيف غاليري", labelEn: "Alsaif app", shape: "box" },
];

export const alsaifRealStory: Story = {
  ...alsaifStory,
  chapters: alsaifStory.chapters.map((c) => c.num === "03"
    ? { ...c, bodyAr: "الأسعار والعروض في أمازون ونون وإكسترا والسبيعي، وحجم البحث في قوقل — كل رقم بتاريخه ومصدره." }
    : c.num === "04" ? { ...c, bodyAr: "أسعاره لنفس موديلاتك، وعروضه… محفوظة ومؤرَّخة." } : c),
  events: [
    { dateAr: "١٩ ديسمبر · ٦:٣١ ص", titleAr: "أمازون: قلاية فيليبس بـ ٦٤٠ بدل ١٬١٩٩ ر.س", kind: "marketplace" },
    { dateAr: "١٩ ديسمبر · ٦:٣١ ص", titleAr: "إكسترا: ثلاجة RT38CG6420 بـ ٢٬٥٠٩ · سعرك ٢٬٥٩٩", kind: "competitor" },
    { dateAr: "Google Ads · شهري", titleAr: "«قلاية هوائية»: ٢٧٬١٠٠ بحث شهريًا", kind: "keyword" },
    { dateAr: "١٩ ديسمبر · ٦:٣١ ص", titleAr: "السبيعي: ثلاجة RT58K7050 بـ ٣٬٥٧٠ · سعرك ٣٬٨٩٩", kind: "competitor" },
    { dateAr: "١٩ ديسمبر · ٦:٣١ ص", titleAr: "نون: قلاية NA230 بـ ٤٠٢ · إكسترا ٤٩٨", kind: "marketplace" },
    { dateAr: "١٩ ديسمبر · ٩:١٢ ص", titleAr: "إكسترا: ثلاجة RS57DG4000M9ZA بـ ٣٬٢٩٩ · سعرك ٣٬٦٩٩", kind: "price" },
    { dateAr: "١٩ ديسمبر · ٩:١٢ ص", titleAr: "منقي هواء AC4220: أنت أرخص من إكسترا بـ ٤٠٠", kind: "price" },
  ],
  pattern: { from: 7, to: 1, textAr: "نمط اليوم: ٣ ثلاجات بنفس الموديل… وسعرك أعلى في الثلاث" },
  dossier: {
    tagAr: "ملف منافس",
    titleAr: "إكسترا",
    rows: [
      { labelAr: "ثلاجة RT38CG6420 · ر.س", value: 2509 },
      { labelAr: "ثلاجة RS57DG4000M9ZA · ر.س", value: 3299 },
      { labelAr: "منقي هواء AC4220 · ر.س", value: 2099 },
      { labelAr: "قلاية NA230 · ر.س", value: 498 },
    ],
    footAr: "أسعار حقيقية · Google Shopping · ١٩ ديسمبر ٢٠٢٦",
  },
};

const REAL_BADGE = "توصية مقترحة · بيانات حقيقية";
export const alsaifRealOutputs: Output[] = [
  { kind: "decision", icon: "check", titleAr: "توصية · الأسعار", titleEn: "", actionAr: "راجع سعر الثلاجة اليوم", detailAr: "أو توصيل وتركيب مجاني بدل كسر السعر", status: "concept", badgeAr: REAL_BADGE, stampAr: "جاهزة للتنفيذ", alert: warn("الأسعار", "إكسترا: نفس ثلاجتك بـ ٣٬٢٩٩", "سعرك ٣٬٦٩٩ · فرق ٤٠٠ ر.س") },
  { kind: "decision", icon: "check", titleAr: "توصية · المنصات", titleEn: "", actionAr: "جهّز عرض القلايات قبل الويكند", detailAr: "«قلاية هوائية» ٢٧ ألف بحث شهريًا", status: "concept", badgeAr: REAL_BADGE, stampAr: "جاهزة للتنفيذ", alert: warn("المنصات", "أمازون: قلاية فيليبس ٦٤٠ بدل ١٬١٩٩", "قوقل يعلّمها «سعر مخفَّض»") },
  { kind: "decision", icon: "check", titleAr: "توصية · الإعلانات", titleEn: "", actionAr: "ابرز سعر منقي الهواء في إعلانك", detailAr: "أنت أرخص… خلّ العميل يعرف", status: "concept", badgeAr: REAL_BADGE, stampAr: "جاهزة للتنفيذ", alert: { titleAr: "فرصة · منقي هواء AC4220", titleEn: "", actionAr: "سعرك ١٬٦٩٩ · إكسترا ٢٬٠٩٩", detailAr: "أنت أرخص بـ ٤٠٠ ر.س" } },
];

export const alsaifRealFaults: NonNullable<FilmConfig["faults"]> = [
  { roleAr: "مدير المتجر الإلكتروني", labelAr: "نفس ثلاجتك عند إكسترا أرخص بـ ٤٠٠ ر.س", subAr: "RS57DG4000M9ZA · ١٩ ديسمبر" },
  { roleAr: "مدير المبيعات", labelAr: "السبيعي يبيع نفس ثلاجتك بـ ٣٢٩ أقل", subAr: "RT58K7050 · ١٩ ديسمبر" },
  { roleAr: "مدير التسويق", labelAr: "أمازون ينزّل قلاية فيليبس لـ ٦٤٠ بدل ١٬١٩٩", subAr: "و«قلاية هوائية» ٢٧ ألف بحث شهريًا" },
];

export const forAlsaifReal = (c: FilmConfig): FilmConfig => ({
  ...c, client: ALSAIF_CLIENT, sources: alsaifRealSources, outputs: alsaifRealOutputs, faults: alsaifRealFaults,
  conceptNoteAr: "بيانات حقيقية: Google Shopping و Google Ads عبر DataForSEO · السعودية · ١٩ ديسمبر ٢٠٢٦ — التوصيات مقترحة",
  conceptNoteEn: "Real data · Google Shopping & Google Ads via DataForSEO · 19 Dec 2026 · recommendations are suggestions",
});
