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
