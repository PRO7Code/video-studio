/**
 * «الراصد» (Agent 007): code-built prototype of the noir intro, ~10s.
 * The user's character (Mixamo Ch33 + rig2 from their pack) at the centre of a ring-shaped evidence wall. Every card carries a real,
 * dated finding (Google Shopping / Google Ads via DataForSEO, Dec 2026). Red threads link competitors; orange threads
 * run from each competitor to the client card, which the agent points at as a partner (never aims at it).
 * The camera orbits 360°. Pistol stays hidden; no cigar in this cut.
 */
import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { ThreeCanvas } from "@remotion/three";
import { AbsoluteFill, Audio, Sequence, continueRender, delayRender, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { buildAgent } from "./three/rased/rig2";
import { arabic, mono, text } from "./fonts";
import { applyCamera } from "./camera";

export const RASID_DURATION = 360;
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
      console.log("RASED height", A.height, "children", A.root.children.length);
      setAgent(A);
      continueRender(handle);
    }).catch((e) => { (window as any).__rasedErr = String(e && (e.stack || e)); console.error(e); continueRender(handle); });
  }, [handle]);
  return agent;
};

const Scene: React.FC<{ tex: THREE.CanvasTexture[] | null; agent: AgentRig | null }> = ({ tex, agent }) => {
  const frame = useCurrentFrame();
  const { camera, size } = useThree();
  // full 360° orbit inside the ring, slow at the ends
  const o = ease(prog(frame, 0, RASID_DURATION));
  const { width: cw, height: ch } = size; const portrait = ch > cw;
  const ang = -0.35 + o * (Math.PI * 2 + 0.8);
  const r = 2.5 - 0.25 * prog(frame, 220, 330);
  applyCamera(camera as THREE.PerspectiveCamera, { pos: [Math.sin(ang) * r, 1.45 + 0.25 * Math.sin(o * Math.PI), Math.cos(ang) * r], target: [0, 1.25, 0], fov: portrait ? 72 : 50 }, size.width / size.height);

  const lights = prog(frame, 6, 50);
  const pos = useMemo(() => CARDS.map((_, i) => cardPos(i)), []);
  const mePos = pos[ME];
  const t = frame / 30;
  if (agent) {
    const st = agent.st as any; // rig state is untyped JS
    const lit = Math.max(0, Math.min(CARDS.length - 1, Math.floor((frame - 40) / 14)));
    st.lookAround = 0.7 * prog(frame, 60, 90) * (1 - prog(frame, 170, 190));
    st.look = pos[lit].clone(); st.lookK = 0.8 * prog(frame, 50, 70) * (1 - prog(frame, 175, 190));
    st.yaw = Math.atan2(mePos.x, mePos.z) * ease(prog(frame, 180, 225));
    st.turning = prog(frame, 180, 190) * (1 - prog(frame, 215, 228));
    st.point = 0;
    st.pointAt = mePos.clone().setY(mePos.y + 0.1);
    st.pointAimK = 0.92 * ease(prog(frame, 222, 246)) * (1 - ease(prog(frame, 304, 322)));
    st.lookK = Math.max(st.lookK, prog(frame, 215, 235)); if (frame >= 190) st.look = mePos.clone();
    st.hatTouch = Math.sin(Math.PI * prog(frame, 300, 345));
    agent.updateAt(t);
  }
  return (
    <>
      <color attach="background" args={["#040404"]} />
      <fog attach="fog" args={["#040404", 3, 9]} />
      <hemisphereLight args={["#9aa4b4", "#141010", 0.35 * lights]} />
      {/* noir key from above-front, hard rim from behind, a soft fill from the camera side */}
      <spotLight position={[1.2, 4.2, 2.2]} angle={0.5} penumbra={0.55} intensity={90 * lights} distance={10} decay={2} color="#ffffff" castShadow shadow-mapSize={[1024, 1024]} target-position={[0, 1, 0]} />
      <directionalLight position={[-1.5, 2.4, -2.5]} intensity={3.2 * lights} color="#ffffff" />
      <directionalLight position={[2, 1.6, 2]} intensity={0.5 * lights} color="#ffffff" />
      {/* floor with venetian-blind stripes of light */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><circleGeometry args={[6, 64]} /><meshStandardMaterial color="#0a0a0a" roughness={0.9} /></mesh>
      {Array.from({ length: 7 }, (_, k) => (
        <mesh key={k} rotation={[-Math.PI / 2, 0, 0.5]} position={[-0.9 + k * 0.32, 0.002, 0.4]}>
          <planeGeometry args={[0.14, 3.2]} /><meshBasicMaterial color="#ffffff" transparent opacity={0.05 * lights} depthWrite={false} />
        </mesh>
      ))}
      {agent ? <><primitive object={agent.root} /><primitive object={agent.hat} /><primitive object={agent.gun} /><primitive object={agent.props} /></> : null}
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
  const agent = useAgent();
  const { width, height } = useVideoConfig();
  const portrait = height > width;
  const title = prog(frame, 300, 326);
  return (
    <AbsoluteFill style={{ background: "#040404" }}>
      <AbsoluteFill style={{ filter: "contrast(1.08)" }}>
        {/* mount the 3D root only once the character and the cards exist, so its first frame already holds them */}
        {agent && tex ? (
          <ThreeCanvas width={width} height={height} dpr={1} shadows gl={{ antialias: true }}>
            <Scene tex={tex} agent={agent} />
          </ThreeCanvas>
        ) : null}
      </AbsoluteFill>
      {/* sound: heartbeat under the dark, the spy theme as the files light up (Pixabay licence, from the user's pack) */}
      <Audio src={staticFile("rased/music/heartbeat-dark-thriller.mp3")} volume={(f) => 0.55 * interpolate(f, [0, 20, 120, 170], [0, 1, 1, 0.25], { extrapolateRight: "clamp" }) * interpolate(f, [320, 358], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })} />
      <Sequence from={45}><Audio src={staticFile("rased/music/spy-music-atlasaudio.mp3")} volume={(f) => 0.5 * interpolate(f, [0, 60, 270, 313], [0, 1, 1, 0], { extrapolateRight: "clamp" })} /></Sequence>
      <Sequence from={222} durationInFrames={20}><Audio src={staticFile("rased/sfx/whoosh.mp3")} volume={0.5} /></Sequence>
      <Sequence from={300} durationInFrames={20}><Audio src={staticFile("rased/sfx/thump.mp3")} volume={0.6} /></Sequence>
      {/* film grain + vignette */}
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, transparent 45%, rgba(0,0,0,0.85) 100%)" }} />
      <AbsoluteFill style={{ opacity: 0.07, backgroundImage: `repeating-linear-gradient(${30 + ((frame * 37) % 60)}deg, #fff 0 1px, transparent 1px 3px)` }} />
      {/* title */}
      <div style={{ position: "absolute", left: 0, right: 0, bottom: portrait ? 300 : 150, textAlign: "center", color: PAPER, opacity: title, transform: `translateY(${(1 - title) * 16}px)` }}>
        <div style={{ fontFamily: mono, fontSize: portrait ? 26 : 20, letterSpacing: 8, color: ORANGE }}>AGENT 007</div>
        <div style={{ fontFamily: arabic, fontSize: portrait ? 120 : 104, fontWeight: 700, marginTop: 4 }}>الراصد</div>
        <div style={{ fontFamily: text, fontSize: portrait ? 34 : 28, opacity: 0.8, marginTop: 6, direction: "rtl" }}>يقرأ السوق… ويطلع لك بقرار واحد.</div>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, bottom: portrait ? 80 : 40, textAlign: "center", direction: "rtl", fontFamily: text, fontSize: portrait ? 20 : 16, color: PAPER, opacity: 0.55 * prog(frame, 30, 60) }}>
        الراصد قيد التطوير — بيانات البطاقات حقيقية: Google Shopping و Google Ads · السعودية · ديسمبر ٢٠٢٦
      </div>
    </AbsoluteFill>
  );
};
