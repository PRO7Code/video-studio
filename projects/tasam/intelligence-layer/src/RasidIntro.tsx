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
import { AbsoluteFill, Audio, Sequence, continueRender, delayRender, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { MeshReflectorMaterial } from "@react-three/drei";
import { buildAgent } from "./three/rased/rig2";
import { arabic, mono, text } from "./fonts";
import { applyCamera } from "./camera";

export const RASID_DURATION = 360;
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
const PW = 2.4, PH = 1.58;
const ME = CARDS.findIndex((c) => c.me);
const cardPos = (i: number): THREE.Vector3 => {
  const a = (i / CARDS.length) * Math.PI * 2;
  return new THREE.Vector3(Math.sin(a) * RING, 1.95 + (i % 2 ? 0.45 : -0.1), Math.cos(a) * RING);
};

/** projected-glass panel faces: transparent canvases with glowing text, drawn once fonts and the client logo are ready */
type Tex = { face: THREE.CanvasTexture[]; reveal: THREE.CanvasTexture; halo: THREE.CanvasTexture; sweep: THREE.CanvasTexture[] };
const useGlassTextures = () => {
  const [tex, setTex] = useState<Tex | null>(null);
  const [handle] = useState(() => delayRender("rasid glass"));
  useEffect(() => {
    const logo = new Image();
    logo.src = staticFile("client/alsaif-gallery-icon.png");
    Promise.all([
      document.fonts.load(`700 60px "${text}"`, "السيف"),
      document.fonts.load(`500 40px "${text}"`, "ر.س"),
      document.fonts.load(`400 30px "${mono}"`, "RT38"),
      new Promise((r) => { logo.onload = r; logo.onerror = r; }),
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
      const face = CARDS.map((c, i) => mk((g) => {
        const me = !!c.me, glow = me ? AMBER : ICE;
        panel(g, glow, me ? "rgba(255,150,40,0.16)" : "rgba(120,200,255,0.10)");
        if (me && logo.naturalWidth) { g.shadowColor = AMBER; g.shadowBlur = 30; g.drawImage(logo, 70, 70, 190, 190); g.shadowBlur = 0; }
        g.direction = "rtl"; g.textAlign = "right";
        glowText(g, c.name, W - 70, 150, `700 96px "${text}"`, me ? AMBER : "#FFFFFF", 24);
        glowText(g, c.line1, W - 70, 300, `500 62px "${text}"`, me ? "#FFE2BC" : "#D8F2FF", 14);
        glowText(g, c.line2, W - 70, 380, `400 40px "${text}"`, me ? "rgba(255,226,188,0.75)" : "rgba(216,242,255,0.7)", 8);
        g.direction = "ltr"; g.textAlign = "left";
        glowText(g, me ? "CLIENT · PARTNER" : "VERIFIED · 19 DEC 2026", 70, H - 70, `400 30px "${mono}"`, glow, 10);
        g.textAlign = "right"; glowText(g, me ? "TAWSAM · RASID" : `FILE 00${i + 1}`, W - 70, H - 70, `400 30px "${mono}"`, glow, 10);
      }));
      const reveal = mk((g) => {
        g.direction = "rtl"; g.textAlign = "right";
        glowText(g, "فرصة اليوم:", W - 70, 470, `700 52px "${text}"`, "#FFFFFF", 22);
        glowText(g, "ثلاجتين بنفس الموديل · أغلى بـ ٩٠ و٣٢٩ ر.س", W - 70, 550, `500 44px "${text}"`, AMBER, 20);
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
      setTex({ face, reveal, halo, sweep });
      continueRender(handle);
    });
  }, [handle]);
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

const Scene: React.FC<{ tex: Tex; agent: AgentRig }> = ({ tex, agent }) => {
  const frame = useCurrentFrame();
  const { camera, size, gl } = useThree();
  // full 360° orbit (plus a little) inside the ring, slow at the ends
  const o = ease(prog(frame, 0, RASID_DURATION));
  const portrait = size.height > size.width;
  const ang = -0.35 + o * (Math.PI * 2 + 0.8);
  const r = 2.5 - 0.25 * prog(frame, 220, 330);
  applyCamera(camera as THREE.PerspectiveCamera, { pos: [Math.sin(ang) * r, 1.45 + 0.3 * Math.sin(o * Math.PI), Math.cos(ang) * r], target: [0, 1.35, 0], fov: portrait ? 72 : 50 }, size.width / size.height);

  const env = useMemo(() => { const pm = new THREE.PMREMGenerator(gl); const e = pm.fromScene(new RoomEnvironment(), 0.04).texture; pm.dispose(); return e; }, [gl]);
  const lights = prog(frame, 6, 50);
  const pos = useMemo(() => CARDS.map((_, i) => cardPos(i)), []);
  const mePos = pos[ME];
  const curves = useMemo(() => pos.map((p) => new THREE.CatmullRomCurve3([p.clone().setY(p.y + PH / 2), new THREE.Vector3(p.x * 0.35, 3.6, p.z * 0.35), new THREE.Vector3(mePos.x * 0.35, 3.4, mePos.z * 0.35), mePos.clone().setY(mePos.y + PH / 2)])), [pos, mePos]);
  const dust = useMemo(() => {
    const n = 420, a = new Float32Array(n * 3), rnd = (k: number) => { const x = Math.sin(k * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
    for (let k = 0; k < n; k++) { const rr = Math.sqrt(rnd(k)) * 1.7, th = rnd(k + 999) * Math.PI * 2; a[k * 3] = Math.cos(th) * rr; a[k * 3 + 1] = rnd(k + 555) * 4.2; a[k * 3 + 2] = Math.sin(th) * rr; }
    return a;
  }, []);
  const dustGeo = useMemo(() => new THREE.BufferGeometry(), []);
  const drift = dust.map((v, k) => (k % 3 === 1 ? (v + frame * 0.0035) % 4.2 : v + Math.sin(frame * 0.01 + k) * 0.02));
  dustGeo.setAttribute("position", new THREE.BufferAttribute(drift, 3));

  const t = frame / 30;
  const st = agent.st as any; // rig state is untyped JS
  const lit = Math.max(0, Math.min(CARDS.length - 1, Math.floor((frame - 40) / 14)));
  st.lookAround = 0.7 * prog(frame, 60, 90) * (1 - prog(frame, 170, 190));
  st.look = pos[lit].clone(); st.lookK = 0.8 * prog(frame, 50, 70) * (1 - prog(frame, 175, 190));
  st.yaw = Math.atan2(mePos.x, mePos.z) * ease(prog(frame, 180, 225));
  st.turning = prog(frame, 180, 190) * (1 - prog(frame, 215, 228));
  st.point = 0;
  st.pointAt = mePos.clone();
  st.pointAimK = 0.95 * ease(prog(frame, 222, 246)) * (1 - ease(prog(frame, 304, 322)));
  st.lookK = Math.max(st.lookK, prog(frame, 215, 235)); if (frame >= 190) st.look = mePos.clone();
  st.hatTouch = Math.sin(Math.PI * prog(frame, 300, 345));
  agent.updateAt(t);
  const reveal = ease(prog(frame, 268, 290));

  return (
    <>
      <color attach="background" args={["#030405"]} />
      <fog attach="fog" args={["#030405", 4, 14]} />
      <hemisphereLight args={["#9aa4b4", "#141010", 0.35 * lights]} />
      {/* noir key from above-front, hard rim from behind, a soft fill from the camera side */}
      <spotLight position={[1.2, 4.2, 2.2]} angle={0.5} penumbra={0.55} intensity={90 * lights} distance={10} decay={2} color="#ffffff" castShadow shadow-mapSize={[1024, 1024]} target-position={[0, 1, 0]} />
      <directionalLight position={[-1.5, 2.4, -2.5]} intensity={3.2 * lights} color="#ffffff" />
      <directionalLight position={[2, 1.6, 2]} intensity={0.5 * lights} color="#ffffff" />
      {/* mirror floor: the agent, the light shaft and the glowing panels reflect in it */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[9, 72]} />
        <MeshReflectorMaterial resolution={512} blur={[260, 90]} mixBlur={0.9} mixStrength={2.2} mirror={0.55} roughness={0.75} depthScale={0.6} minDepthThreshold={0.4} maxDepthThreshold={1.3} color="#0b0c0e" metalness={0.4} />
      </mesh>
      {Array.from({ length: 7 }, (_, k) => (
        <mesh key={k} rotation={[-Math.PI / 2, 0, 0.5]} position={[-0.9 + k * 0.32, 0.004, 0.4]}>
          <planeGeometry args={[0.14, 3.2]} /><meshBasicMaterial color="#ffffff" transparent opacity={0.05 * lights} depthWrite={false} />
        </mesh>
      ))}
      {/* light shaft from above with dust drifting in it */}
      <mesh position={[0.35, 2.3, 0.55]} rotation={[0, 0, -0.08]}>
        <coneGeometry args={[1.55, 4.6, 48, 1, true]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.035 * lights} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      <points geometry={dustGeo}>
        <pointsMaterial size={0.013} color="#ffffff" transparent opacity={0.55 * lights} blending={THREE.AdditiveBlending} depthWrite={false} sizeAttenuation />
      </points>
      <primitive object={agent.root} /><primitive object={agent.hat} /><primitive object={agent.gun} /><primitive object={agent.props} />
      {/* the ring of floating mirror-glass panels, far out, facing the agent */}
      {pos.map((p, i) => {
        const on = ease(prog(frame, 40 + i * 14, 64 + i * 14));
        const me = i === ME;
        const glow = me ? AMBER : ICE;
        const bright = me ? 0.45 + 0.55 * Math.max(prog(frame, 150, 190), reveal) : 1;
        const bob = Math.sin(frame * 0.03 + i * 1.7) * 0.05;
        tex.sweep[i].offset.x = ((frame * 0.006 + i * 0.37) % 2) - 1;
        if (on <= 0) return null;
        return (
          <group key={i} position={[p.x, p.y + bob + (1 - on) * -0.4, p.z]} rotation={[0.06, Math.atan2(p.x, p.z) + Math.PI, 0]}>
            {/* halo behind */}
            <mesh position={[0, 0, -0.12]} scale={[1.9 * on, 1.9 * on, 1]}><planeGeometry args={[PW, PH]} /><meshBasicMaterial map={tex.halo} color={glow} transparent opacity={0.22 * bright * on} blending={THREE.AdditiveBlending} depthWrite={false} fog={false} toneMapped={false} /></mesh>
            {/* glass slab with mirror reflections */}
            <mesh scale={[on, on, 1]}>
              <boxGeometry args={[PW, PH, 0.035]} />
              <meshPhysicalMaterial color={me ? "#3a2410" : "#0e1a24"} metalness={0.9} roughness={0.06} clearcoat={1} clearcoatRoughness={0.04} envMap={env} envMapIntensity={1.4} transparent opacity={0.42} depthWrite={false} />
            </mesh>
            <lineSegments scale={[on, on, 1]}>
              <edgesGeometry args={[new THREE.BoxGeometry(PW, PH, 0.035)]} />
              <lineBasicMaterial color={glow} transparent opacity={0.9 * bright} blending={THREE.AdditiveBlending} toneMapped={false} />
            </lineSegments>
            {/* ghost layer behind the text, for holographic depth */}
            <mesh position={[0, 0, -0.06]} scale={[on * 1.01, on * 1.01, 1]}><planeGeometry args={[PW, PH]} /><meshBasicMaterial map={tex.face[i]} transparent opacity={0.18 * bright} blending={THREE.AdditiveBlending} depthWrite={false} fog={false} toneMapped={false} /></mesh>
            {/* projected text */}
            <mesh position={[0, 0, 0.03]} scale={[on, on, 1]}><planeGeometry args={[PW, PH]} /><meshBasicMaterial map={tex.face[i]} transparent opacity={bright} blending={THREE.AdditiveBlending} depthWrite={false} fog={false} toneMapped={false} /></mesh>
            {me ? <mesh position={[0, 0, 0.035]} scale={[on, on, 1]}><planeGeometry args={[PW, PH]} /><meshBasicMaterial map={tex.reveal} transparent opacity={reveal} blending={THREE.AdditiveBlending} depthWrite={false} fog={false} toneMapped={false} /></mesh> : null}
            {/* light sweep across the glass */}
            <mesh position={[0, 0, 0.04]} scale={[on, on, 1]}><planeGeometry args={[PW, PH]} /><meshBasicMaterial map={tex.sweep[i]} transparent opacity={0.35} blending={THREE.AdditiveBlending} depthWrite={false} fog={false} /></mesh>
          </group>
        );
      })}
      {/* data beams from every competitor panel to the client panel; pulses travel when the agent points */}
      {curves.map((c, i) => {
        if (i === ME) return null;
        const pulse = prog(frame, 226 + i * 4, 266 + i * 4);
        const pt = pulse > 0 && pulse < 1 ? c.getPoint(ease(pulse)) : null;
        return (
          <group key={`b${i}`}>
            <Beam curve={c} t={ease(prog(frame, 150 + i * 6, 196 + i * 6))} color={ICE} opacity={0.45 + 0.5 * Math.sin(Math.PI * pulse)} />
            {pt ? (
              <sprite position={pt} scale={[0.32, 0.32, 1]}>
                <spriteMaterial map={tex.halo} color={pulse > 0.7 ? AMBER : ICE} transparent opacity={0.95} blending={THREE.AdditiveBlending} depthWrite={false} fog={false} toneMapped={false} />
              </sprite>
            ) : null}
          </group>
        );
      })}
    </>
  );
};

export const RasidIntro: React.FC = () => {
  const frame = useCurrentFrame();
  const tex = useGlassTextures();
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
