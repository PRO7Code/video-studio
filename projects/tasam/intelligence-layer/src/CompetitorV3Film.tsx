import React, { useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { MeshReflectorMaterial, RoundedBox } from "@react-three/drei";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import "./fonts";
import { FilmConfig } from "./config";
import { TimingContext, useTiming } from "./timing";
import { CameraContext, Key, applyCamera, cameraAt, project, useCameraKeys } from "./camera";
import { LAYER_Y } from "./layout";
import { prog, easeOut } from "./anim";
import { arabic, text } from "./fonts";
import { Stage } from "./three/Stage";
import { DataSourceNode } from "./three/DataSourceNode";
import { LightPath, ParticleFlow } from "./three/Streams";
import { Layer } from "./three/Layer";
import { PanelGlassMaterial } from "./three/Glass";
import { Glow } from "./three/Glow";
import { LookContext, lookFor, useLook } from "./three/look";
import { Captions } from "./overlays/Captions";
import { EndCard } from "./overlays/EndCard";
import { ConceptNote, Finish } from "./overlays/Finish";
import { Sound } from "./Sound";
import { CopyVariant, DECKS, Deck, EngineStrip, Icon, NODE, NodeLabels, V, VT, cuesFor, inCurve, outCurve, shiftTiming, storyFor } from "./CompetitorV2Film";

/**
 * TAWSAM — Competitor Intelligence, V3: same story and timing as V2, but everything lives in one 3D world.
 * Data chips are glass tiles travelling into the engine; the chart rises out of the engine as a glass panel;
 * the decision is three glass cards fed by gold beams; value plaques follow; a dark mirror floor reflects it all.
 * HTML typography is mapped onto each glass object with the shared camera projection.
 */
type V3 = [number, number, number];
export const COMPETITOR_V3_DURATION = V.duration;
const BASE_PX = 200; // design pixels per world unit for content mapped onto glass

type Lay = {
  node: Record<"rival" | "you", V3>;
  chart: { pos: V3; w: number; h: number };
  cards: V3[];
  card: { w: number; h: number };
  plaques: V3[];
  plaque: { w: number; h: number };
  tile: { w: number; h: number };
};
const WIDE: Lay = {
  node: NODE,
  chart: { pos: [-0.7, LAYER_Y + 1.5, 0.6], w: 5.4, h: 2.2 },
  cards: [2.75, 0, -2.75].map((x) => [x, LAYER_Y + 1.75, 0.6] as V3),
  card: { w: 2.5, h: 1.55 },
  plaques: [2.75, 0, -2.75].map((x) => [x, LAYER_Y + 1.6, 0.6] as V3),
  plaque: { w: 2.5, h: 0.62 },
  tile: { w: 2.0, h: 0.52 },
};
/** portrait (1080×1920): same world, closer camera; cards and plaques stack vertically above the engine */
const TALL: Lay = {
  node: { rival: [2.55, 0.75, 1.4], you: [-2.55, 0.75, 1.4] },
  chart: { pos: [0, LAYER_Y + 2.8, 2.6], w: 5.4, h: 2.2 },
  cards: [7.05, 5.38, 3.71].map((y) => [0, y, 1.0] as V3),
  card: { w: 2.5, h: 1.55 },
  plaques: [5.75, 4.95, 4.15].map((y) => [0, y, 0.6] as V3),
  plaque: { w: 2.5, h: 0.62 },
  tile: { w: 2.0, h: 0.52 },
};
const useLay = () => {
  const { width, height } = useVideoConfig();
  return height > width ? TALL : WIDE;
};

const CAM_BASE: Key[] = [
  { f: 0, pos: [0, 5.0, 19.5], target: [0, 1.25, 0], fov: 30 },
  { f: 96, pos: [1.4, 4.6, 16.8], target: [0.8, 1.4, 0], fov: 30 },
  { f: 196, pos: [0.4, 4.5, 14.8], target: [0, 2.5, 0], fov: 30 },
  { f: 340, pos: [-0.6, 4.6, 14.6], target: [0, 2.6, 0], fov: 30 },
  { f: 520, pos: [0.3, 4.5, 14.8], target: [0, 2.5, 0], fov: 30 },
  { f: 604, pos: [0, 5.8, 17.6], target: [0, 2.6, 0], fov: 30 },
  { f: 690, pos: [0, 7.2, 20.5], target: [0, 4.8, 0], fov: 30 },
];

/** price-watch variant: the analysis beat holds three pages, so everything after it runs 10 s later */
const PRICE_EXTRA = 300;
export const PRICE_T: VT = (() => {
  const t = shiftTiming(V, 300, PRICE_EXTRA);
  const L = (t.chartOut - t.chartIn) / 3;
  t.stages = [t.stages[0], t.stages[1], Math.round(t.chartIn + 2 * L), t.stages[3]];
  return t;
})();
export const PRICE_DURATION = PRICE_T.duration;
const CAM_TALL_BASE: Key[] = [
  { f: 0, pos: [0, 6.6, 15.6], target: [0, 3.4, 0], fov: 50 },
  { f: 96, pos: [0.6, 6.8, 14.7], target: [0, 3.8, 0], fov: 50 },
  { f: 196, pos: [0.3, 7.2, 14.4], target: [0, 4.4, 0], fov: 50 },
  { f: 340, pos: [-0.3, 7.4, 14.2], target: [0, 4.7, 0], fov: 50 },
  { f: 520, pos: [0.2, 7.2, 14.4], target: [0, 4.6, 0], fov: 50 },
  { f: 604, pos: [0, 8.0, 16.0], target: [0, 4.6, 0], fov: 50 },
  { f: 690, pos: [0, 9.2, 18.6], target: [0, 6.2, 0], fov: 50 },
];
const camFor = (shift: number, base: Key[] = CAM_BASE): Key[] => base.map((k) => (k.f >= 300 ? { ...k, f: k.f + shift } : k));
const CAM = camFor(0);
const CAM_PRICE = camFor(PRICE_EXTRA);
const CAM_TALL = camFor(0, CAM_TALL_BASE);
const CAM_TALL_PRICE = camFor(PRICE_EXTRA, CAM_TALL_BASE);
const priceCues = (T: VT) => {
  const L = (T.chartOut - T.chartIn) / 3;
  return [1, 2].flatMap((k) => [
    { at: Math.round(T.chartIn + k * L), file: "tick", volume: 0.26, frames: 15 },
    { at: Math.round(T.chartIn + k * L) + 4, file: "data", volume: 0.06, frames: 40 },
  ]).concat([{ at: Math.round(T.chartIn + 2 * L) + 52, file: "chime2", volume: 0.14, frames: 60 }]);
};

const CameraRig: React.FC = () => {
  const frame = useCurrentFrame();
  const keys = useCameraKeys();
  const { camera, size } = useThree();
  applyCamera(camera as THREE.PerspectiveCamera, cameraAt(frame, keys), size.width / size.height);
  return null;
};

/** a glass slab that faces the camera, rising into place; gold edge for executive output */
const GlassPanel: React.FC<{ pos: V3; w: number; h: number; appear: number; edge: string; edgeK?: number; rise?: number }> = ({ pos, w, h, appear, edge, edgeK = 0.5, rise = 0.5 }) => {
  const look = useLook();
  const frame = useCurrentFrame();
  const keys = useCameraKeys();
  const cam = cameraAt(frame, keys);
  const p: V3 = [pos[0], pos[1] - (1 - appear) * rise, pos[2]];
  const rot = useMemo(() => new THREE.Euler().setFromRotationMatrix(new THREE.Matrix4().lookAt(new THREE.Vector3(...cam.pos), new THREE.Vector3(...p), new THREE.Vector3(0, 1, 0))), [cam.pos[0], cam.pos[1], cam.pos[2], p[0], p[1], p[2]]);
  const frameGeom = useMemo(() => {
    const x = w / 2, y = h / 2;
    return new THREE.BufferGeometry().setFromPoints([[-x, -y], [x, -y], [x, y], [-x, y], [-x, -y]].map(([a, b]) => new THREE.Vector3(a, b, 0.031)));
  }, [w, h]);
  if (appear <= 0) return null;
  return (
    <group position={p} rotation={rot} scale={[1, 0.7 + 0.3 * appear, 1]}>
      <RoundedBox args={[w, h, 0.06]} radius={0.05} smoothness={4}>
        <PanelGlassMaterial opacity={appear * 1.3} />
      </RoundedBox>
      {/* @ts-expect-error three line element (not svg) */}
      <line geometry={frameGeom}>
        <lineBasicMaterial color={edge} transparent opacity={edgeK * appear} blending={look.blending} depthWrite={false} toneMapped={false} />
      </line>
      <Glow position={[0, 0, -0.15]} color={edge} size={Math.max(w, h) * 1.2} opacity={0.1 * appear} />
    </group>
  );
};

const Engine: React.FC<{ config: FilmConfig }> = ({ config }) => {
  const frame = useCurrentFrame();
  const T = useTiming() as VT;
  const c = config.brand.colors;
  const light = config.brand.theme === "light";
  const lay = useLay();
  const ins = useMemo(() => [-0.3, 0, 0.3].map((o) => inCurve(o, lay.node)), [lay]);
  const outs = useMemo(() => [-0.3, 0, 0.3].map((o) => outCurve(o, lay.node)), [lay]);
  const chipCurve = ins[1];
  const dim = 1 - (light ? 0.55 : 0.72) * prog(frame, T.endStart, T.endStart + 34);
  const look = useMemo(() => lookFor(light, c.background), [light, c.background]);
  const landings = [0, 1, 2, 3, 4].map((i) => T.collectIn + i * T.chipStagger + 40);
  const pulse = Math.max(0, ...landings.map((l) => 1 - Math.abs(frame - l) / 8)) * 0.35;
  const decide = T.decideIn + 2 * T.stepStagger + 8;
  const flash = Math.max(pulse, Math.max(0, 1 - Math.abs(frame - decide) / 12) ** 2 * 0.8, Math.max(0, 1 - Math.abs(frame - T.layerImpact) / 12) ** 2 * 0.5);
  const youGlow = prog(frame, T.impactIn, T.impactIn + 24);
  // beams: engine → each decision card (gold), engine → chart (white)
  const beams = useMemo(
    () => lay.cards.map(([x, y, z]) =>
        lay === TALL
          ? new THREE.CatmullRomCurve3([new THREE.Vector3(0.6, LAYER_Y + 0.08, 0.3), new THREE.Vector3(1.85, (LAYER_Y + y) / 2, z), new THREE.Vector3(lay.card.w / 2, y, z)])
          : new THREE.CatmullRomCurve3([new THREE.Vector3(x * 0.3, LAYER_Y + 0.08, 0.3), new THREE.Vector3(x * 0.75, LAYER_Y + 0.6, 0.5), new THREE.Vector3(x, y - lay.card.h / 2, z)]),
      ),
    [],
  );
  const chartBeam = useMemo(() => [-1.6, 0, 1.6].map((x) => new THREE.CatmullRomCurve3([new THREE.Vector3(x * 0.5, LAYER_Y + 0.08, 0.3), new THREE.Vector3(x * 0.8, LAYER_Y + 0.35, 0.5), new THREE.Vector3(x, lay.chart.pos[1] - lay.chart.h / 2, lay.chart.pos[2])])), []);
  const chartA = prog(frame, T.chartIn, T.chartIn + 22, easeOut) * (1 - prog(frame, T.chartOut - 16, T.chartOut));
  const decOut = 1 - prog(frame, T.decideOut - 16, T.decideOut);
  const plaqueOut = 1 - prog(frame, T.impactOut - 14, T.impactOut + 4);
  return (
    <LookContext.Provider value={look}>
      <CameraRig />
      <Stage background={c.background} primary={c.primary} raw={c.raw} insight={c.insight} dim={dim} light={light} />
      {/* dark mirror floor */}
      <mesh rotation-x={-Math.PI / 2} position={[0, -1.19, 0]}>
        <planeGeometry args={[80, 80]} />
        <MeshReflectorMaterial resolution={512} mirror={0.55} blur={[400, 120]} mixBlur={1} mixStrength={light ? 0.6 : 2.2} depthScale={0.6} minDepthThreshold={0.4} maxDepthThreshold={1.2} color={light ? c.background : "#07080b"} metalness={0.5} roughness={0.9} />
      </mesh>
      <DataSourceNode position={lay.node.rival} shape="icosahedron" color={c.raw} appear={prog(frame, T.sourcesIn, T.sourcesIn + 26, easeOut)} pulse={0} frame={frame} seed={0.4} />
      <DataSourceNode position={lay.node.you} shape="box" color={c.insight} appear={prog(frame, T.sourcesIn + T.sourceStagger, T.sourcesIn + T.sourceStagger + 26, easeOut)} pulse={0.7 * youGlow * dim} frame={frame} seed={2.1} />
      {ins.map((cv, i) => (
        <LightPath key={i} curve={cv} color={c.raw} progress={prog(frame, T.pathsDraw + i * 5, T.pathsDraw + 34 + i * 5)} opacity={0.4 * dim * (1 - 0.5 * prog(frame, T.chartOut, T.chartOut + 30))} />
      ))}
      <ParticleFlow curves={ins} perCurve={22} frame={frame} start={T.flowStart} end={T.flowEnd} travel={44} color={c.raw} size={0.17} intensity={dim} />
      <Layer form={prog(frame, T.layerForm, T.layerForm + 26, easeOut)} edge={prog(frame, T.layerForm + 4, T.layerForm + 34)} grid={prog(frame, T.layerImpact, T.layerImpact + 24)} scan={prog(frame, T.scan, T.scan + 30)} flash={flash} primary={c.primary} insight={c.insight} />
      <Glow position={[0, LAYER_Y + 0.1, 0]} color={c.insight} size={6} opacity={0.18 * prog(frame, T.stages[3], T.stages[3] + 30) * dim} />

      {/* data chips: glass tiles riding the inbound stream */}
      {[0, 1, 2, 3, 4].map((i) => {
        const s = T.collectIn + i * T.chipStagger;
        const t = prog(frame, s, s + 44);
        if (t <= 0 || t >= 1) return null;
        const p = chipCurve.getPoint(Math.min(0.97, t));
        const o = prog(t, 0, 0.15) * (1 - prog(t, 0.78, 1));
        return <GlassPanel key={i} pos={[p.x, p.y + 0.45, p.z]} w={lay.tile.w} h={lay.tile.h} appear={o} edge={c.primary} edgeK={0.45} rise={0} />;
      })}

      {/* analysis: the chart rises out of the engine */}
      {chartBeam.map((cv, i) => (
        <LightPath key={i} curve={cv} color={c.primary} progress={prog(frame, T.chartIn + i * 3, T.chartIn + 20 + i * 3)} opacity={0.35 * chartA * dim} />
      ))}
      <GlassPanel pos={lay.chart.pos} w={lay.chart.w} h={lay.chart.h} appear={chartA} edge={prog(frame, T.stages[2], T.stages[2] + 20) > 0.5 ? c.insight : c.primary} edgeK={0.5} rise={1.1} />

      {/* decision: three glass cards fed by gold beams */}
      {beams.map((cv, i) => {
        const s = T.decideIn + i * T.stepStagger;
        return <LightPath key={i} curve={cv} color={c.insight} progress={prog(frame, s - 6, s + 14)} opacity={0.75 * decOut * dim} />;
      })}
      <ParticleFlow curves={beams} perCurve={10} frame={frame} start={T.decideIn} end={T.decideOut - 10} travel={22} color={c.insight} size={0.16} intensity={dim * decOut} seed={140} />
      {lay.cards.map((pos, i) => {
        const s = T.decideIn + i * T.stepStagger;
        const a = prog(frame, s, s + 20, easeOut) * decOut;
        return <GlassPanel key={i} pos={pos} w={lay.card.w} h={lay.card.h} appear={a} edge={i === 2 ? c.insight : c.primary} edgeK={i === 2 ? 0.85 : 0.45} />;
      })}

      {/* value plaques */}
      {lay.plaques.map((pos, i) => {
        const a = prog(frame, T.impactIn + 6 + i * 10, T.impactIn + 26 + i * 10, easeOut) * plaqueOut;
        return <GlassPanel key={i} pos={pos} w={lay.plaque.w} h={lay.plaque.h} appear={a} edge={c.insight} edgeK={0.8} rise={0.4} />;
      })}

      {outs.map((cv, i) => (
        <LightPath key={i} curve={cv} color={c.insight} progress={prog(frame, T.toYou + i * 5, T.toYou + 30 + i * 5)} opacity={0.75 * dim} />
      ))}
      <ParticleFlow curves={outs} perCurve={24} frame={frame} start={T.toYou} end={T.endStart + 20} travel={36} color={c.insight} size={0.2} intensity={dim} seed={70} />
    </LookContext.Provider>
  );
};

/** maps HTML content onto a glass object: same projection + rise as the 3D panel */
const OnGlass: React.FC<{ pos: V3; w: number; h: number; appear: number; rise?: number; children: React.ReactNode }> = ({ pos, w, h, appear, rise = 0.5, children }) => {
  const frame = useCurrentFrame();
  const keys = useCameraKeys();
  const { width, height } = useVideoConfig();
  if (appear <= 0) return null;
  const pr = project([pos[0], pos[1] - (1 - appear) * rise, pos[2]], frame, width, height, keys);
  const W = w * BASE_PX, H = h * BASE_PX;
  const k = pr.scale / BASE_PX;
  return (
    <div style={{ position: "absolute", left: pr.x - W / 2, top: pr.y - H / 2, width: W, height: H, transform: `scale(${k}) scaleY(${0.7 + 0.3 * appear})`, transformOrigin: "50% 50%", opacity: appear, boxSizing: "border-box", direction: "rtl", overflow: "hidden" }}>
      {children}
    </div>
  );
};

type P = { config: FilmConfig; deck: Deck };
const glassTint = (light: boolean) => (light ? "linear-gradient(160deg, rgba(255,255,255,0.55), rgba(255,255,255,0.25))" : "linear-gradient(160deg, rgba(255,255,255,0.05), rgba(6,10,18,0.55))");

const ChipText: React.FC<P> = ({ config, deck }) => {
  const lay = useLay();
  const chipCurve = useMemo(() => inCurve(0, lay.node), [lay]);
  const frame = useCurrentFrame();
  const T = useTiming() as VT;
  const c = config.brand.colors;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {deck.chips.map((label, i) => {
        const s = T.collectIn + i * T.chipStagger;
        const t = prog(frame, s, s + 44);
        if (t <= 0 || t >= 1) return null;
        const p = chipCurve.getPoint(Math.min(0.97, t));
        const o = prog(t, 0, 0.15) * (1 - prog(t, 0.78, 1));
        return (
          <OnGlass key={label} pos={[p.x, p.y + 0.45, p.z]} w={lay.tile.w} h={lay.tile.h} appear={o} rise={0}>
            <div style={{ height: "100%", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: text, fontSize: 44, fontWeight: 500, color: c.text, background: glassTint(config.brand.theme === "light") }}>{label}</div>
          </OnGlass>
        );
      })}
    </AbsoluteFill>
  );
};

const ar = (n: number) => String(n).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[+d]);
const BELOW = "#FF7A6B";

/** price-watch variant: pages (website prices, app prices, live competitor offers) shown in turn on the analysis glass */
const PagesOnGlass: React.FC<P> = ({ config, deck }) => {
  const lay = useLay();
  const frame = useCurrentFrame();
  const T = useTiming() as VT;
  const c = config.brand.colors;
  const light = config.brand.theme === "light";
  const amber = light ? "#8A5A00" : c.insight;
  const pages = deck.pages!;
  const a = prog(frame, T.chartIn, T.chartIn + 22, easeOut) * (1 - prog(frame, T.chartOut - 16, T.chartOut));
  const L = (T.chartOut - T.chartIn) / pages.length;
  const rule = light ? "rgba(0,0,0,0.12)" : "rgba(255,255,255,0.1)";
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <OnGlass pos={lay.chart.pos} w={lay.chart.w} h={lay.chart.h} appear={a} rise={1.1}>
        <div style={{ height: "100%", position: "relative", background: glassTint(light), color: c.text, fontFamily: text }}>
          {pages.map((pg, k) => {
            const p0 = T.chartIn + k * L;
            const vis = prog(frame, p0 + (k ? 0 : 10), p0 + (k ? 12 : 22)) * (k === pages.length - 1 ? 1 : 1 - prog(frame, p0 + L - 10, p0 + L));
            if (vis <= 0) return null;
            const t = frame - p0;
            const noteA = prog(t, 70, 84, easeOut);
            return (
              <div key={k} style={{ position: "absolute", inset: 0, padding: "22px 40px 0", opacity: vis }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                  <span style={{ fontSize: 34, fontWeight: 500 }}>{pg.title}</span>
                  <span style={{ fontSize: 22, opacity: 0.6 }}>
                    {ar(k + 1)} / {ar(pages.length)} · أرقام توضيحية
                  </span>
                </div>
                {pg.kind === "grid" ? (
                  <>
                    <div style={{ display: "flex", height: 44, alignItems: "flex-end", fontSize: 24, opacity: 0.75, borderBottom: `1px solid ${rule}`, paddingBottom: 6 }}>
                      <span style={{ width: 240 }} />
                      {pg.channels.map((ch, j) => (
                        <span key={ch} style={{ flex: 1, textAlign: "center", color: j === 0 ? amber : c.text, fontWeight: j === 0 ? 600 : 400 }}>{ch}</span>
                      ))}
                    </div>
                    {pg.products.map((p, i) => {
                      const s = 8 + i * 10;
                      return (
                        <div key={p.name} style={{ display: "flex", alignItems: "center", height: 62, opacity: prog(t, s, s + 12, easeOut), borderBottom: `1px solid ${rule}` }}>
                          <span style={{ width: 240, fontSize: 28, fontWeight: 500 }}>{p.name}</span>
                          {p.prices.map((v, j) => {
                            const below = v < p.agreed;
                            const flag = below ? prog(t, s + 30 + j * 3, s + 40 + j * 3) : 0;
                            return (
                              <span key={j} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center" }}>
                                <span style={{ fontSize: 28, fontWeight: below || j === 0 ? 600 : 400, color: below && flag > 0.5 ? BELOW : j === 0 ? amber : c.text, opacity: below ? 1 : 0.8, padding: "0 12px", border: `1.5px solid rgba(255,122,107,${0.9 * flag})`, background: `rgba(255,122,107,${0.12 * flag})` }}>{ar(v)}</span>
                                {below && <span style={{ fontSize: 19, fontWeight: 600, color: BELOW, opacity: flag, marginTop: 1 }}>▼ {ar(p.agreed - v)}</span>}
                              </span>
                            );
                          })}
                        </div>
                      );
                    })}
                  </>
                ) : (
                  <div style={{ marginTop: 10 }}>
                    {pg.rows.map((r, i) => {
                      const s = 8 + i * 9;
                      const hot = r.hot ? prog(t, 50, 62) : 0;
                      return (
                        <div key={r.who} style={{ display: "flex", alignItems: "center", height: 56, opacity: prog(t, s, s + 12, easeOut), borderBottom: `1px solid ${rule}`, background: `rgba(212,175,55,${0.1 * hot})`, boxShadow: hot ? `inset -4px 0 0 ${c.insight}` : "none", padding: "0 14px" }}>
                          <span style={{ width: 170, fontSize: 28, fontWeight: 600, color: r.hot && hot > 0.5 ? amber : c.text }}>{r.who}</span>
                          <span style={{ flex: 1, fontSize: 27 }}>{r.what}</span>
                          <span style={{ fontSize: 23, opacity: 0.7 }}>{r.until}</span>
                        </div>
                      );
                    })}
                  </div>
                )}
                <div style={{ position: "absolute", right: 40, left: 40, bottom: 18, fontSize: 25, fontWeight: 500, color: pg.kind === "offers" ? amber : c.text, opacity: 0.95 * noteA }}>{pg.note}</div>
              </div>
            );
          })}
        </div>
      </OnGlass>
    </AbsoluteFill>
  );
};

const ChartOnGlass: React.FC<P> = ({ config, deck }) => {
  const lay = useLay();
  const frame = useCurrentFrame();
  const T = useTiming() as VT;
  const c = config.brand.colors;
  const light = config.brand.theme === "light";
  const amber = light ? "#8A5A00" : c.insight;
  const a = prog(frame, T.chartIn, T.chartIn + 22, easeOut) * (1 - prog(frame, T.chartOut - 16, T.chartOut));
  const W = lay.chart.w * BASE_PX, H = 300;
  const weeks = 16, dips = [3, 7, 11];
  const price = (w: number) => (dips.includes(w) || w === 15 ? 0.3 : 0.8 + 0.035 * Math.sin(w * 1.7));
  const x = (w: number) => 50 + (w / (weeks - 1)) * (W - 150);
  const y = (v: number) => H - 50 - v * (H - 96);
  const hist = Array.from({ length: 13 }, (_, w) => `${x(w)},${y(price(w))}`).join(" ");
  const fc = [12, 13, 14, 15].map((w) => `${x(w)},${y(price(w))}`).join(" ");
  const draw = prog(frame, T.chartIn + 14, T.chartIn + 62);
  const pat = prog(frame, T.chartIn + 66, T.chartIn + 82, easeOut);
  const fcA = prog(frame, T.stages[2], T.stages[2] + 26);
  const len = 3000;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <OnGlass pos={lay.chart.pos} w={lay.chart.w} h={lay.chart.h} appear={a} rise={1.1}>
        <div style={{ height: "100%", padding: "26px 0 0", boxSizing: "border-box", background: glassTint(light), color: c.text }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "0 40px" }}>
            <span style={{ fontFamily: text, fontSize: 36, fontWeight: 500 }}>{deck.chartTitle}</span>
            <span style={{ display: "flex", gap: 30, alignItems: "center", fontFamily: text, fontSize: 27 }}>
              <span style={{ display: "flex", gap: 10, alignItems: "center", opacity: 0.85 }}>
                <span style={{ width: 34, height: 4, background: c.text }} />
                تاريخي
              </span>
              <span style={{ display: "flex", gap: 10, alignItems: "center", color: amber, opacity: 0.35 + 0.65 * fcA }}>
                <span style={{ width: 34, height: 0, borderTop: `4px dashed ${c.insight}` }} />
                متوقع
              </span>
            </span>
          </div>
          <svg width={W} height={H} style={{ direction: "ltr", display: "block" }}>
            <line x1={x(12.5)} x2={x(12.5)} y1={20} y2={H - 30} stroke={c.text} strokeOpacity={0.25 * fcA} strokeDasharray="4 6" strokeWidth={2} />
            <text x={x(12.5) + 10} y={36} fill={c.text} fillOpacity={0.65 * fcA} fontSize={24} fontFamily={text}>اليوم</text>
            <polyline points={hist} fill="none" stroke={c.text} strokeOpacity={0.85} strokeWidth={4.5} strokeDasharray={len} strokeDashoffset={len * (1 - draw)} strokeLinejoin="round" strokeLinecap="round" />
            <polyline points={fc} fill="none" stroke={c.insight} strokeWidth={4.5} strokeDasharray="12 12" strokeDashoffset={-frame * 0.8} opacity={fcA} strokeLinejoin="round" />
            {dips.map((w, i) => (
              <g key={w} opacity={prog(frame, T.chartIn + 66 + i * 6, T.chartIn + 78 + i * 6)}>
                <circle cx={x(w)} cy={y(0.3)} r={12} fill="none" stroke={c.text} strokeWidth={3} />
                <text x={x(w)} y={y(0.3) + 40} fill={c.text} fillOpacity={0.85} fontSize={24} textAnchor="middle" fontFamily={text}>خصم</text>
                <rect x={x(w + 0.75) - 9} y={y(0.95) - 9} width={18} height={18} fill="none" stroke={c.text} strokeOpacity={0.8} strokeWidth={2.6} transform={`rotate(45 ${x(w + 0.75)} ${y(0.95)})`} />
              </g>
            ))}
            <text x={x(3.75)} y={y(0.95) - 22} fill={c.text} fillOpacity={0.75 * pat} fontSize={22} textAnchor="middle" fontFamily={text}>نفاد مخزون</text>
            <g opacity={fcA}>
              <circle cx={x(15)} cy={y(0.3)} r={20 + 4 * Math.sin(frame / 5)} fill={c.insight} opacity={0.22} />
              <circle cx={x(15)} cy={y(0.3)} r={12} fill={c.insight} />
              <text x={x(15) - 28} y={y(0.3) + 9} fill={amber} fontSize={28} textAnchor="end" fontFamily={text} fontWeight={600}>{deck.forecast}</text>
            </g>
          </svg>
          <div style={{ padding: "0 40px", fontFamily: text, fontSize: 30, opacity: 0.92 * pat }}>{deck.pattern}</div>
        </div>
      </OnGlass>
    </AbsoluteFill>
  );
};

const CardsOnGlass: React.FC<P> = ({ config, deck }) => {
  const lay = useLay();
  const frame = useCurrentFrame();
  const T = useTiming() as VT;
  const c = config.brand.colors;
  const light = config.brand.theme === "light";
  const amber = light ? "#8A5A00" : c.insight;
  const decOut = 1 - prog(frame, T.decideOut - 16, T.decideOut);
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {deck.steps.map((k, i) => {
        const s = T.decideIn + i * T.stepStagger;
        const a = prog(frame, s, s + 20, easeOut) * decOut;
        const t = frame - s;
        const gold = i === 2;
        return (
          <OnGlass key={i} pos={lay.cards[i]} w={lay.card.w} h={lay.card.h} appear={a}>
            <div style={{ height: "100%", padding: "26px 32px", boxSizing: "border-box", background: glassTint(light), color: c.text, position: "relative" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div style={{ fontFamily: arabic, fontSize: 36, fontWeight: 500, color: gold ? amber : c.text }}>
                  <span style={{ fontFamily: text, fontSize: 26, opacity: 0.6, marginInlineEnd: 12 }}>{["١", "٢", "٣"][i]}</span>
                  {k.tag}
                </div>
                <div style={{ fontFamily: text, fontSize: 19, opacity: 0.55 }}>مثال توضيحي</div>
              </div>
              <div style={{ display: "flex", gap: 18, alignItems: "center", marginTop: 22 }}>
                <div style={{ transform: "scale(1.35)", transformOrigin: "center" }}>
                  <Icon kind={i} color={gold ? c.insight : c.text} t={t} />
                </div>
                <div>
                  <div style={{ fontFamily: text, fontSize: 35, fontWeight: 500, lineHeight: 1.3, opacity: prog(t, 8, 22) }}>{k.action}</div>
                  <div style={{ fontFamily: text, fontSize: 27, color: gold ? amber : c.text, opacity: (gold ? 1 : 0.75) * prog(t, 14, 30), marginTop: 6 }}>{k.detail}</div>
                </div>
              </div>
              {gold && (
                <div style={{ position: "absolute", left: 30, bottom: 24, fontFamily: text, fontSize: 25, fontWeight: 600, color: "#0B0C0F", background: c.insight, padding: "5px 20px 5px 24px", clipPath: "polygon(0 0,100% 0,100% 100%,12px 100%,0 calc(100% - 14px))", opacity: prog(t, 44, 52), transform: `scale(${1.2 - 0.2 * prog(t, 44, 56, easeOut)})`, transformOrigin: "0% 100%" }}>
                  ✓ {deck.stamp}
                </div>
              )}
            </div>
          </OnGlass>
        );
      })}
    </AbsoluteFill>
  );
};

const PlaquesOnGlass: React.FC<P> = ({ config, deck }) => {
  const lay = useLay();
  const frame = useCurrentFrame();
  const T = useTiming() as VT;
  const c = config.brand.colors;
  const light = config.brand.theme === "light";
  const out = 1 - prog(frame, T.impactOut - 14, T.impactOut + 4);
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {deck.impact.map((v, i) => {
        const a = prog(frame, T.impactIn + 6 + i * 10, T.impactIn + 26 + i * 10, easeOut) * out;
        return (
          <OnGlass key={v} pos={lay.plaques[i]} w={lay.plaque.w} h={lay.plaque.h} appear={a} rise={0.4}>
            <div style={{ height: "100%", display: "flex", alignItems: "center", justifyContent: "center", gap: 14, fontFamily: text, fontSize: 36, fontWeight: 500, color: c.text, background: glassTint(light) }}>
              <span style={{ color: light ? "#8A5A00" : c.insight, fontSize: 26 }}>◆</span>
              {v}
            </div>
          </OnGlass>
        );
      })}
    </AbsoluteFill>
  );
};

export type CompetitorV3Props = FilmConfig & { copy: CopyVariant };

export const CompetitorV3Film: React.FC<CompetitorV3Props> = ({ copy, ...config }) => {
  const { width, height } = useVideoConfig();
  const deck = DECKS[copy] ?? DECKS.exec;
  const price = !!deck.pages;
  const T = price ? PRICE_T : V;
  const tall = height > width;
  const cam = tall ? (price ? CAM_TALL_PRICE : CAM_TALL) : price ? CAM_PRICE : CAM;
  const story = useMemo(() => storyFor(deck, T), [deck, T]);
  const cues = useMemo(() => (price ? [...cuesFor(T).filter((q) => !(q.at > T.chartIn + 40 && q.at < T.chartOut)), ...priceCues(T)] : cuesFor(T)), [price, T]);
  const c = config.brand.colors;
  return (
    <TimingContext.Provider value={T}>
      <CameraContext.Provider value={cam}>
        <AbsoluteFill style={{ backgroundColor: c.background }}>
          <ThreeCanvas width={width} height={height} dpr={1} gl={{ antialias: true, powerPreference: "high-performance" }}>
            <TimingContext.Provider value={T}>
              <CameraContext.Provider value={cam}>
                <Engine config={config} />
              </CameraContext.Provider>
            </TimingContext.Provider>
          </ThreeCanvas>
          <NodeLabels config={config} deck={deck} node={(height > width ? TALL : WIDE).node} />
          <EngineStrip config={config} deck={deck} />
          <ChipText config={config} deck={deck} />
          {deck.pages ? <PagesOnGlass config={config} deck={deck} /> : <ChartOnGlass config={config} deck={deck} />}
          <CardsOnGlass config={config} deck={deck} />
          <PlaquesOnGlass config={config} deck={deck} />
          <Captions config={config} story={story} />
          <EndCard config={config} />
          <Finish light={config.brand.theme === "light"} background={c.background} />
          <ConceptNote config={config} />
          <Sound config={config} extra={cues} bed="bed-long" />
        </AbsoluteFill>
      </CameraContext.Provider>
    </TimingContext.Provider>
  );
};
