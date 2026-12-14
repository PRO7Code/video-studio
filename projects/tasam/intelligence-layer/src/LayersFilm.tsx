import React, { useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import "./fonts";
import { FilmConfig, DataSource as Source } from "./config";
import { Timing, TimingContext, useTiming } from "./timing";
import { CameraContext, Key, applyCamera, cameraAt, project, useCameraKeys } from "./camera";
import { LAYER_SIZE, LAYER_Y } from "./layout";
import { prog, easeOut } from "./anim";
import { arabic, mono, text } from "./fonts";
import { Stage } from "./three/Stage";
import { DataSourceNode } from "./three/DataSourceNode";
import { LightPath, ParticleFlow, makeArc } from "./three/Streams";
import { Layer } from "./three/Layer";
import { PanelGlassMaterial } from "./three/Glass";
import { Glow } from "./three/Glow";
import { LookContext, lookFor } from "./three/look";
import { Captions } from "./overlays/Captions";
import { EndCard } from "./overlays/EndCard";
import { ConceptNote, Finish } from "./overlays/Finish";
import { Cue, Sound } from "./Sound";
import { Story } from "./story";

/**
 * "Layers & security" — a ~20 s companion clip for client meetings:
 * your systems connect over API → three layers rise (connect / knowledge / intelligence) →
 * a glass boundary closes around everything: your data stays with you → TAWSAM.
 */
type V3 = [number, number, number];
export const LAYERS_DURATION = 600;

type LT = Timing & { layers: [number, number, number]; domeIn: number; alertOut: number; optionsIn: number; secureOut: number };
export const L: LT = {
  duration: LAYERS_DURATION,
  sourcesIn: 12,
  sourceStagger: 7,
  labelsOut: 300,
  pathsDraw: 60,
  flowStart: 74,
  flowEnd: 520,
  coreCharge: 0,
  layerForm: 120,
  layerImpact: 196,
  layerTitle: 9999,
  scan: 250,
  refineStart: 9999,
  cardsIn: 9999,
  cardStagger: 0,
  layers: [120, 158, 196],
  domeIn: 330,
  alertOut: 395,
  optionsIn: 380,
  secureOut: 492,
  endStart: 500,
  endTitle: 514,
  endTagline: 530,
};
const L_PORTRAIT: LT = { ...L, narrow: true };

const LAYER_YS = [1.15, 2.25, 3.35];
const DOME = { r: 6.4, y0: -1.15, y1: 4.25 };

export const layersSources: Source[] = [
  { id: "store", labelAr: "المتجر", labelEn: "Store · API", shape: "box" },
  { id: "inventory", labelAr: "المخزون", labelEn: "Inventory · API", shape: "dodecahedron" },
  { id: "erp", labelAr: "المحاسبة", labelEn: "ERP · API", shape: "icosahedron" },
  { id: "crm", labelAr: "العملاء", labelEn: "CRM · API", shape: "octahedron" },
  { id: "ads", labelAr: "الإعلانات", labelEn: "Ads · API", shape: "torus" },
  { id: "market", labelAr: "المنصات", labelEn: "Marketplaces · API", shape: "knot" },
];

/** client systems sit on the floor, under the layers */
const sysPos = (i: number, n: number, narrow?: boolean): V3 => {
  const u = n === 1 ? 0 : (i / (n - 1)) * 2 - 1;
  return [u * (narrow ? 3.3 : 5.3), -0.35 + (i % 2) * 0.15, 1.1 - Math.abs(u) * 0.9 + (i % 2) * 0.9];
};

const LAYERS_CAMERA: Key[] = [
  { f: 0, pos: [0, 1.0, 19.5], target: [0, 0.9, 0], fov: 30 },
  { f: 150, pos: [3.6, 2.8, 16], target: [0, 1.2, 0], fov: 30 },
  { f: 310, pos: [-3.4, 4.4, 15.6], target: [0, 1.9, 0], fov: 30 },
  { f: 470, pos: [0.4, 6.6, 21], target: [0, 1.9, 0], fov: 30 },
  { f: 540, pos: [0, 8.6, 21.5], target: [0, 5.6, 0], fov: 30 },
  { f: 600, pos: [0, 8.8, 22.5], target: [0, 5.8, 0], fov: 30 },
];
const LAYERS_CAMERA_PORTRAIT: Key[] = LAYERS_CAMERA.map((k) => ({
  ...k,
  fov: 52,
  target: [k.target[0], k.target[1] + 1.2, k.target[2]],
  pos: [0, 1, 2].map((j) => k.target[j] + (k.pos[j] - k.target[j]) * 0.98 + (j === 1 ? 1.2 : 0)) as V3,
}));

const layersStory: Story = {
  chapters: [
    { num: "01", kickerAr: "الربط", titleAr: "يتصل بأي نظام عبر API", bodyAr: "تمنحه صلاحية الوصول فقط… وأنظمتك تبقى كما هي.", from: 18, to: 170 },
    { num: "02", kickerAr: "الطبقات", titleAr: "ثلاث طبقات فوق أعمالك", bodyAr: "الربط، ثم المعرفة، ثم الذكاء.", from: 180, to: 318 },
    { num: "03", kickerAr: "الأمان", titleAr: "بياناتك ما تطلع من عندك", bodyAr: "خاصة بك ومحمية… والتنبيهات فقط هي ما يصلك.", from: 330, to: 496 },
  ],
  events: [],
  clusters: [],
  pattern: { from: 0, to: 0, textAr: "" },
  kindLabelAr: {} as Story["kindLabelAr"],
};

const LAYER_INFO = [
  { nameAr: "الربط", descAr: "واجهات API بصلاحية وصول" },
  { nameAr: "المعرفة", descAr: "بياناتك محفوظة ومؤرّخة" },
  { nameAr: "الذكاء", descAr: "أنماط · تنبيهات · توصيات" },
];
/** protection layers for the data TAWSAM holds (concept) */
const OPTIONS = ["صلاحية قراءة فقط", "تشفير كامل", "سجل لكل وصول"];
const OPT_STAGGER = 16;

const ringCurve = (y: number) =>
  new THREE.CatmullRomCurve3(
    Array.from({ length: 64 }, (_, i) => new THREE.Vector3(Math.sin((i / 64) * Math.PI * 2) * DOME.r, y, Math.cos((i / 64) * Math.PI * 2) * DOME.r)),
    true,
  );

const CameraRig: React.FC = () => {
  const frame = useCurrentFrame();
  const keys = useCameraKeys();
  const { camera, size } = useThree();
  applyCamera(camera as THREE.PerspectiveCamera, cameraAt(frame, keys), size.width / size.height);
  return null;
};

const LayersScene: React.FC<{ config: FilmConfig }> = ({ config }) => {
  const frame = useCurrentFrame();
  const T = useTiming() as LT;
  const c = config.brand.colors;
  const light = config.brand.theme === "light";
  const n = config.sources.length;
  const pos = useMemo(() => config.sources.map((_, i) => sysPos(i, n, T.narrow)), [config.sources, n, T.narrow]);
  // each system → the underside of the connect layer
  const up = useMemo(() => pos.map((p) => makeArc([p[0], p[1] + 0.3, p[2]], [p[0] * 0.45, LAYER_YS[0] - 0.1, p[2] * 0.4], 0.5)), [pos]);
  // layer → layer: vertical feeds
  const feeds = useMemo(
    () =>
      [0, 1].flatMap((l) =>
        [-0.55, -0.18, 0.18, 0.55].map(
          (x) => new THREE.CatmullRomCurve3([new THREE.Vector3(x * 4, LAYER_YS[l] + 0.08, x * 1.2), new THREE.Vector3(x * 3.2, (LAYER_YS[l] + LAYER_YS[l + 1]) / 2, x), new THREE.Vector3(x * 2.4, LAYER_YS[l + 1] - 0.08, x * 0.8)]),
        ),
      ),
    [],
  );
  // only alerts leave: intelligence layer → up and out of the boundary
  const alertPath = useMemo(() => [new THREE.CatmullRomCurve3([new THREE.Vector3(0, LAYER_YS[2] + 0.1, 0), new THREE.Vector3(0.1, 4.3, 0.3), new THREE.Vector3(0.3, 5.2, 0.6)])], []);
  const rings = useMemo(() => [ringCurve(DOME.y0 + 0.02), ringCurve(DOME.y1)], []);
  const dim = 1 - (light ? 0.55 : 0.7) * prog(frame, T.endStart, T.endStart + 30);
  const dome = prog(frame, T.domeIn, T.domeIn + 40, easeOut) * (1 - 0.6 * prog(frame, T.endStart, T.endStart + 30));
  const domeFlash = Math.max(0, 1 - Math.abs(frame - (T.domeIn + 40)) / 12) ** 2;
  const look = useMemo(() => lookFor(light, c.background), [light, c.background]);
  return (
    <LookContext.Provider value={look}>
      <CameraRig />
      <Stage background={c.background} primary={c.primary} raw={c.raw} insight={c.insight} dim={dim} light={light} />
      {config.sources.map((s, i) => {
        const a = T.sourcesIn + i * T.sourceStagger;
        const ph = (frame - T.flowStart + i * 9) / 34;
        const pulse = frame > T.flowStart && frame < T.flowEnd ? Math.max(0, 1 - (ph - Math.floor(ph)) * 4) * 0.6 : 0;
        return <DataSourceNode key={s.id} position={pos[i]} shape={s.shape} color={c.raw} appear={prog(frame, a, a + 26, easeOut)} pulse={pulse * dim} frame={frame} seed={i * 1.3} />;
      })}
      {/* API connectors: an amber ring snaps onto each system as it is granted access */}
      {pos.map((p, i) => {
        const k = prog(frame, T.pathsDraw + i * 6, T.pathsDraw + i * 6 + 18, easeOut);
        if (k <= 0) return null;
        return (
          <group key={i} position={[p[0], p[1] + 0.62, p[2]]} rotation-x={-Math.PI / 2} scale={0.6 + 0.4 * k}>
            <mesh>
              <torusGeometry args={[0.36, 0.022, 8, 48]} />
              <meshBasicMaterial color={c.insight} transparent opacity={0.9 * k * dim} toneMapped={false} />
            </mesh>
          </group>
        );
      })}
      {up.map((curve, i) => (
        <LightPath key={i} curve={curve} color={c.insight} progress={prog(frame, T.pathsDraw + 10 + i * 6, T.pathsDraw + 40 + i * 6)} opacity={0.6 * dim} />
      ))}
      <ParticleFlow curves={up} perCurve={18} frame={frame} start={T.flowStart} end={T.flowEnd} travel={40} color={c.raw} size={0.17} intensity={dim} />
      <ParticleFlow curves={feeds.slice(0, 4)} perCurve={14} frame={frame} start={T.layers[1] + 10} end={T.flowEnd} travel={26} color={c.primary} size={0.15} intensity={dim} seed={30} />
      <ParticleFlow curves={feeds.slice(4)} perCurve={14} frame={frame} start={T.layers[2] + 10} end={T.flowEnd} travel={26} color={c.primary} size={0.15} intensity={dim} seed={60} />
      {T.layers.map((at, l) => {
        const form = prog(frame, at, at + 26, easeOut);
        const flash = Math.max(0, 1 - Math.abs(frame - (at + 8)) / 12) ** 2 * (l === 2 ? 1 : 0.45);
        return (
          <group key={l} position={[0, LAYER_YS[l] - LAYER_Y, 0]}>
            <Layer form={form} edge={prog(frame, at + 4, at + 34)} grid={prog(frame, at + 8, at + 30)} scan={l === 2 ? prog(frame, T.scan, T.scan + 30) : 0} flash={flash} primary={l === 2 ? c.insight : c.primary} insight={c.insight} />
          </group>
        );
      })}
      {/* the boundary: your environment. glass cylinder + amber rings */}
      {dome > 0 && (
        <>
          <mesh position={[0, (DOME.y0 + DOME.y1) / 2, 0]} scale={[1, dome, 1]}>
            <cylinderGeometry args={[DOME.r, DOME.r, DOME.y1 - DOME.y0, 96, 1, true]} />
            <PanelGlassMaterial tint={light ? "#ffffff" : "#ffe7b8"} opacity={0.7 * dome} />
          </mesh>
          {rings.map((r, i) => (
            <LightPath key={i} curve={r} color={c.insight} progress={prog(frame, T.domeIn + i * 10, T.domeIn + 40 + i * 10)} opacity={0.85 * dim} />
          ))}
          <Glow position={[0, 1.5, 0]} color={c.insight} size={14} opacity={0.12 * dome + domeFlash * 0.35} />
        </>
      )}
      <ParticleFlow curves={alertPath} perCurve={10} frame={frame} start={T.alertOut} end={T.endStart + 10} travel={30} color={c.insight} size={0.24} intensity={dim} seed={120} />
    </LookContext.Provider>
  );
};

/** layer names (left of each slab in landscape, centred in front in portrait) */
const LayerLabels: React.FC<{ config: FilmConfig }> = ({ config }) => {
  const frame = useCurrentFrame();
  const T = useTiming() as LT;
  const keys = useCameraKeys();
  const { width, height } = useVideoConfig();
  const portrait = height > width;
  const c = config.brand.colors;
  const light = config.brand.theme === "light";
  const out = 1 - prog(frame, T.endStart - 14, T.endStart + 6);
  const quiet = 1 - 0.45 * prog(frame, T.domeIn, T.domeIn + 30);
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {LAYER_INFO.map((info, l) => {
        const o = prog(frame, T.layers[l] + 16, T.layers[l] + 36, easeOut) * out * quiet;
        if (o <= 0) return null;
        const p: V3 = portrait ? [0, LAYER_YS[l] - 0.08, LAYER_SIZE.d / 2] : [-LAYER_SIZE.w / 2 - 0.1, LAYER_YS[l], LAYER_SIZE.d / 2];
        const pr = project(p, frame, width, height, keys);
        return (
          <div
            key={l}
            style={{
              position: "absolute",
              left: pr.x,
              top: pr.y,
              transform: portrait ? `translate(-50%, 6px)` : `translate(calc(-100% - 18px), -50%)`,
              opacity: o,
              direction: "rtl",
              textAlign: portrait ? "center" : "left",
              whiteSpace: "nowrap",
              padding: portrait ? "6px 18px" : "6px 16px",
              background: light ? "rgba(255,255,255,0.9)" : "rgba(11,12,15,0.78)",
              borderInlineStart: `3px solid ${l === 2 ? c.insight : c.primary}`,
              borderRadius: 4,
            }}
          >
            <div style={{ display: "flex", gap: 10, alignItems: "baseline", justifyContent: portrait ? "center" : "flex-start" }}>
              <span style={{ fontFamily: mono, fontSize: portrait ? 18 : 14, color: light ? "#8A5A00" : c.insight }}>{`0${l + 1}`}</span>
              <span style={{ fontFamily: arabic, fontSize: portrait ? 30 : 26, fontWeight: 500, color: c.text }}>{info.nameAr}</span>
            </div>
            <div style={{ fontFamily: text, fontSize: portrait ? 21 : 17, color: c.text, opacity: 0.75, marginTop: 1 }}>{info.descAr}</div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

/** system names on the floor, each tagged with its API connector */
const SystemLabels: React.FC<{ config: FilmConfig }> = ({ config }) => {
  const frame = useCurrentFrame();
  const T = useTiming() as LT;
  const keys = useCameraKeys();
  const { width, height } = useVideoConfig();
  const portrait = height > width;
  const out = 1 - prog(frame, T.labelsOut, T.labelsOut + 20);
  if (out <= 0) return null;
  const n = config.sources.length;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {config.sources.map((s, i) => {
        const p = sysPos(i, n, T.narrow);
        const o = prog(frame, T.sourcesIn + i * T.sourceStagger + 10, T.sourcesIn + i * T.sourceStagger + 30, easeOut) * out;
        const pr = project([p[0], p[1] - 0.75, p[2]], frame, width, height, keys);
        return (
          <div key={s.id} style={{ position: "absolute", left: pr.x, top: pr.y, transform: "translate(-50%, 0)", opacity: o, textAlign: "center", whiteSpace: "nowrap", color: config.brand.colors.text }}>
            <div style={{ fontFamily: arabic, fontSize: portrait ? 24 : 24, direction: "rtl", textShadow: "0 0 18px rgba(0,0,0,0.9)" }}>{s.labelAr}</div>
            <div style={{ fontFamily: mono, fontSize: portrait ? 13 : 12, letterSpacing: 2.5, opacity: 0.6, textTransform: "uppercase", color: prog(frame, T.pathsDraw + i * 6, T.pathsDraw + i * 6 + 18) > 0.5 ? config.brand.colors.insight : undefined }}>{s.labelEn}</div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

/** security beat: lock badge on the boundary, "alerts only" tag, and the storage options */
const SecureOverlay: React.FC<{ config: FilmConfig }> = ({ config }) => {
  const frame = useCurrentFrame();
  const T = useTiming() as LT;
  const keys = useCameraKeys();
  const { width, height } = useVideoConfig();
  const portrait = height > width;
  const c = config.brand.colors;
  const light = config.brand.theme === "light";
  const amberText = light ? "#8A5A00" : c.insight;
  const out = 1 - prog(frame, T.secureOut - 12, T.secureOut + 6);
  const lockO = prog(frame, T.domeIn + 30, T.domeIn + 50, easeOut) * out;
  const alertO = prog(frame, T.alertOut + 20, T.alertOut + 40, easeOut) * out;
  const alert = project([0.3, 5.2, 0.6], frame, width, height, keys);
  const plate = light ? "rgba(255,255,255,0.92)" : "rgba(11,12,15,0.85)";
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {alertO > 0 && (
        <div style={{ position: "absolute", left: alert.x - 16, top: alert.y, transform: "translate(-100%, -50%)", opacity: alertO, direction: "rtl", padding: "6px 14px", background: plate, borderLeft: `3px solid ${c.insight}`, borderRadius: 4, whiteSpace: "nowrap" }}>
          <div style={{ fontFamily: text, fontSize: portrait ? 22 : 18, fontWeight: 600, color: amberText }}>التنبيهات فقط تخرج إليك</div>
        </div>
      )}
      {/* storage options (concept) */}
      <div style={{ position: "absolute", left: 0, right: 0, bottom: portrait ? 300 : 120, display: "flex", flexDirection: portrait ? "column" : "row", alignItems: "center", justifyContent: "center", gap: portrait ? 14 : 18, direction: "rtl" }}>
{lockO > 0 && (
        <div style={{ transform: `scale(${0.9 + 0.1 * lockO})`, opacity: lockO, display: "flex", gap: 12, alignItems: "center", direction: "rtl", padding: "8px 18px", background: plate, border: `1px solid ${c.insight}`, borderRadius: 6 }}>
          <svg width={26} height={30} viewBox="0 0 26 30">
            <rect x={3} y={13} width={20} height={15} rx={3} fill="none" stroke={c.insight} strokeWidth={2.4} />
            <path d="M7 13 V9 a6 6 0 0 1 12 0 V13" fill="none" stroke={c.insight} strokeWidth={2.4} />
            <circle cx={13} cy={20.5} r={2} fill={c.insight} />
          </svg>
          <div style={{ fontFamily: text, fontSize: portrait ? 24 : 20, fontWeight: 600, color: amberText }}>بيئتك · بياناتك</div>
        </div>
      )}
        <div style={{ fontFamily: text, fontSize: portrait ? 22 : 17, color: c.text, opacity: 0.7 * prog(frame, T.optionsIn, T.optionsIn + 16) * out, marginInlineEnd: portrait ? 0 : 6 }}>طبقات حماية لبياناتك</div>
        {OPTIONS.map((o, i) => {
          const a = prog(frame, T.optionsIn + 10 + i * OPT_STAGGER, T.optionsIn + 28 + i * OPT_STAGGER, easeOut) * out;
          return (
            <div key={o} style={{ opacity: a, transform: `translateY(${(1 - a) * 12}px)`, fontFamily: text, fontSize: portrait ? 26 : 20, fontWeight: 500, color: c.text, padding: portrait ? "10px 26px" : "8px 20px", background: plate, border: `1px solid ${c.insight}`, clipPath: "polygon(0 0,100% 0,100% 100%,12px 100%,0 calc(100% - 14px))", whiteSpace: "nowrap" }}>
              <span style={{ color: amberText, marginInlineEnd: 8 }}>✓</span>
              {o}
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

const cues: Cue[] = [
  ...L.layers.slice(0, 2).map((at) => ({ at: at + 4, file: "swell", volume: 0.18, frames: 30 })),
  ...L.layers.slice(0, 2).map((at) => ({ at: at + 8, file: "tick", volume: 0.3, frames: 15 })),
  ...layersSources.map((_, i) => ({ at: L.pathsDraw + i * 6 + 10, file: "tick", volume: 0.14, frames: 15 })),
  { at: L.domeIn - 20, file: "swell", volume: 0.26, frames: 30 },
  { at: L.domeIn + 40, file: "impact", volume: 0.4, frames: 90 },
  { at: L.alertOut + 22, file: "chime3", volume: 0.16, frames: 66 },
  ...OPTIONS.map((_, i) => ({ at: L.optionsIn + 12 + i * OPT_STAGGER, file: "tick", volume: 0.2, frames: 15 })),
];

export const LayersFilm: React.FC<FilmConfig> = (config) => {
  const { width, height } = useVideoConfig();
  const portrait = height > width;
  const timing = portrait ? L_PORTRAIT : L;
  const keys = portrait ? LAYERS_CAMERA_PORTRAIT : LAYERS_CAMERA;
  const c = config.brand.colors;
  return (
    <TimingContext.Provider value={timing}>
      <CameraContext.Provider value={keys}>
        <AbsoluteFill style={{ backgroundColor: c.background }}>
          <ThreeCanvas width={width} height={height} dpr={1} gl={{ antialias: true, powerPreference: "high-performance" }}>
            <TimingContext.Provider value={timing}>
              <CameraContext.Provider value={keys}>
                <LayersScene config={config} />
              </CameraContext.Provider>
            </TimingContext.Provider>
          </ThreeCanvas>
          <SystemLabels config={config} />
          <LayerLabels config={config} />
          <SecureOverlay config={config} />
          <Captions config={config} story={layersStory} />
          <EndCard config={config} />
          <Finish light={config.brand.theme === "light"} background={c.background} />
          <ConceptNote config={config} />
          <Sound config={config} extra={cues} bed="bed-long" />
        </AbsoluteFill>
      </CameraContext.Provider>
    </TimingContext.Provider>
  );
};
