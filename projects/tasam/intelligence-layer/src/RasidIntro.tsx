/**
 * «الراصد» (Agent 007): code-built prototype of the noir intro, ~10s.
 * The user's character (Mixamo Ch33 + rig2 from their pack) at the centre of a far ring of floating mirror-glass panels.
 * Every panel carries a real, dated finding (Google Shopping / Google Ads via DataForSEO, Dec 2026). Thin data beams
 * arc from each competitor panel to the client panel; light pulses travel along them when the agent points at the client
 * as a partner (never aims at it), and the client panel lights up with the real price gaps.
 * The camera orbits 360°. Pistol stays hidden; no cigar in this cut.
 */
import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { ThreeCanvas } from "@remotion/three";
import { AbsoluteFill, Audio, OffthreadVideo, Sequence, continueRender, delayRender, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { MeshReflectorMaterial } from "@react-three/drei";
import { buildAgent } from "./three/rased/rig2";
import { arabic, mono, text } from "./fonts";
import { applyCamera } from "./camera";

const MAIN = 1070;
/** TAWSAM opening: the approved «أفق الحسم» intro, then crossing 08 «ما بعد الأفق» through the mark into the decision
 * room (both captured frame-exact from Tawsam-edu, never redrawn); it dissolves into the agent's room */
const OPEN = 528; // cut as the camera enters the logo bar, before the old Tawsam-edu room builds
export const RASID_DURATION = OPEN + MAIN;
export type RasidTransition = "smoke" | "dive";
/** how the shootout ends: spin + holster, blow the muzzle smoke, blow then spin, or a cigar drag and exhale */
export type RasidEnding = "spin" | "blow" | "spinblow" | "cigar" | "light";
const ORANGE = "#FF8A1F", PAPER = "#E9E6DF", ICE = "#7FD4FF", AMBER = "#FFB347";
const clamp = (v: number) => Math.max(0, Math.min(1, v));
const prog = (f: number, a: number, b: number) => clamp((f - a) / (b - a));
const ease = (t: number) => t * t * (3 - 2 * t);

type Card = { name: string; line1: string; line2: string; me?: boolean };
const CARDS: Card[] = [
  { name: "إكسترا", line1: "RT38CG6420 · ٢٬٥٠٩ ر.س", line2: "موثّق · ١٩ ديسمبر" },
  { name: "السبيعي", line1: "RT58K7050 · ٣٬٥٧٠ ر.س", line2: "موثّق · ١٩ ديسمبر" },
  { name: "نون", line1: "قلاية NA230 · ٤٠٢ ر.س", line2: "موثّق · ١٩ ديسمبر" },
  { name: "السيف غاليري", line1: "العميل · شريك", line2: "٥٥٠ ألف بحث شهريًا", me: true },
  { name: "أمازون", line1: "قلاية ٦٤٠ بدل ١٬١٩٩", line2: "موثّق · ١٩ ديسمبر" },
  { name: "ساكو", line1: "٤٥٠ ألف بحث شهريًا", line2: "موثّق · Google Ads" },
  { name: "المنيع", line1: "٤٥٠ ألف بحث شهريًا", line2: "موثّق · Google Ads" },
];
const RING = 4.9;
// constellation build timing (frames of the Rasid scene); mirrored in scripts/make-build-sfx.py
const BUILD_PANEL0 = 34, BUILD_RING = 28, BUILD_RING0 = 44, BUILD_RING_STEP = 1.5;
const PW = 2.4, PH = 1.58;
const ME = CARDS.findIndex((c) => c.me);
const TAU = Math.PI * 2;
/** the shooting run: competitors in ring order, starting next to the client on one side and ending next to it on the other */
const TGT = [4, 5, 6, 0, 1, 2];
const SHOTS = [214, 236, 255, 271, 284, 295];
const yawOfCard = (i: number) => (i / CARDS.length) * TAU - (i > ME ? TAU : 0);
const TY = TGT.map(yawOfCard);
const ME_Y = (ME / CARDS.length) * TAU;
const HIT: Record<number, number> = Object.fromEntries(TGT.map((i, k) => [i, SHOTS[k] + 1]));
const yawAt = (f: number) => {
  let y = TY[0] * ease(prog(f, 182, 206));
  for (let k = 1; k < TGT.length; k++) y += (TY[k] - TY[k - 1]) * ease(prog(f, SHOTS[k - 1] + 4, SHOTS[k] - 2));
  return y + (ME_Y - TY[TY.length - 1]) * ease(prog(f, 302, 328));
};
const AMBER_HIT = 306; // the amber point blooms in tawsam-open.mp4 (frames 304-312)
const SWAP = 470; // the radar scene starts here (behind the smoke or the gold flash)
const RADAR_T0 = SWAP + 60, RADAR_MOVE = 16, RADAR_HOLD = 50; // radar stops: ~1.7 s on each panel
const TITLE_AT = RADAR_T0 + 7 * (RADAR_MOVE + RADAR_HOLD) + 4;

/** the radar after the shootout: real Google Shopping findings for the client, 19 Dec 2026, exact model match only */
type Radar = { name: string; model: string; l1: string; l2: string; tone: "warn" | "good" | "even" | "me" };
const RADAR: Radar[] = [
  { name: "ثلاجة سامسونج ٥٦٤ لتر", model: "RS57DG4000M9ZA", l1: "السيف ٣٬٦٩٩ · إكسترا ٣٬٢٩٩", l2: "أغلى بـ ٤٠٠ ر.س", tone: "warn" },
  { name: "فريزر هايسنس ٢٩٧ لتر", model: "CHF300DD", l1: "السيف ١٬٣٩٩ · الشويرد ١٬٢٥٤", l2: "أغلى بـ ١٤٥ ر.س", tone: "warn" },
  { name: "منقي هواء فيليبس", model: "AC4220", l1: "السيف ١٬٦٩٩ · إكسترا ٢٬٠٩٩", l2: "أرخص بـ ٤٠٠ ر.س", tone: "good" },
  { name: "السيف غاليري", model: "RADAR · 50 SKU", l1: "رادار اليوم · ٥٠ منتج", l2: "١٣ تطابق دقيق بالموديل", tone: "me" },
  { name: "خلاط كينوود ١٥٠٠ واط", model: "OWBLM92", l1: "السيف ٩٩٩ بدل ١٬٢٩٩", l2: "ما ظهر منافس بنفس الموديل", tone: "good" },
  { name: "تلفزيون سامسونج ٥٥ بوصة", model: "UA55M80HAUXSA", l1: "السيف ٢٬٣٩٩", l2: "ما ظهر منافس بنفس الموديل", tone: "good" },
  { name: "منقي هواء فيليبس", model: "AC4220", l1: "السيف ١٬٦٩٩ · نون ١٬٦٨٣٫٥٥", l2: "الفرق ١٥ ر.س فقط", tone: "even" },
];
const MINT = "#7CFFB2", RED = "#FF7A5C";

/** everything client-specific: the opening files, the client's reveal, the radar after the shootout, the source lines */
export type RasidBrand = { cards: Card[]; radar: Radar[]; reveal: [string, string]; logo?: string; footA: string; footB: string; radarTag: string };
export const ALSAIF_BRAND: RasidBrand = {
  cards: CARDS, radar: RADAR, logo: "client/alsaif-gallery-icon.png",
  reveal: ["فرصة اليوم:", "ثلاجتين بنفس الموديل · أغلى بـ ٩٠ و٣٢٩ ر.س"],
  footA: "الراصد قيد التطوير — بيانات البطاقات حقيقية: Google Shopping و Google Ads · السعودية · ديسمبر ٢٠٢٦ · الإطلاق مشهد رمزي",
  footB: "أسعار حقيقية · Google Shopping السعودية · ١٩ ديسمبر ٢٠٢٦ · ٥٠ منتج من كتالوج السيف · تطابق دقيق بالموديل فقط",
  radarTag: "GOOGLE SHOPPING · 19 DEC 2026",
};
/** «عنوان القهوة»: Google Maps ratings, Riyadh, 19 Dec 2026 07:18 UTC via DataForSEO; neighbours = nearest cafes with 100+ reviews within 1 km */
export const QAHWA_BRAND: RasidBrand = {
  cards: [
    { name: "تي رود", line1: "٤٫٤ ★ · ٢٬٣٩٨ تقييم", line2: "على بعد ٩٨ م من فرع الفيحاء" },
    { name: "قهوة رووف", line1: "٤٫٧ ★ · ٧٠٢ تقييم", line2: "على بعد ١٢٨ م من فرع الفيحاء" },
    { name: "تيم هورتنز", line1: "٤٫٦ ★ · ٧٣١ تقييم", line2: "على بعد ٢٢٠ م من فرع المرسلات" },
    { name: "عنوان القهوة", line1: "العميل · شريك", line2: "الفيحاء ٤٫١ ★ · ٤٬٢٢٠ تقييم", me: true },
    { name: "بلاك ستامب", line1: "٤٫٦ ★ · ٩٨٤ تقييم", line2: "على بعد ١٣٤ م من فرع الريان" },
    { name: "درايف كوفي", line1: "٤٫٨ ★ · ١٧٤ تقييم", line2: "على بعد ٧ م من فرع عتيقة" },
    { name: "ورمشا", line1: "٤٫٥ ★ · ٤٬٣٥١ تقييم", line2: "على بعد ١٧٥ م من فرع الريان" },
  ],
  radar: [
    { name: "فرع الفيحاء", model: "4.1 · 4,220", l1: "٤٫١ ★ · ٤٬٢٢٠ تقييم", l2: "قهوة رووف ٤٫٧ على بعد ١٢٨ م", tone: "warn" },
    { name: "فرع المرسلات", model: "4.2 · 1,968", l1: "٤٫٢ ★ · ١٬٩٦٨ تقييم", l2: "٣ كافيهات أعلى منه خلال ٢٨٠ م", tone: "warn" },
    { name: "فرع العروبة", model: "4.4 · 1,697", l1: "٤٫٤ ★ · ١٬٦٩٧ تقييم", l2: "أعلى من دانكن (٤٫٣) · أقل من برو كرو (٤٫٦)", tone: "even" },
    { name: "عنوان القهوة", model: "RADAR · 20 BRANCHES", l1: "رادار الرياض · ٢٠ فرع", l2: "١٧ فرع جنبه كافيه تقييمه أعلى", tone: "me" },
    { name: "فرع الصفا", model: "3.5 · 200", l1: "٣٫٥ ★ · ٢٠٠ تقييم", l2: "أقل فرع تقييمًا في العينة", tone: "warn" },
    { name: "فرع العزيزية", model: "4.6 · 154", l1: "٤٫٦ ★ · ١٥٤ تقييم", l2: "أعلى من سما كافيه (٤٫٥)", tone: "good" },
    { name: "فرع الربوة", model: "4.4 · 965", l1: "٤٫٤ ★ · ٩٦٥ تقييم", l2: "تيم هورتنز ودوكة ٤٫٥ بجنبه", tone: "even" },
  ],
  reveal: ["فرصة اليوم:", "١٧ من ٢٠ فرع جنبه كافيه تقييمه أعلى"],
  footA: "الراصد قيد التطوير — بيانات البطاقات حقيقية: Google Maps · الرياض · ١٩ ديسمبر ٢٠٢٦ · الإطلاق مشهد رمزي",
  footB: "تقييمات حقيقية · Google Maps · الرياض · ١٩ ديسمبر ٢٠٢٦ · أكثر ٢٠ فرع تقييمًا · المنافس: أقرب كافيه بـ ١٠٠ تقييم فأكثر ضمن ١ كم",
  radarTag: "GOOGLE MAPS · RIYADH · 19 DEC 2026",
};
const cardPos = (i: number): THREE.Vector3 => {
  const a = (i / CARDS.length) * Math.PI * 2;
  return new THREE.Vector3(Math.sin(a) * RING, 1.95 + (i % 2 ? 0.45 : -0.1), Math.cos(a) * RING);
};

/** projected-glass panel faces: transparent canvases with glowing text, drawn once fonts and the client logo are ready */
type Tex = { face: THREE.CanvasTexture[]; radar: THREE.CanvasTexture[]; reveal: THREE.CanvasTexture; halo: THREE.CanvasTexture; sweep: THREE.CanvasTexture[]; crack: THREE.CanvasTexture; smoke: THREE.CanvasTexture; floor: THREE.CanvasTexture };
const useGlassTextures = (brand: RasidBrand) => {
  const [tex, setTex] = useState<Tex | null>(null);
  const [handle] = useState(() => delayRender("rasid glass"));
  useEffect(() => {
    const logo = new Image();
    if (brand.logo) logo.src = staticFile(brand.logo);
    Promise.all([
      document.fonts.load(`700 60px "${text}"`, "السيف"),
      document.fonts.load(`500 40px "${text}"`, "ر.س"),
      document.fonts.load(`400 30px "${mono}"`, "RT38"),
      brand.logo ? new Promise((r) => { logo.onload = r; logo.onerror = r; }) : Promise.resolve(),
    ]).then(() => {
      const W = 1024, H = 672;
      const mk = (draw: (g: CanvasRenderingContext2D) => void) => {
        const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
        const g = cv.getContext("2d")!; draw(g);
        const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
      };
      const panel = (g: CanvasRenderingContext2D, glow: string, tint: string) => {
        const bg = g.createLinearGradient(0, 0, W, H); bg.addColorStop(0, tint); bg.addColorStop(1, "rgba(0,0,0,0.0)");
        g.fillStyle = bg; g.fillRect(0, 0, W, H);
        g.shadowColor = glow; g.shadowBlur = 26; g.strokeStyle = glow; g.lineWidth = 4; g.strokeRect(14, 14, W - 28, H - 28);
        g.shadowBlur = 0; g.globalAlpha = 0.35; g.lineWidth = 2; g.strokeRect(34, 34, W - 68, H - 68); g.globalAlpha = 1;
        // scan lines
        g.fillStyle = "rgba(255,255,255,0.035)"; for (let y = 40; y < H - 40; y += 6) g.fillRect(40, y, W - 80, 1);
      };
      const glowText = (g: CanvasRenderingContext2D, s: string, x: number, y: number, font: string, color: string, blur = 18) => {
        g.font = font; g.fillStyle = color; g.shadowColor = color; g.shadowBlur = blur; g.fillText(s, x, y); g.shadowBlur = 0;
      };
      const face = brand.cards.map((c, i) => mk((g) => {
        const me = !!c.me, glow = me ? AMBER : ICE;
        panel(g, glow, me ? "rgba(255,150,40,0.16)" : "rgba(120,200,255,0.10)");
        if (me && logo.naturalWidth) { g.shadowColor = AMBER; g.shadowBlur = 30; g.drawImage(logo, 70, 70, 190, 190); g.shadowBlur = 0; }
        g.direction = "rtl"; g.textAlign = "right";
        glowText(g, c.name, W - 70, 150, `700 ${c.name.length > 9 ? 84 : 96}px "${text}"`, me ? AMBER : "#FFFFFF", 24);
        glowText(g, c.line1, W - 70, 300, `500 62px "${text}"`, me ? "#FFE2BC" : "#D8F2FF", 14);
        glowText(g, c.line2, W - 70, 380, `400 ${c.line2.length > 26 ? 36 : 40}px "${text}"`, me ? "rgba(255,226,188,0.75)" : "rgba(216,242,255,0.7)", 8);
        g.direction = "ltr"; g.textAlign = "left";
        glowText(g, me ? "CLIENT · PARTNER" : "VERIFIED · 19 DEC 2026", 70, H - 70, `400 30px "${mono}"`, glow, 10);
        g.textAlign = "right"; glowText(g, me ? "TAWSAM · RASID" : `FILE 00${i + 1}`, W - 70, H - 70, `400 30px "${mono}"`, glow, 10);
      }));
      const radar = brand.radar.map((c) => mk((g) => {
        const me = c.tone === "me", glow = me ? AMBER : ICE;
        const col = c.tone === "warn" ? RED : c.tone === "good" ? MINT : me ? AMBER : "#FFFFFF";
        panel(g, glow, me ? "rgba(255,150,40,0.18)" : "rgba(120,200,255,0.10)");
        if (me && logo.naturalWidth) { g.shadowColor = AMBER; g.shadowBlur = 30; g.drawImage(logo, 70, 70, 170, 170); g.shadowBlur = 0; }
        g.direction = "rtl"; g.textAlign = "right";
        glowText(g, c.name, W - 70, 150, `700 ${me ? 92 : 74}px "${text}"`, me ? AMBER : "#FFFFFF", 22);
        glowText(g, c.l1, W - 70, 285, `500 54px "${text}"`, me ? "#FFE2BC" : "#D8F2FF", 12);
        glowText(g, c.l2, W - 70, 420, `700 ${c.l2.length > 30 ? 40 : c.l2.length > 18 ? 50 : 70}px "${text}"`, col, 26);
        g.direction = "ltr"; g.textAlign = "left";
        glowText(g, brand.radarTag, 70, H - 70, `400 28px "${mono}"`, glow, 10);
        g.textAlign = "right"; glowText(g, c.model, W - 70, H - 70, `400 28px "${mono}"`, glow, 10);
      }));
      const crack = mk((g) => {
        const cx = W * 0.42, cy = H * 0.46, rnd = (k: number) => { const x = Math.sin(k * 91.7 + 13.1) * 43758.5453; return x - Math.floor(x); };
        g.strokeStyle = "rgba(255,255,255,0.9)"; g.shadowColor = "#ffffff"; g.shadowBlur = 8; g.lineCap = "round";
        for (let k = 0; k < 15; k++) {
          let a = (k / 15) * Math.PI * 2 + rnd(k) * 0.3, x = cx, y = cy; g.lineWidth = 3.2; g.beginPath(); g.moveTo(x, y);
          for (let j = 0; j < 7; j++) { a += (rnd(k * 7 + j) - 0.5) * 0.5; const L = 40 + rnd(k + j * 3) * 70; x += Math.cos(a) * L; y += Math.sin(a) * L; g.lineTo(x, y); g.lineWidth = Math.max(0.8, 3.2 - j * 0.4); }
          g.stroke();
        }
        g.lineWidth = 1.6;
        for (const R of [46, 110, 190]) { g.beginPath(); for (let k = 0; k <= 15; k++) { const a = (k / 15) * Math.PI * 2, rr = R * (0.85 + rnd(k + R) * 0.3); if (k === 0) g.moveTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); else g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } g.stroke(); }
        const r = g.createRadialGradient(cx, cy, 0, cx, cy, 60); r.addColorStop(0, "rgba(255,255,255,0.9)"); r.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = r; g.fillRect(0, 0, W, H);
      });
      const smoke = mk((g) => {
        const rnd = (k: number) => { const x = Math.sin(k * 51.3 + 7.7) * 43758.5453; return x - Math.floor(x); };
        for (let k = 0; k < 26; k++) {
          const x = W / 2 + (rnd(k) - 0.5) * W * 0.4, y = H / 2 + (rnd(k + 40) - 0.5) * H * 0.4, R = 90 + rnd(k + 80) * 170;
          const r = g.createRadialGradient(x, y, 0, x, y, R); r.addColorStop(0, "rgba(255,255,255,0.16)"); r.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = r; g.fillRect(0, 0, W, H);
        }
      });
      const floor = (() => {
        const cv = document.createElement("canvas"); cv.width = cv.height = 1024; const g = cv.getContext("2d")!;
        const c = 512, cg = (g as any).createConicGradient ? (g as any).createConicGradient(0, c, c) : null;
        if (cg) { cg.addColorStop(0, "rgba(127,212,255,0.55)"); cg.addColorStop(0.12, "rgba(127,212,255,0)"); cg.addColorStop(1, "rgba(127,212,255,0)"); g.fillStyle = cg; g.beginPath(); g.arc(c, c, 510, 0, Math.PI * 2); g.fill(); }
        g.strokeStyle = "rgba(127,212,255,0.45)"; g.lineWidth = 3;
        for (const R of [170, 340, 505]) { g.beginPath(); g.arc(c, c, R, 0, Math.PI * 2); g.stroke(); }
        g.lineWidth = 1.5; for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; g.beginPath(); g.moveTo(c, c); g.lineTo(c + Math.cos(a) * 505, c + Math.sin(a) * 505); g.stroke(); }
        const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
      })();
      const reveal = mk((g) => {
        g.direction = "rtl"; g.textAlign = "right";
        glowText(g, brand.reveal[0], W - 70, 470, `700 52px "${text}"`, "#FFFFFF", 22);
        glowText(g, brand.reveal[1], W - 70, 550, `500 44px "${text}"`, AMBER, 20);
      });
      const halo = mk((g) => {
        const r = g.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, W / 2);
        r.addColorStop(0, "rgba(255,255,255,0.55)"); r.addColorStop(0.45, "rgba(255,255,255,0.12)"); r.addColorStop(1, "rgba(255,255,255,0)");
        g.fillStyle = r; g.fillRect(0, 0, W, H);
      });
      const sweep = CARDS.map(() => {
        const t = mk((g) => {
          const l = g.createLinearGradient(0, 0, W, 0);
          l.addColorStop(0, "rgba(255,255,255,0)"); l.addColorStop(0.44, "rgba(255,255,255,0)"); l.addColorStop(0.5, "rgba(255,255,255,0.5)"); l.addColorStop(0.56, "rgba(255,255,255,0)"); l.addColorStop(1, "rgba(255,255,255,0)");
          g.fillStyle = l; g.fillRect(0, 0, W, H);
        });
        t.wrapS = THREE.RepeatWrapping; return t;
      });
      setTex({ face, radar, reveal, halo, sweep, crack, smoke, floor });
      continueRender(handle);
    });
  }, [handle, brand]);
  return tex;
};

/** a fine glowing data beam (thin tube, so it reads at any resolution) arcing over the agent, drawn progressively */
const Beam: React.FC<{ curve: THREE.CatmullRomCurve3; t: number; color: string; opacity: number }> = ({ curve, t, color, opacity }) => {
  const geo = useMemo(() => new THREE.TubeGeometry(curve, 120, 0.007, 6, false), [curve]);
  const n = geo.index ? geo.index.count : 0;
  geo.setDrawRange(0, Math.floor((n * t) / 6) * 6);
  if (t <= 0) return null;
  return (
    <mesh geometry={geo}>
      <meshBasicMaterial color={color} transparent opacity={opacity} blending={THREE.AdditiveBlending} depthWrite={false} fog={false} toneMapped={false} />
    </mesh>
  );
};

type AgentRig = ReturnType<typeof buildAgent>;

/** noir grade on the character: everything to luminance (only the threads and the client card keep colour) */
const noir = (m: THREE.Material) => {
  m.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace("#include <dithering_fragment>", "#include <dithering_fragment>\n  gl_FragColor.rgb = vec3(dot(gl_FragColor.rgb, vec3(0.299, 0.587, 0.114)));");
  };
  m.needsUpdate = true;
};

/** the user's character (Mixamo Ch33 + clips, rig2 from their «الراصد» pack), loaded once per tab outside the 3D root */
const useAgent = () => {
  const [agent, setAgent] = useState<AgentRig | null>(null);
  const [handle] = useState(() => delayRender("rased agent"));
  useEffect(() => {
    new GLTFLoader().loadAsync(staticFile("rased/agent007.glb")).then((gltf) => {
      const A = buildAgent(gltf);
      for (const o of [A.root, A.hat, A.gun]) o.traverse((n: THREE.Object3D) => { const m = (n as THREE.Mesh).material; if (m) (Array.isArray(m) ? m : [m]).forEach(noir); });
      A.st.gunHidden = true;
      setAgent(A);
      continueRender(handle);
    }).catch((e) => { console.error(e); continueRender(handle); });
  }, [handle]);
  return agent;
};

const V3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const camOrbit = (phi: number, r: number, h: number): [number, number, number] => [Math.sin(phi) * r, h, Math.cos(phi) * r];

/** camera for a frame: orbit → over the right shoulder for the shootout → front three-quarter for the smoke → transition → radar orbit */
const cameraAt = (frame: number, tr: RasidTransition, mePos: THREE.Vector3, ending: RasidEnding = "spin") => {
  const yaw = yawAt(frame), f = V3(Math.sin(yaw), 0, Math.cos(yaw));
  const phiA = -0.35 + ease(prog(frame, 0, 200)) * TAU;
  let pos = V3(...camOrbit(phiA, 2.5 + 3.6 * (1 - ease(prog(frame, 0, 80))), 1.45 + 0.6 * (1 - ease(prog(frame, 0, 80))) + 0.3 * Math.sin(prog(frame, 0, 200) * Math.PI)));
  let tgt = V3(0, 1.35, 0);
  // over the right shoulder, so the muzzle always points away from the viewer
  const w1 = ease(prog(frame, 185, 212));
  if (w1 > 0) {
    const p1 = V3(...camOrbit(yaw + 2.45 + TAU, 2.0, 1.72)), t1 = V3(0, 1.45, 0).addScaledVector(f, 1.3);
    pos.lerp(p1, w1); tgt.lerp(t1, w1);
  }
  // front three-quarter for the hat touch and the smoke
  const w2 = ease(prog(frame, 318, 348));
  if (w2 > 0) {
    const p2 = V3(...camOrbit(yaw + 0.75 + TAU, 1.7 - 0.25 * prog(frame, 360, 440), 1.62)), t2 = V3(0, 1.58, 0).addScaledVector(f, 0.15);
    pos.lerp(p2, w2); tgt.lerp(t2, w2);
  }
  if (frame < SWAP) {
    if (tr === "dive") {
      // rise behind him and fly straight into the glowing client panel
      const d = ease(prog(frame, 420, SWAP));
      if (d > 0) {
        const p0 = V3(...camOrbit(ME_Y + 0.75, 1.45, 1.62)), back = V3(Math.sin(ME_Y), 0, Math.cos(ME_Y));
        const curve = new THREE.CatmullRomCurve3([p0, V3(0, 2.2, 0).addScaledVector(back, -0.9), mePos.clone().multiplyScalar(0.55).setY(2.1), mePos.clone(), mePos.clone().multiplyScalar(1.25)]);
        pos = curve.getPoint(d); tgt = tgt.clone().lerp(mePos.clone().multiplyScalar(1.6), ease(prog(frame, 420, 440)));
      }
    } else {
      // dark: the camera sinks low in front of him, then cranes up over the hat into the dark
      const lit = ending === "light"; // hold low and close on the face while the flame lights it, crane up after
      const d1 = ease(prog(frame, lit ? 378 : 372, lit ? 414 : 420)), d2 = ease(prog(frame, lit ? 446 : 420, SWAP));
      const lowP = V3(...camOrbit(yaw + 0.55 + TAU, lit ? 1.25 : 1.85, lit ? 1.3 : 1.05)), lowT = V3(0, 1.55, 0).addScaledVector(f, 0.1);
      const highP = V3(...camOrbit(yaw + 0.25 + TAU, 0.9, 3.7)), highT = V3(0, 1.1, 0).addScaledVector(f, 0.15);
      pos = pos.clone().lerp(lowP, d1).lerp(highP, d2); tgt = tgt.clone().lerp(lowT, d1).lerp(highT, d2);
    }
    return { pos, tgt };
  }
  // radar: a full 360° around the agent with the real findings on the glass
  // radar: a full 360° in seven stops, holding on each panel long enough to read it
  let steps = 0;
  for (let k = 0; k < CARDS.length; k++) steps += ease(prog(frame, RADAR_T0 + k * (RADAR_MOVE + RADAR_HOLD), RADAR_T0 + k * (RADAR_MOVE + RADAR_HOLD) + RADAR_MOVE));
  const phiD = ME_Y + Math.PI + (TAU / CARDS.length) * steps;
  // look straight at the panel, with the agent off to the side (never between the lens and the numbers)
  const look = V3(Math.sin(phiD - Math.PI), 0, Math.cos(phiD - Math.PI)).multiplyScalar(RING * 0.8).setY(2.05);
  const intro = 1 - ease(prog(frame, SWAP, RADAR_T0));
  return { pos: V3(...camOrbit(phiD + 0.5, 1.45 + 1.2 * intro, 1.95 + 0.3 * intro)), tgt: look };
};

const Scene: React.FC<{ tex: Tex; agent: AgentRig; tr: RasidTransition; mode?: "film" | "portrait"; ending?: RasidEnding }> = ({ tex, agent, tr, mode = "film", ending = "spin" }) => {
  const pm = mode === "portrait";
  const cf = useCurrentFrame();
  const frame = pm ? PORTRAIT_F0 : cf; // portrait: the scene holds still, only the agent moves
  const { camera, size, gl } = useThree();
  const portrait = size.height > size.width;
  const pos = useMemo(() => CARDS.map((_, i) => cardPos(i)), []);
  const mePos = pos[ME];
  const cam = pm ? { pos: V3(0, 1.62, 3.3), tgt: V3(0, 1.38, 0) } : cameraAt(frame, tr, mePos, ending);
  applyCamera(camera as THREE.PerspectiveCamera, { pos: cam.pos.toArray() as [number, number, number], target: cam.tgt.toArray() as [number, number, number], fov: portrait ? 72 : 50 }, size.width / size.height);

  const env = useMemo(() => { const pm = new THREE.PMREMGenerator(gl); const e = pm.fromScene(new RoomEnvironment(), 0.04).texture; pm.dispose(); return e; }, [gl]);
  // the room goes dark while he covers his face, and comes back for the radar
  const dark = frame < SWAP ? ease(prog(frame, ending === "cigar" ? 436 : ending === "light" ? 400 : 412, ending === "light" ? 430 : 462)) : 1 - ease(prog(frame, SWAP, SWAP + 30));
  const lights = prog(frame, 6, 50) * (1 - 0.88 * dark);
  const radarOn = frame >= SWAP;
  const curves = useMemo(() => pos.map((p) => new THREE.CatmullRomCurve3([p.clone().setY(p.y + PH / 2), new THREE.Vector3(p.x * 0.35, 3.6, p.z * 0.35), new THREE.Vector3(mePos.x * 0.35, 3.4, mePos.z * 0.35), mePos.clone().setY(mePos.y + PH / 2)])), [pos, mePos]);
  const dust = useMemo(() => {
    const n = 420, a = new Float32Array(n * 3), rnd = (k: number) => { const x = Math.sin(k * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
    for (let k = 0; k < n; k++) { const rr = Math.sqrt(rnd(k)) * 1.7, th = rnd(k + 999) * Math.PI * 2; a[k * 3] = Math.cos(th) * rr; a[k * 3 + 1] = rnd(k + 555) * 4.2; a[k * 3 + 2] = Math.sin(th) * rr; }
    return a;
  }, []);
  const dustGeo = useMemo(() => new THREE.BufferGeometry(), []);
  const drift = dust.map((v, k) => (k % 3 === 1 ? (v + frame * 0.0035) % 4.2 : v + Math.sin(frame * 0.01 + k) * 0.02));
  dustGeo.setAttribute("position", new THREE.BufferAttribute(drift, 3));

  // ---- constellation build: stars fly in, settle on each panel's corners and on the floor ring, and draw the room in lines
  // (timings mirror scripts/make-build-sfx.py so the chimes land on the arrivals)
  const build = useMemo(() => {
    type Node = { from: THREE.Vector3; to: THREE.Vector3; t0: number; t1: number; f0: number; f1: number; amber: boolean };
    const nodes: Node[] = [], segs: [number, number, number, number][] = [];
    const rnd = (k: number) => { const x = Math.sin(k * 78.233 + 12.9898) * 43758.5453; return x - Math.floor(x); };
    const far = (k: number) => { const th = rnd(k) * TAU, r = 7 + rnd(k + 7.3) * 5; return V3(Math.cos(th) * r, 0.5 + rnd(k + 13.1) * 5.5, Math.sin(th) * r); };
    pos.forEach((p, i) => {
      const ry = Math.atan2(p.x, p.z) + Math.PI, arrive = BUILD_PANEL0 + i * 14, f0 = 64 + i * 14, f1 = 86 + i * 14;
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([sx, sy], c) => {
        const local = V3(sx * PW / 2, sy * PH / 2, 0).applyAxisAngle(V3(0, 1, 0), ry);
        nodes.push({ from: far(i * 10 + c), to: p.clone().add(local), t0: 6 + i * 4 + c * 2, t1: arrive + c, f0, f1, amber: i === ME });
      });
      for (let c = 0; c < 4; c++) segs.push([i * 4 + c, i * 4 + ((c + 1) % 4), f0, f1]);
    });
    const R0 = nodes.length;
    for (let k = 0; k < BUILD_RING; k++) {
      const a = (k / BUILD_RING) * TAU;
      nodes.push({ from: far(200 + k), to: V3(Math.sin(a) * RING, 0.02, Math.cos(a) * RING), t0: 8 + (k % 7) * 3, t1: BUILD_RING0 + k * BUILD_RING_STEP, f0: 150, f1: 186, amber: false });
    }
    for (let k = 0; k < BUILD_RING; k++) segs.push([R0 + k, R0 + ((k + 1) % BUILD_RING), 150, 186]);
    pos.forEach((p, i) => {
      const a = Math.atan2(p.x, p.z), k = Math.round((((a / TAU) % 1) + 1) % 1 * BUILD_RING) % BUILD_RING;
      segs.push([R0 + k, i * 4, 150, 186], [R0 + k, i * 4 + 1, 150, 186]);
    });
    return { nodes, segs };
  }, [pos]);
  const buildGeo = useMemo(() => new THREE.BufferGeometry(), []);
  const buildOn = frame < 190 && !pm;
  const np = buildOn ? build.nodes.map((n) => { const u = ease(prog(frame, n.t0, n.t1)); const P = n.from.clone().lerp(n.to, u); P.y += Math.sin(Math.PI * u) * 0.5; return P; }) : [];
  if (buildOn) {
    const P = new Float32Array(build.segs.length * 6), C = new Float32Array(build.segs.length * 6);
    const ice = new THREE.Color(ICE), amb = new THREE.Color(AMBER);
    build.segs.forEach(([a, b, f0, f1], j) => {
      const s0 = Math.max(build.nodes[a].t1, build.nodes[b].t1), draw = ease(prog(frame, s0, s0 + 10));
      const alpha = draw * (1 - prog(frame, f0, f1)) * 0.95;
      const A = np[a], B = np[a].clone().lerp(np[b], draw), col = build.nodes[a].amber && build.nodes[b].amber ? amb : ice;
      P.set([A.x, A.y, A.z, B.x, B.y, B.z], j * 6);
      C.set([col.r * alpha, col.g * alpha, col.b * alpha, col.r * alpha, col.g * alpha, col.b * alpha], j * 6);
    });
    buildGeo.setAttribute("position", new THREE.BufferAttribute(P, 3));
    buildGeo.setAttribute("color", new THREE.BufferAttribute(C, 3));
  }

  // ---- the agent's performance
  // portrait: clip time eases forward and back, so the loop is seamless and the motion slow and smooth
  const t = pm ? PORTRAIT_T0 + PORTRAIT_SWAY * (1 - Math.cos((2 * Math.PI * cf) / PORTRAIT_DURATION)) / 2 : frame / 30;
  const st = agent.st as any; // rig state is untyped JS
  st.point = 0; st.pointAimK = 0; st.pointAt = null;
  st.lookAround = 0.7 * prog(frame, 60, 90) * (1 - prog(frame, 160, 180));
  // glide the gaze from panel to panel (a hard switch every 14 frames made the head jump)
  const gu = Math.max(0, Math.min(CARDS.length - 1, (frame - 40) / 14)), g0 = Math.floor(gu), g1 = Math.min(CARDS.length - 1, g0 + 1);
  st.look = pos[g0].clone().lerp(pos[g1], ease(gu - g0)); st.lookK = 0.8 * prog(frame, 50, 70) * (1 - prog(frame, 165, 180));
  st.yaw = yawAt(frame);
  st.turning = Math.sin(Math.PI * prog(frame, 182, 206)) * 0.8 + Math.sin(Math.PI * prog(frame, 302, 328)) * 0.5;
  // quick draw on the spin, two-hand aim, panel to panel
  st.gunHidden = frame < 188;
  let aim = pos[TGT[0]].clone();
  for (let k = 1; k < TGT.length; k++) aim.lerp(pos[TGT[k]], ease(prog(frame, SHOTS[k - 1] + 4, SHOTS[k] - 2)));
  st.aim = aim;
  st.aimK = ease(prog(frame, 194, 210)) * (1 - ease(prog(frame, 300, 322)));
  const last = [...SHOTS].reverse().find((s) => frame >= s);
  st.recoil = last !== undefined ? Math.exp(-(frame - last) / 2.5) : 0;
  if (frame >= 322) { st.look = mePos.clone(); st.lookK = prog(frame, 318, 334) * (1 - prog(frame, 366, 380)); }
  // ---- the ending after the last shot (variants for the client to choose from)
  st.blow = 0; st.blowLook = 0; st.puff = 0; st.spinK = 0; st.spinE = 0; st.holster = 0; st.cigarOn = 0; st.cigarLift = 0; st.cigarMouth = 0; st.ember = 0; st.pocketK = 0; st.lowerL = 0; st.lowerR = 0; st.lightK = 0; st.flame = 0; st.flameBoost = 1;
  st.hatTouch = Math.sin(Math.PI * prog(frame, 326, 366)); st.headDown = 0; st.hatTilt = 0;
  const spinAt = (s0: number) => { // hand to the front of the hip, two spins, muzzle down, into the holster
    st.spinK = ease(prog(frame, s0 - 22, s0)) * (1 - ease(prog(frame, s0 + 34, s0 + 44)));
    st.spinE = 1 - Math.pow(1 - prog(frame, s0, s0 + 36), 2.2);
    st.holster = ease(prog(frame, s0 + 32, s0 + 52)) * (1 - ease(prog(frame, s0 + 58, s0 + 78)));
    if (frame >= s0 + 51) st.gunHidden = true;
  };
  const blowAt = (b0: number, b1: number) => { // pistol up beside the face, look at the muzzle, two puffs, then lower it
    st.blow = ease(prog(frame, b0, b0 + 20)) * (1 - ease(prog(frame, b1, b1 + 18)));
    st.blowLook = ease(prog(frame, b0 + 10, b0 + 26)) * (1 - ease(prog(frame, b1 - 6, b1 + 10)));
    st.puff = Math.sin(Math.PI * prog(frame, b0 + 30, b0 + 40)) + 0.7 * Math.sin(Math.PI * prog(frame, b0 + 44, b0 + 52));
  };
  if (ending === "spin") {
    // hat tip to the partner, the pistol spins into the holster, then he pulls the brim down over his face as the room goes dark
    st.hatTouch = Math.max(st.hatTouch, ease(prog(frame, 376, 418)));
    st.headDown = 0.7 * ease(prog(frame, 386, 432));
    st.hatTilt = ease(prog(frame, 392, 432));
    spinAt(326);
  } else if (ending === "blow") {
    // hat tip, then the pistol comes up beside his face and he blows the smoke away, lowers it and holsters it
    blowAt(352, 404);
    st.holster = ease(prog(frame, 418, 436)) * (1 - ease(prog(frame, 444, 462)));
    if (frame >= 435) st.gunHidden = true;
    st.headDown = 0.4 * ease(prog(frame, 430, 462));
  } else if (ending === "spinblow") {
    // straight from the last shot: blow the smoke, then spin and holster, and a hat tip as the dark comes
    st.hatTouch = Math.sin(Math.PI * prog(frame, 400, 444));
    blowAt(318, 360);
    spinAt(388);
    st.headDown = 0.4 * ease(prog(frame, 434, 462));
  } else if (ending === "light") {
    // the pistol goes back in the holster, a hat tip, a cigar from the inside pocket to the lips, and the lighter lights his face in the dark
    st.holster = ease(prog(frame, 302, 326)) * (1 - ease(prog(frame, 334, 356)));
    if (frame >= 324) st.gunHidden = true;
    st.pocketK = ease(prog(frame, 362, 378)) * (1 - ease(prog(frame, 380, 392)));
    st.cigarOn = frame >= 376 ? 1 : 0;
    st.cigarLift = ease(prog(frame, 380, 396)) * (1 - ease(prog(frame, 404, 418)));
    st.lowerL = ease(prog(frame, 404, 418)) * (1 - ease(prog(frame, 446, 470)));
    st.cigarMouth = ease(prog(frame, 394, 404));
    st.lightK = ease(prog(frame, 398, 416)) * (1 - ease(prog(frame, 444, 464)));
    st.lowerR = ease(prog(frame, 444, 464)); // the lighter comes down slowly to rest by the hip, still in the hand
    st.flame = ease(prog(frame, 412, 416)) * (1 - ease(prog(frame, 440, 446)));
    st.flameBoost = 3;
    st.ember = ease(prog(frame, 418, 432)) * (0.75 + 0.25 * Math.sin(frame * 0.4));
    st.headDown = 0.25 * Math.sin(Math.PI * prog(frame, 404, 446)); // dips into the flame
  } else {
    // cigar between the fingers of the left hand all along: spin + holster, a drag (the ember glows), then he exhales the smoke
    st.cigarOn = 1;
    spinAt(326);
    st.cigarLift = ease(prog(frame, 372, 394)) * (1 - ease(prog(frame, 412, 432)));
    st.ember = Math.sin(Math.PI * prog(frame, 392, 414));
    st.headDown = 0.35 * ease(prog(frame, 440, 466));
  }
  st.camPos = cam.pos;
  if (radarOn) {
    st.gunHidden = true; st.aimK = 0; st.blow = 0; st.blowLook = 0; st.puff = 0; st.spinK = 0; st.holster = 0; st.cigarOn = 0; st.cigarLift = 0; st.ember = 0; st.hatTouch = 0; st.headDown = 0; st.hatTilt = 0; st.recoil = 0; st.turning = 0;
    st.yaw = ME_Y; st.lookAround = 0.6; st.lookK = 0;
  }
  if (pm) { st.lookAround = 0.8; st.lookK = 0; st.turning = 0; st.aimK = 0; st.gunHidden = true; }
  agent.updateAt(t);
  const muzzle = agent.J.muzzle() as THREE.Vector3;
  const shot = SHOTS.findIndex((s) => frame >= s && frame < s + 2);
  const absorbed = TGT.filter((i) => frame >= HIT[i] + 30).length / TGT.length;
  const reveal = ease(prog(frame, 300, 330));

  return (
    <>
      <color attach="background" args={["#030405"]} />
      <fog attach="fog" args={["#030405", 4, 14]} />
      <hemisphereLight args={["#9aa4b4", "#141010", 0.35 * lights]} />
      <spotLight position={[1.2, 4.2, 2.2]} angle={0.5} penumbra={0.55} intensity={90 * lights} distance={10} decay={2} color="#ffffff" castShadow shadow-mapSize={[1024, 1024]} target-position={[0, 1, 0]} />
      <directionalLight position={[-1.5, 2.4, -2.5]} intensity={3.2 * lights} color="#ffffff" />
      <directionalLight position={[2, 1.6, 2]} intensity={0.5 * lights} color="#ffffff" />
      {shot >= 0 ? <pointLight position={muzzle} intensity={shot >= 0 && frame === SHOTS[shot] ? 30 : 10} distance={4} decay={2} color="#ffd29a" /> : null}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[9, 72]} />
        <MeshReflectorMaterial resolution={512} blur={[260, 90]} mixBlur={0.9} mixStrength={2.2} mirror={0.55} roughness={0.75} depthScale={0.6} minDepthThreshold={0.4} maxDepthThreshold={1.3} color="#0b0c0e" metalness={0.4} />
      </mesh>
      {radarOn ? (
        <mesh rotation={[-Math.PI / 2, 0, -frame * 0.06]} position={[0, 0.012, 0]}>
          <circleGeometry args={[4.4, 72]} />
          <meshBasicMaterial map={tex.floor} transparent opacity={0.55 * ease(prog(frame, SWAP, SWAP + 30))} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
        </mesh>
      ) : null}
      {Array.from({ length: 7 }, (_, k) => (
        <mesh key={k} rotation={[-Math.PI / 2, 0, 0.5]} position={[-0.9 + k * 0.32, 0.004, 0.4]}>
          <planeGeometry args={[0.14, 3.2]} /><meshBasicMaterial color="#ffffff" transparent opacity={0.05 * lights} depthWrite={false} />
        </mesh>
      ))}
      <mesh position={[0.35, 2.3, 0.55]} rotation={[0, 0, -0.08]}>
        <coneGeometry args={[1.55, 4.6, 48, 1, true]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.035 * lights} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      <points geometry={dustGeo}>
        <pointsMaterial size={0.013} color="#ffffff" transparent opacity={0.55 * lights} blending={THREE.AdditiveBlending} depthWrite={false} sizeAttenuation />
      </points>
      <primitive object={agent.root} /><primitive object={agent.hat} /><primitive object={agent.gun} /><primitive object={agent.props} />
      {/* muzzle flash + tracer on each shot (always away from the camera) */}
      {shot >= 0 ? (() => {
        const k0 = frame === SHOTS[shot] ? 1 : 0.5, hit = pos[TGT[shot]].clone(), dir = hit.clone().sub(muzzle), L = dir.length();
        const q = new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), dir.clone().normalize());
        return (
          <group>
            <sprite position={muzzle} scale={[0.5 * k0, 0.5 * k0, 1]}><spriteMaterial map={tex.halo} color="#ffe0a8" transparent opacity={1} blending={THREE.AdditiveBlending} depthWrite={false} fog={false} toneMapped={false} /></sprite>
            <sprite position={muzzle} scale={[0.18 * k0, 0.18 * k0, 1]}><spriteMaterial map={tex.halo} color="#ffffff" transparent opacity={1} blending={THREE.AdditiveBlending} depthWrite={false} fog={false} toneMapped={false} /></sprite>
            <mesh position={muzzle.clone().addScaledVector(dir, 0.5)} quaternion={q}><cylinderGeometry args={[0.005, 0.005, L, 6, 1, true]} /><meshBasicMaterial color="#ffd9a0" transparent opacity={0.9 * k0} blending={THREE.AdditiveBlending} depthWrite={false} fog={false} toneMapped={false} /></mesh>
          </group>
        );
      })() : null}
      {/* smoke: a wisp off the muzzle after the last shot (blown away on the puffs), or the cigar tip and the exhale */}
      {!radarOn && !pm ? (() => {
        const fwd = V3(Math.sin(st.yaw), 0, Math.cos(st.yaw));
        const plan: { from: number; to: number; life: number; src: "muzzle" | "tip" | "mouth"; blowAt?: number }[] =
          ending === "blow" ? [{ from: 297, to: 410, life: 40, src: "muzzle", blowAt: 382 }]
          : ending === "spinblow" ? [{ from: 297, to: 368, life: 36, src: "muzzle", blowAt: 348 }]
          : ending === "cigar" ? [{ from: 297, to: 314, life: 26, src: "muzzle" }, { from: 300, to: 470, life: 44, src: "tip" }, { from: 420, to: 446, life: 40, src: "mouth" }]
          : ending === "light" ? [{ from: 297, to: 312, life: 26, src: "muzzle" }, { from: 420, to: 470, life: 40, src: "tip" }, { from: 446, to: 464, life: 34, src: "mouth" }]
          : [{ from: 297, to: 314, life: 26, src: "muzzle" }];
        const out: React.ReactNode[] = [];
        plan.forEach((pl, pi) => {
          const step = pl.src === "mouth" ? 1 : pl.src === "tip" ? 5 : 3;
          for (let born = pl.from; born <= pl.to; born += step) {
            const age = frame - born; if (age < 0 || age > pl.life) continue;
            const a = age / pl.life, j = born * 0.37 + pi, sway = Math.sin(age * 0.18 + j) * 0.025 * a;
            const anchor = pl.src === "muzzle" ? muzzle : pl.src === "tip" ? (agent.J.tip() as THREE.Vector3) : (agent.J.mouth() as THREE.Vector3);
            const blown = pl.blowAt ? prog(frame, pl.blowAt, pl.blowAt + 14) * 0.35 * a : 0;
            const p = anchor.clone().add(V3(sway, 0.02 + age * (pl.src === "mouth" ? 0.004 : 0.008), 0)).addScaledVector(fwd, blown + (pl.src === "mouth" ? 0.012 * age : 0));
            const sz = (pl.src === "tip" ? 0.03 + a * 0.16 : pl.src === "mouth" ? 0.03 + a * 0.2 : 0.04 + a * 0.2);
            const op = (pl.src === "tip" ? 0.22 : pl.src === "mouth" ? 0.3 : 0.2) * Math.sin(Math.PI * a);
            out.push(<sprite key={`s${pi}-${born}`} position={p} scale={[sz, sz, 1]}><spriteMaterial map={tex.smoke} color="#d9dde2" transparent opacity={op} depthWrite={false} fog={false} /></sprite>);
          }
        });
        return out;
      })() : null}
      {/* constellation build of the room */}
      {buildOn ? (
        <group>
          <lineSegments geometry={buildGeo}>
            <lineBasicMaterial vertexColors transparent blending={THREE.AdditiveBlending} depthWrite={false} fog={false} toneMapped={false} />
          </lineSegments>
          {build.nodes.map((n, k) => {
            const vis = prog(frame, n.t0 - 12, n.t0) * (1 - prog(frame, n.f0, n.f1));
            if (vis <= 0.001) return null;
            const flare = frame >= n.t1 ? Math.exp(-(frame - n.t1) / 4) : 0, moving = frame < n.t1 ? 1 : 0;
            const sz = 0.08 + 0.1 * moving + 0.32 * flare;
            return (
              <sprite key={`n${k}`} position={np[k]} scale={[sz, sz, 1]}>
                <spriteMaterial map={tex.halo} color={n.amber ? AMBER : flare > 0.3 ? "#ffffff" : ICE} transparent opacity={vis} blending={THREE.AdditiveBlending} depthWrite={false} fog={false} toneMapped={false} />
              </sprite>
            );
          })}
        </group>
      ) : null}
      {/* the ring of floating mirror-glass panels */}
      {pos.map((p, i) => {
        if (pm) return null;
        const me = i === ME;
        const on = radarOn ? ease(prog(frame, SWAP + 4 + i * 5, SWAP + 26 + i * 5)) : ease(prog(frame, 40 + i * 14, 64 + i * 14));
        const hit = !radarOn && !me ? HIT[i] : undefined;
        const fall = hit !== undefined ? ease(prog(frame, hit + 5, hit + 26)) : 0;
        const flash = hit !== undefined ? Math.exp(-Math.max(0, frame - hit) / 3) * (frame >= hit ? 1 : 0) : 0;
        const vis = on * (1 - fall);
        const glow = me ? AMBER : ICE;
        const bright = me ? (radarOn ? 1 : 0.45 + 0.55 * Math.max(prog(frame, 150, 190), absorbed, reveal)) : 1;
        const bob = Math.sin(frame * 0.03 + i * 1.7) * 0.05;
        tex.sweep[i].offset.x = ((frame * 0.006 + i * 0.37) % 2) - 1;
        if (vis <= 0.001) return null;
        const face = radarOn ? tex.radar[i] : tex.face[i];
        return (
          <group key={i} position={[p.x, p.y + bob + (1 - on) * -0.4 - fall * 1.9, p.z]} rotation={[0.06 - fall * 1.2, Math.atan2(p.x, p.z) + Math.PI, fall * 0.5]}>
            <mesh position={[0, 0, -0.12]} scale={[1.9 * on, 1.9 * on, 1]}><planeGeometry args={[PW, PH]} /><meshBasicMaterial map={tex.halo} color={flash > 0.05 ? "#ffffff" : glow} transparent opacity={(0.22 * bright + flash) * vis} blending={THREE.AdditiveBlending} depthWrite={false} fog={false} toneMapped={false} /></mesh>
            <mesh scale={[on, on, 1]}>
              <boxGeometry args={[PW, PH, 0.035]} />
              <meshPhysicalMaterial color={me ? "#3a2410" : "#0e1a24"} metalness={0.9} roughness={0.06} clearcoat={1} clearcoatRoughness={0.04} envMap={env} envMapIntensity={1.4} transparent opacity={0.42 * (1 - fall)} depthWrite={false} />
            </mesh>
            <lineSegments scale={[on, on, 1]}>
              <edgesGeometry args={[new THREE.BoxGeometry(PW, PH, 0.035)]} />
              <lineBasicMaterial color={glow} transparent opacity={0.9 * bright * vis} blending={THREE.AdditiveBlending} toneMapped={false} />
            </lineSegments>
            <mesh position={[0, 0, -0.06]} scale={[on * 1.01, on * 1.01, 1]}><planeGeometry args={[PW, PH]} /><meshBasicMaterial map={face} transparent opacity={0.18 * bright * vis} blending={THREE.AdditiveBlending} depthWrite={false} fog={false} toneMapped={false} /></mesh>
            <mesh position={[0, 0, 0.03]} scale={[on, on, 1]}><planeGeometry args={[PW, PH]} /><meshBasicMaterial map={face} transparent opacity={bright * vis} blending={THREE.AdditiveBlending} depthWrite={false} fog={false} toneMapped={false} /></mesh>
            {me && !radarOn ? <mesh position={[0, 0, 0.035]} scale={[on, on, 1]}><planeGeometry args={[PW, PH]} /><meshBasicMaterial map={tex.reveal} transparent opacity={reveal} blending={THREE.AdditiveBlending} depthWrite={false} fog={false} toneMapped={false} /></mesh> : null}
            {hit !== undefined && frame >= hit ? <mesh position={[0, 0, 0.045]} rotation={[0, 0, i * 0.9]}><planeGeometry args={[PW, PH]} /><meshBasicMaterial map={tex.crack} transparent opacity={vis} blending={THREE.AdditiveBlending} depthWrite={false} fog={false} toneMapped={false} /></mesh> : null}
            <mesh position={[0, 0, 0.04]} scale={[on, on, 1]}><planeGeometry args={[PW, PH]} /><meshBasicMaterial map={tex.sweep[i]} transparent opacity={0.35 * vis} blending={THREE.AdditiveBlending} depthWrite={false} fog={false} /></mesh>
          </group>
        );
      })}
      {/* data beams: each hit panel sends its data to the client panel before it drops */}
      {!radarOn && !pm ? curves.map((c, i) => {
        if (i === ME) return null;
        const h = HIT[i];
        const pulse = prog(frame, h + 2, h + 30);
        const pt = pulse > 0 && pulse < 1 ? c.getPoint(ease(pulse)) : null;
        const fade = 1 - prog(frame, h + 30, h + 42);
        if (fade <= 0) return null;
        return (
          <group key={`b${i}`}>
            <Beam curve={c} t={ease(prog(frame, 150 + i * 6, 196 + i * 6))} color={ICE} opacity={(0.4 + 0.55 * Math.sin(Math.PI * pulse)) * fade} />
            {pt ? (
              <sprite position={pt} scale={[0.34, 0.34, 1]}>
                <spriteMaterial map={tex.halo} color={pulse > 0.7 ? AMBER : ICE} transparent opacity={0.95} blending={THREE.AdditiveBlending} depthWrite={false} fog={false} toneMapped={false} />
              </sprite>
            ) : null}
          </group>
        );
      }) : null}
    </>
  );
};

/** the "smoke" transition is now darkness: black swallows the frame and clears onto the radar */
const SmokeWall: React.FC<{ frame: number; late?: boolean }> = ({ frame, late = false }) => {
  // now a fade to black: the room goes dark over him and opens again on the radar
  const k = interpolate(frame, [late ? 446 : 436, 464, SWAP, 500], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  if (k <= 0) return null;
  return <AbsoluteFill style={{ background: "#000", opacity: k }} />;
};

/** branding shot for offers: fixed camera, no panels, the agent under his light looking around */
const PORTRAIT_F0 = 120, PORTRAIT_T0 = 2.0, PORTRAIT_SWAY = 3.2;
export const PORTRAIT_DURATION = 240;
export const RasidPortrait: React.FC = () => {
  const tex = useGlassTextures(ALSAIF_BRAND);
  const agent = useAgent();
  const { width, height } = useVideoConfig();
  return (
    <AbsoluteFill style={{ background: "#040404" }}>
      {agent && tex ? (
        <ThreeCanvas width={width} height={height} dpr={1} shadows gl={{ antialias: true }}>
          <Scene tex={tex} agent={agent} tr="smoke" mode="portrait" />
        </ThreeCanvas>
      ) : null}
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 42%, transparent 30%, rgba(0,0,0,0.9) 85%)" }} />
    </AbsoluteFill>
  );
};

const RasidMain: React.FC<{ transition: RasidTransition; brand: RasidBrand; hbDelay?: number; ending?: RasidEnding }> = ({ transition, brand, hbDelay = 0, ending = "spin" }) => {
  const frame = useCurrentFrame();
  const tex = useGlassTextures(brand);
  const agent = useAgent();
  const { width, height } = useVideoConfig();
  const portrait = height > width;
  const title = prog(frame, TITLE_AT, TITLE_AT + 26) * (1 - prog(frame, MAIN - 8, MAIN));
  const gold = transition === "dive" ? interpolate(frame, [448, 462, SWAP, 492], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) : 0;
  return (
    <AbsoluteFill style={{ background: "#040404" }}>
      <AbsoluteFill style={{ filter: "contrast(1.08)" }}>
        {agent && tex ? (
          <ThreeCanvas width={width} height={height} dpr={1} shadows gl={{ antialias: true }}>
            <Scene tex={tex} agent={agent} tr={transition} ending={ending} />
          </ThreeCanvas>
        ) : null}
      </AbsoluteFill>
      {transition === "smoke" ? <SmokeWall frame={frame} late={ending === "cigar" || ending === "light"} /> : null}
      {gold > 0 ? <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 50%, rgba(255,240,210,${gold}) 0%, rgba(255,179,71,${0.95 * gold}) 35%, rgba(120,60,10,${0.9 * gold}) 100%)` }} /> : null}
      {/* sound: heartbeat under the dark, the spy theme (Pixabay licence, from the user's pack), a shot per panel */}
      <Audio src={staticFile("rased/music/heartbeat-dark-thriller-lp.wav")} volume={(f) => 0.55 * interpolate(f, [0, 20, 120, 170], [0, 1, 1, 0.25], { extrapolateRight: "clamp" }) * (hbDelay > 0 ? interpolate(f, [0, hbDelay, hbDelay + 45], [0, 0, 1], { extrapolateRight: "clamp" }) : 1) * interpolate(f, [200, 240], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })} />
      <Sequence from={45}><Audio src={staticFile("rased/music/spy-music-atlasaudio.mp3")} volume={(f) => 0.5 * interpolate(f + 45, [45, 105, 205, 215, 300, 340, MAIN - 50, MAIN - 4], [0, 1, 1, 0.45, 0.45, 1, 1, 0], { extrapolateRight: "clamp" })} /></Sequence>
      {SHOTS.map((s) => <Sequence key={s} from={s} durationInFrames={40}><Audio src={staticFile("rased/sfx/gunshot.mp3")} volume={0.75} /></Sequence>)}
      <Sequence from={transition === "dive" ? 430 : 418} durationInFrames={40}><Audio src={staticFile("rased/sfx/whoosh.mp3")} volume={0.6} /></Sequence>
      {/* breath: the puffs on the gun smoke, or the long cigar exhale (scripts/make-breath-sfx.py) */}
      {(ending === "blow" ? [382, 396] : ending === "spinblow" ? [348, 362] : []).map((at) => <Sequence key={`b${at}`} from={at - 2} durationInFrames={18}><Audio src={staticFile("rased/sfx/breath-puff.wav")} volume={0.55} /></Sequence>)}
      {ending === "light" ? <Sequence from={410} durationInFrames={18}><Audio src={staticFile("rased/sfx/breath-puff.wav")} volume={0.3} /></Sequence> : null}
      {ending === "light" ? <Sequence from={446} durationInFrames={50}><Audio src={staticFile("rased/sfx/breath-exhale.wav")} volume={0.45} /></Sequence> : null}
      {ending === "cigar" ? <Sequence from={418} durationInFrames={60}><Audio src={staticFile("rased/sfx/breath-exhale.wav")} volume={0.5} /></Sequence> : null}
      <Sequence from={2} durationInFrames={240}><Audio src={staticFile("rased/sfx/room-build-v2.wav")} volume={0.7} /></Sequence>
      <Sequence from={SWAP} durationInFrames={20}><Audio src={staticFile("rased/sfx/thump.mp3")} volume={0.5} /></Sequence>
      <Sequence from={TITLE_AT} durationInFrames={20}><Audio src={staticFile("rased/sfx/thump.mp3")} volume={0.6} /></Sequence>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, transparent 45%, rgba(0,0,0,0.85) 100%)" }} />
      <AbsoluteFill style={{ opacity: 0.07, backgroundImage: `repeating-linear-gradient(${30 + ((frame * 37) % 60)}deg, #fff 0 1px, transparent 1px 3px)` }} />
      <div style={{ position: "absolute", left: 0, right: 0, bottom: portrait ? 300 : 150, textAlign: "center", color: PAPER, opacity: title, transform: `translateY(${(1 - title) * 16}px)` }}>
        <div style={{ fontFamily: mono, fontSize: portrait ? 26 : 20, letterSpacing: 8, color: ORANGE }}>AGENT 007</div>
        <div style={{ fontFamily: arabic, fontSize: portrait ? 120 : 104, fontWeight: 700, marginTop: 4 }}>الراصد</div>
        <div style={{ fontFamily: text, fontSize: portrait ? 34 : 28, opacity: 0.8, marginTop: 6, direction: "rtl" }}>يقرأ السوق… ويطلع لك بقرار واحد.</div>
      </div>
      <div style={{ position: "absolute", left: 60, right: 60, bottom: portrait ? 80 : 40, textAlign: "center", direction: "rtl", fontFamily: text, fontSize: portrait ? 20 : 16, lineHeight: 1.5, color: PAPER, opacity: 0.55 * prog(frame, 30, 60) }}>
        {frame < SWAP ? brand.footA : brand.footB}
      </div>
    </AbsoluteFill>
  );
};

export const RasidIntro: React.FC<{ transition?: RasidTransition; client?: "alsaif" | "qahwa"; ending?: RasidEnding }> = ({ transition = "smoke", client = "alsaif", ending = "spin" }) => {
  const brand = client === "qahwa" ? QAHWA_BRAND : ALSAIF_BRAND;
  const frame = useCurrentFrame();
  const { height, width } = useVideoConfig();
  const portrait = height > width;
  const out = prog(frame, OPEN - 24, OPEN);
  // amber-point entrance: the screen shakes with the toll and settles
  const shake = frame >= AMBER_HIT ? Math.exp(-(frame - AMBER_HIT) / 7) : 0;
  const shakeX = 16 * shake * Math.sin((frame - AMBER_HIT) * 2.3), shakeY = 11 * shake * Math.cos((frame - AMBER_HIT) * 3.1);
  return (
    <AbsoluteFill style={{ background: "#0B0C0F" }}>
      <Sequence from={OPEN - 24}>
        <RasidMain transition={transition} brand={brand} hbDelay={118} ending={ending} />
      </Sequence>
      {frame < OPEN ? (
        <AbsoluteFill style={{ opacity: 1 - out, transform: `translate(${shakeX}px, ${shakeY}px) scale(${1 + 0.18 * out * out + 0.03 * shake})` }}>
          <OffthreadVideo src={staticFile("rased/tawsam-open.mp4")} muted style={{ width: "100%", height: "100%", objectFit: portrait ? "cover" : "fill" }} />
        </AbsoluteFill>
      ) : null}
      {/* heartbeat ticks out before the logo closes; the room entry gets its own riser + impact */}
      <Audio src={staticFile("rased/music/heartbeat-dark-thriller-lp.wav")} volume={(f) => 0.35 * interpolate(f, [0, 40, 420, 500], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) * interpolate(f, [AMBER_HIT - 8, AMBER_HIT, AMBER_HIT + 90], [1, 0.3, 0.6], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })} />
      {/* the light gathers into the amber point: a pulling riser, then one heavy entrance toll (scripts/make-amber-sfx.py) */}
      <Sequence from={AMBER_HIT - 78} durationInFrames={78}><Audio src={staticFile("rased/sfx/amber-riser.wav")} volume={0.45} /></Sequence>
      <Sequence from={AMBER_HIT} durationInFrames={180}><Audio src={staticFile("rased/sfx/amber-toll.wav")} volume={0.95} /></Sequence>
      <Sequence from={436} durationInFrames={72}><Audio src={staticFile("rased/sfx/room-riser-v2.wav")} volume={0.5} /></Sequence>
      <Sequence from={508} durationInFrames={135}><Audio src={staticFile("rased/sfx/room-hit.wav")} volume={0.9} /></Sequence>
    </AbsoluteFill>
  );
};
