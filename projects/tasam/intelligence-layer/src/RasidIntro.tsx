/**
 * «الراصد» (Agent 007): code-built prototype of the noir intro, ~10s.
 * A faceless silhouette (suit, coat, fedora) at the centre of a ring-shaped evidence wall. Every card carries a real,
 * dated finding (Google Shopping / Google Ads via DataForSEO, Dec 2026). Red threads link competitors; orange threads
 * run from each competitor to the client card, which the agent points at as a partner (never aims at it).
 * The camera orbits 360°. The character is a placeholder until the user's own character files arrive.
 */
import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { ThreeCanvas } from "@remotion/three";
import { AbsoluteFill, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { arabic, mono, text } from "./fonts";
import { applyCamera } from "./camera";

export const RASID_DURATION = 300;
const RED = "#C8202F", ORANGE = "#FF8A1F", PAPER = "#E9E6DF";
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
const RING = 3.4;
const ME = CARDS.findIndex((c) => c.me);
const cardPos = (i: number): THREE.Vector3 => {
  const a = (i / CARDS.length) * Math.PI * 2;
  return new THREE.Vector3(Math.sin(a) * RING, 1.55 + (i % 2 ? 0.35 : -0.15), Math.cos(a) * RING);
};

/** paper card texture drawn once fonts and the client logo are ready */
const useCardTextures = () => {
  const [tex, setTex] = useState<THREE.CanvasTexture[] | null>(null);
  const [handle] = useState(() => delayRender("rasid cards"));
  useEffect(() => {
    const logo = new Image();
    logo.src = staticFile("client/alsaif-gallery-icon.png");
    Promise.all([
      document.fonts.load(`700 60px "${text}"`, "السيف"),
      document.fonts.load(`500 40px "${text}"`, "ر.س"),
      document.fonts.load(`400 30px "${mono}"`, "RT38"),
      new Promise((r) => { logo.onload = r; logo.onerror = r; }),
    ]).then(() => {
      setTex(CARDS.map((c, i) => {
        const cv = document.createElement("canvas"); cv.width = 640; cv.height = 440;
        const g = cv.getContext("2d")!;
        g.fillStyle = c.me ? "#1A1410" : PAPER; g.fillRect(0, 0, 640, 440);
        // photo slot: a dark, grainy block (no real photos of anyone)
        g.fillStyle = c.me ? "#000" : "#2A2A2A"; g.fillRect(36, 36, 200, 200);
        if (c.me && logo.complete && logo.naturalWidth) g.drawImage(logo, 46, 46, 180, 180);
        else { g.fillStyle = "#3a3a3a"; g.beginPath(); g.arc(136, 110, 40, 0, Math.PI * 2); g.fill(); g.fillRect(76, 160, 120, 76); }
        g.direction = "rtl"; g.textAlign = "right";
        g.fillStyle = c.me ? ORANGE : "#111"; g.font = `700 58px "${text}"`; g.fillText(c.name, 604, 100);
        g.fillStyle = c.me ? PAPER : "#222"; g.font = `500 34px "${text}"`; g.fillText(c.line1, 604, 170);
        g.fillStyle = c.me ? "#bbb" : "#555"; g.font = `400 28px "${text}"`; g.fillText(c.line2, 604, 220);
        g.textAlign = "left"; g.direction = "ltr"; g.fillStyle = c.me ? ORANGE : RED; g.font = `400 24px "${mono}"`;
        g.fillText(c.me ? "CLIENT · PARTNER" : `FILE 00${i + 1}`, 36, 300);
        g.strokeStyle = c.me ? ORANGE : "#999"; g.lineWidth = c.me ? 8 : 2; g.strokeRect(4, 4, 632, 432);
        const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
        return t;
      }));
      continueRender(handle);
    });
  }, [handle]);
  return tex;
};

/** a slack thread between two points, drawn progressively */
const Thread: React.FC<{ a: THREE.Vector3; b: THREE.Vector3; t: number; color: string; sag?: number; r?: number }> = ({ a, b, t, color, sag = 0.5, r = 0.012 }) => {
  const geo = useMemo(() => {
    const m = a.clone().lerp(b, 0.5); m.y -= sag;
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3([a, m, b]), 48, r, 6, false);
  }, [a, b, sag, r]);
  const n = geo.index ? geo.index.count : 0;
  geo.setDrawRange(0, Math.floor((n * t) / 6) * 6);
  if (t <= 0) return null;
  return <mesh geometry={geo}><meshBasicMaterial color={color} toneMapped={false} /></mesh>;
};

/** faceless noir silhouette; the right arm rises to point at the client card */
const Agent: React.FC<{ point: number; turn: number }> = ({ point, turn }) => {
  const suit = <meshStandardMaterial color="#0d0d0d" roughness={0.55} metalness={0.1} />;
  return (
    <group rotation={[0, turn, 0]}>
      {/* legs + shoes */}
      {[-0.1, 0.1].map((x) => (
        <group key={x}>
          <mesh position={[x, 0.32, 0]}><capsuleGeometry args={[0.075, 0.5, 6, 12]} />{suit}</mesh>
          <mesh position={[x, 0.04, 0.05]}><boxGeometry args={[0.12, 0.07, 0.26]} /><meshStandardMaterial color="#050505" roughness={0.3} /></mesh>
        </group>
      ))}
      {/* trench coat, flared to the knee */}
      <mesh position={[0, 0.98, 0]}><cylinderGeometry args={[0.22, 0.36, 0.95, 24, 1, true]} />{suit}</mesh>
      <mesh position={[0, 1.48, 0]}><cylinderGeometry args={[0.27, 0.23, 0.18, 24]} />{suit}</mesh>
      {/* shoulders, collar */}
      <mesh position={[0, 1.56, 0]} scale={[1, 0.45, 0.7]}><sphereGeometry args={[0.31, 24, 16]} />{suit}</mesh>
      <mesh position={[0, 1.66, 0.02]}><coneGeometry args={[0.13, 0.16, 16, 1, true]} />{suit}</mesh>
      {/* head (no face) + fedora */}
      <mesh position={[0, 1.8, 0]}><sphereGeometry args={[0.115, 24, 16]} /><meshStandardMaterial color="#141414" roughness={0.8} /></mesh>
      <group position={[0, 1.88, 0]} rotation={[-0.08, 0, 0]}>
        <mesh><cylinderGeometry args={[0.29, 0.29, 0.018, 40]} /><meshStandardMaterial color="#080808" roughness={0.5} /></mesh>
        <mesh position={[0, 0.1, 0]}><cylinderGeometry args={[0.14, 0.17, 0.19, 32]} /><meshStandardMaterial color="#080808" roughness={0.5} /></mesh>
        <mesh position={[0, 0.03, 0]}><cylinderGeometry args={[0.172, 0.172, 0.04, 32]} /><meshStandardMaterial color="#3a3a3a" roughness={0.4} /></mesh>
      </group>
      {/* left arm hangs; right arm points (open hand, no weapon) */}
      <mesh position={[-0.3, 1.18, 0]} rotation={[0, 0, -0.08]}><capsuleGeometry args={[0.06, 0.62, 6, 12]} />{suit}</mesh>
      <group position={[0.3, 1.5, 0]} rotation={[-(Math.PI / 2.3) * point, 0, 0.08 - 0.05 * point]}>
        <mesh position={[0, -0.33, 0]}><capsuleGeometry args={[0.06, 0.62, 6, 12]} />{suit}</mesh>
        <mesh position={[0, -0.7, 0]}><sphereGeometry args={[0.055, 12, 10]} /><meshStandardMaterial color="#1a1a1a" /></mesh>
      </group>
    </group>
  );
};

const Scene: React.FC<{ tex: THREE.CanvasTexture[] | null }> = ({ tex }) => {
  const frame = useCurrentFrame();
  const { camera, size } = useThree();
  // full 360° orbit inside the ring, slow at the ends
  const o = ease(prog(frame, 0, RASID_DURATION));
  const ang = -0.35 + o * Math.PI * 2;
  const r = 2.85 - 0.45 * prog(frame, 180, 280);
  applyCamera(camera as THREE.PerspectiveCamera, { pos: [Math.sin(ang) * r, 1.45 + 0.25 * Math.sin(o * Math.PI), Math.cos(ang) * r], target: [0, 1.3, 0], fov: 52 }, size.width / size.height);

  const lights = prog(frame, 6, 50);
  const pos = useMemo(() => CARDS.map((_, i) => cardPos(i)), []);
  const mePos = pos[ME];
  const point = ease(prog(frame, 200, 235));
  const turn = Math.atan2(mePos.x, mePos.z) * ease(prog(frame, 190, 230));
  return (
    <>
      <color attach="background" args={["#040404"]} />
      <fog attach="fog" args={["#040404", 3, 9]} />
      <ambientLight intensity={0.06 + 0.1 * lights} />
      {/* noir key from high above + hard rim from behind */}
      <spotLight position={[0, 6, 0.5]} angle={0.42} penumbra={0.5} intensity={40 * lights} distance={12} color="#ffffff" />
      <pointLight position={[0, 2.2, -1.6]} intensity={14 * lights} distance={5} color="#ffffff" />
      <pointLight position={[0, 2.6, 0]} intensity={4 * lights} distance={6} color="#dcdcdc" />
      {/* floor with venetian-blind stripes of light */}
      <mesh rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[6, 64]} /><meshStandardMaterial color="#0a0a0a" roughness={0.9} /></mesh>
      {Array.from({ length: 7 }, (_, k) => (
        <mesh key={k} rotation={[-Math.PI / 2, 0, 0.5]} position={[-0.9 + k * 0.32, 0.002, 0.4]}>
          <planeGeometry args={[0.14, 3.2]} /><meshBasicMaterial color="#ffffff" transparent opacity={0.05 * lights} depthWrite={false} />
        </mesh>
      ))}
      <Agent point={point} turn={turn} />
      {/* evidence ring: cards face the centre */}
      {pos.map((p, i) => {
        const on = prog(frame, 40 + i * 14, 58 + i * 14);
        const me = i === ME;
        return (
          <group key={i} position={p} rotation={[0, Math.atan2(p.x, p.z) + Math.PI, (i % 3 - 1) * 0.05]}>
            <mesh scale={on}><planeGeometry args={[1.16, 0.8]} /><meshBasicMaterial map={tex ? tex[i] : null} side={THREE.DoubleSide} fog={false} toneMapped={false} color={new THREE.Color(1, 1, 1).multiplyScalar(me ? 0.4 + 0.6 * prog(frame, 160, 190) : 0.85)} /></mesh>
            <mesh position={[0, 0.36, 0.01]} scale={on}><sphereGeometry args={[0.03, 10, 8]} /><meshBasicMaterial color={me ? ORANGE : RED} toneMapped={false} /></mesh>
          </group>
        );
      })}
      {/* red threads: competitor to competitor */}
      {pos.map((p, i) => {
        const j = (i + 1) % CARDS.length;
        if (i === ME || j === ME) return null;
        return <Thread key={`r${i}`} a={p.clone().setY(p.y + 0.36)} b={pos[j].clone().setY(pos[j].y + 0.36)} t={prog(frame, 70 + i * 10, 110 + i * 10)} color={RED} sag={0.4} />;
      })}
      {/* orange threads: every competitor file leads to an opportunity for the client */}
      {pos.map((p, i) => i === ME ? null : (
        <Thread key={`o${i}`} a={p.clone().setY(p.y + 0.36)} b={mePos.clone().setY(mePos.y + 0.36)} t={prog(frame, 150 + i * 6, 190 + i * 6)} color={ORANGE} sag={0.9} r={0.016} />
      ))}
    </>
  );
};

export const RasidIntro: React.FC = () => {
  const frame = useCurrentFrame();
  const tex = useCardTextures();
  const { width, height } = useVideoConfig();
  const portrait = height > width;
  const title = prog(frame, 236, 262);
  return (
    <AbsoluteFill style={{ background: "#040404" }}>
      <AbsoluteFill style={{ filter: "contrast(1.08)" }}>
        <ThreeCanvas width={width} height={height} dpr={1} gl={{ antialias: true }}>
          <Scene tex={tex} />
        </ThreeCanvas>
      </AbsoluteFill>
      {/* film grain + vignette */}
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, transparent 45%, rgba(0,0,0,0.85) 100%)" }} />
      <AbsoluteFill style={{ opacity: 0.07, backgroundImage: `repeating-linear-gradient(${frame * 37}deg, #fff 0 1px, transparent 1px 3px)` }} />
      {/* title */}
      <div style={{ position: "absolute", left: 0, right: 0, bottom: portrait ? 300 : 150, textAlign: "center", color: PAPER, opacity: title, transform: `translateY(${(1 - title) * 16}px)` }}>
        <div style={{ fontFamily: mono, fontSize: portrait ? 26 : 20, letterSpacing: 8, color: ORANGE }}>AGENT 007</div>
        <div style={{ fontFamily: arabic, fontSize: portrait ? 120 : 104, fontWeight: 700, marginTop: 4 }}>الراصد</div>
        <div style={{ fontFamily: text, fontSize: portrait ? 34 : 28, opacity: 0.8, marginTop: 6, direction: "rtl" }}>يقرأ السوق… ويطلع لك بقرار واحد.</div>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, bottom: portrait ? 80 : 40, textAlign: "center", direction: "rtl", fontFamily: text, fontSize: portrait ? 20 : 16, color: PAPER, opacity: 0.55 * prog(frame, 30, 60) }}>
        نموذج أولي للشخصية · قيد التطوير — بيانات البطاقات حقيقية: Google Shopping و Google Ads · السعودية · ديسمبر ٢٠٢٦
      </div>
    </AbsoluteFill>
  );
};
