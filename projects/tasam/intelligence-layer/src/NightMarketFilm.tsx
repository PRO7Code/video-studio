import { ClientOpen } from "./overlays/ClientMark";
import React, { useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { MeshReflectorMaterial } from "@react-three/drei";
import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import "./fonts";
import { FilmConfig } from "./config";
import { Timing, TimingContext, useTiming } from "./timing";
import { CameraContext, Key, applyCamera, cameraAt, project, useCameraKeys } from "./camera";
import { LAYER_Y } from "./layout";
import { prog, easeOut } from "./anim";
import { arabic, mono, text } from "./fonts";
import { Stage } from "./three/Stage";
import { LightPath, ParticleFlow } from "./three/Streams";
import { Layer } from "./three/Layer";
import { Glow } from "./three/Glow";
import { LookContext, lookFor } from "./three/look";
import { Captions } from "./overlays/Captions";
import { EndCard } from "./overlays/EndCard";
import { Finish } from "./overlays/Finish";
import { Cue, Sound } from "./Sound";
import { Story } from "./story";
import { SAUDI_OUTLINE } from "./geo/saudi";

/**
 * "ليلة في السوق" — one night in the Saudi market, for Alsaif Gallery.
 * A glass map of Saudi Arabia at night, branches glowing gold. While the stores are closed, competitors move
 * (red pulses, each with a clock time). TAWSAM descends over the map like a glass sky and catches every move.
 * 6:00 am: the manager's phone already holds the alerts and the recommendations. 9:00 am: the counter-offer
 * goes live across every branch (a gold wave). Map outline: real; branch cities: illustrative; every event,
 * price and time: illustrative (labelled on screen).
 */
type V3 = [number, number, number];
export const NIGHT_DURATION = 1640; // ~55 s

type NT = Timing & { phoneIn: number; phoneOut: number; approve: number; offerIn: number; offerOut: number; eventsOut: number; dataIn: number; dataMorph: number; dataProducts: number; dataPunch: number; dataOut: number };
export const N: NT = {
  duration: NIGHT_DURATION,
  sourcesIn: 0,
  sourceStagger: 0,
  labelsOut: 9999,
  pathsDraw: 9999,
  flowStart: 9999,
  flowEnd: 9999,
  coreCharge: 9999,
  layerForm: 440,
  layerImpact: 486,
  layerTitle: 9999,
  scan: 520,
  refineStart: 9999,
  cardsIn: 9999,
  cardStagger: 0,
  eventsOut: 640,
  phoneIn: 652,
  approve: 812,
  phoneOut: 862,
  offerIn: 876,
  offerOut: 1040,
  dataIn: 1046,
  dataMorph: 1186,
  dataProducts: 1306,
  dataPunch: 1416,
  dataOut: 1480,
  endStart: 1486,
  endTitle: 1500,
  endTagline: 1520,
};

// ── geography: lon/lat → world (map lies on the floor, north away from camera) ─────────────────────────────
const K = 0.55, LON0 = 45.1, LAT0 = 24.0, MAP_H = 0.28;
const geo = (lat: number, lon: number, y = MAP_H): V3 => [(lon - LON0) * K, y, (LAT0 - lat) * K];

/** cities that light up as branches: positions are real cities, the branch set is illustrative */
const CITIES: { ar: string; lat: number; lon: number; label?: boolean }[] = [
  { ar: "الرياض", lat: 24.71, lon: 46.68, label: true },
  { ar: "جدة", lat: 21.54, lon: 39.17, label: true },
  { ar: "الدمام", lat: 26.43, lon: 50.1, label: true },
  { ar: "مكة", lat: 21.39, lon: 39.86 },
  { ar: "المدينة", lat: 24.47, lon: 39.61 },
  { ar: "الخبر", lat: 26.28, lon: 50.21 },
  { ar: "الأحساء", lat: 25.38, lon: 49.59 },
  { ar: "الجبيل", lat: 27.01, lon: 49.66 },
  { ar: "بريدة", lat: 26.33, lon: 43.97 },
  { ar: "حائل", lat: 27.52, lon: 41.69 },
  { ar: "تبوك", lat: 28.38, lon: 36.57 },
  { ar: "أبها", lat: 18.22, lon: 42.5 },
  { ar: "خميس مشيط", lat: 18.3, lon: 42.73 },
  { ar: "جازان", lat: 16.89, lon: 42.57 },
  { ar: "نجران", lat: 17.49, lon: 44.13 },
  { ar: "الطائف", lat: 21.27, lon: 40.42 },
  { ar: "ينبع", lat: 24.09, lon: 38.06 },
  { ar: "الخرج", lat: 24.15, lon: 47.31 },
  { ar: "حفر الباطن", lat: 28.43, lon: 45.97 },
  { ar: "سكاكا", lat: 29.97, lon: 40.21 },
  { ar: "الباحة", lat: 20.01, lon: 41.47 },
  { ar: "عنيزة", lat: 26.08, lon: 43.99 },
];
const RIYADH = geo(24.71, 46.68);
const ONLINE: V3 = [1.6, 2.0, -4.6]; // the web: a node hovering over the north of the map

type Ev = { at: number; clock: string; where: string; text: string; sub: string; p: V3; dx?: number; dxP?: number };
// real Google Shopping KSA findings, captured 19 Dec 2026 06:31 (KSA) via DataForSEO; see docs/alsaif-price-radar-2026-12-19.md
const SHOP = "Google Shopping";
const SEEN = "١٩ ديسمبر";
const EVENTS: Ev[] = [
  { at: 150, clock: SEEN, where: SHOP, text: "إكسترا: نفس ثلاجتك بـ ٢٬٥٠٩ ر.س", sub: "سامسونج RT38CG6420 · سعرك ٢٬٥٩٩", p: geo(24.71, 46.68), dx: -190, dxP: 150 },
  { at: 205, clock: SEEN, where: SHOP, text: "السبيعي: نفس ثلاجتك بـ ٣٬٥٧٠ ر.س", sub: "سامسونج RT58K7050 · سعرك ٣٬٨٩٩", p: geo(21.54, 39.17) },
  { at: 260, clock: SEEN, where: SHOP, text: "أمازون: قلاية فيليبس ٦٤٠ بدل ١٬١٩٩", sub: "قوقل يعلّمها «سعر مخفَّض»", p: geo(26.43, 50.1), dx: 70 },
  { at: 315, clock: SEEN, where: SHOP, text: "نون: قلاية NA230 بـ ٤٠٢ ر.س", sub: "نفس الموديل في إكسترا بـ ٤٩٨", p: ONLINE, dx: -320 },
  { at: 370, clock: SEEN, where: SHOP, text: "إكسترا: ثلاجة ٥٦٤ لتر بـ ٣٬٢٩٩", sub: "قوقل يعلّمها «سعر منخفض»", p: ONLINE, dx: -320 },
];
const RED = "#FF5A4A";
const LAYER_LIFT = 0.7; // TAWSAM sky hangs this far above its usual height
const layerY = (frame: number) => LAYER_Y + LAYER_LIFT + (1 - prog(frame, N.layerForm, N.layerImpact, easeOut)) * 4.5;
const LAYER_SCALE: V3 = [1.75, 1, 2.15];

/** the night: 23:00 → 05:00 during the market moves, 05:00 → 06:00, then 06:00 → 06:30 (phone), 09:00 → 09:20 (offer) */
const CLOCK_KEYS: [number, number][] = [
  [0, 23 * 60],
  [150, 23 * 60 + 40],
  [205, 25 * 60 + 15],
  [260, 26 * 60 + 30],
  [315, 27 * 60 + 10],
  [370, 28 * 60 + 20],
  [440, 29 * 60],
  [640, 29 * 60 + 58],
  [652, 30 * 60],
  [862, 30 * 60 + 30],
  [876, 33 * 60],
  [1040, 33 * 60 + 20],
];
const ar = (s: string) => s.replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[+d]);
const clockAt = (frame: number) => {
  const xs = CLOCK_KEYS.map((k) => k[0]), ys = CLOCK_KEYS.map((k) => k[1]);
  const m = Math.floor(interpolate(frame, xs, ys, { extrapolateLeft: "clamp", extrapolateRight: "clamp" })) % (24 * 60);
  const h = Math.floor(m / 60), mm = m % 60;
  const pm = h >= 12;
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return { txt: ar(`${h12}:${String(mm).padStart(2, "0")}`), ampm: pm ? "م" : "ص", night: m >= 23 * 60 || m < 6 * 60 };
};

/**
 * Cinematic orbit: each shot is an angle around the map (deg, 0 = from the south), a ground radius, a height
 * and a look-at point. Shots are smoothed (Catmull-Rom) and sampled densely, so the camera keeps travelling
 * on a circle instead of cutting chords between keys.
 */
type Shot = { f: number; a: number; r: number; h: number; t: V3; fov: number; dx?: number };
const orbit = (shots: Shot[], end: number): Key[] => {
  const pk: Key[] = shots.map((q) => ({ f: q.f, pos: [q.a, q.r, q.h], target: q.t, fov: q.fov }));
  const dk: Key[] = shots.map((q) => ({ f: q.f, pos: [q.dx ?? 0, 0, 0], target: [0, 0, 0], fov: 0 }));
  const out: Key[] = [];
  for (let f = 0; f <= end; f += 4) {
    const { pos: [ang, r, h], target, fov } = cameraAt(f, pk);
    const dx = cameraAt(f, dk).pos[0];
    const th = (ang * Math.PI) / 180;
    out.push({ f, pos: [target[0] + Math.sin(th) * r + dx, h, target[2] + Math.cos(th) * r], target: [target[0] + dx, target[1], target[2]], fov });
  }
  return out;
};

const CAM_WIDE: Key[] = orbit([
  { f: 0, a: -30, r: 16.8, h: 10.4, t: [0, 0, 0.2], fov: 32 },
  { f: 150, a: 0, r: 14.8, h: 9.8, t: [0.2, 0, 0.2], fov: 32 },
  { f: 300, a: 35, r: 13.8, h: 9.2, t: [0, 0.1, 0.2], fov: 32 },
  { f: 420, a: 70, r: 13.6, h: 9.4, t: [0, 0.2, 0.2], fov: 32 },
  { f: 500, a: 100, r: 18.2, h: 13.4, t: [0, 1.2, -0.2], fov: 32 },
  { f: 630, a: 140, r: 17.6, h: 13.0, t: [0, 1.1, -0.2], fov: 32 },
  { f: 690, a: 165, r: 15.2, h: 11.4, t: [0, 1.0, 0.4], fov: 32, dx: -2.3 },
  { f: 850, a: 195, r: 14.8, h: 11.2, t: [0, 1.0, 0.4], fov: 32, dx: -2.1 },
  { f: 900, a: 215, r: 14.4, h: 10.8, t: [0, 0.6, 0.3], fov: 32 },
  { f: 1040, a: 250, r: 15.0, h: 11.2, t: [0, 0.8, 0.2], fov: 32 },
  { f: 1260, a: 285, r: 18.6, h: 12.6, t: [0, 0.6, 0.2], fov: 32 },
  { f: 1480, a: 318, r: 19.4, h: 13.4, t: [0, 0.6, 0.2], fov: 32 },
  { f: 1640, a: 330, r: 20.5, h: 16.0, t: [0, 3.4, 0], fov: 32 },
], 1640);

// portrait: higher, more top-down so the whole country fits the narrow frame; gentler arcs
const CAM_TALL: Key[] = orbit([
  { f: 0, a: -20, r: 13.6, h: 20.5, t: [0, 0, -1.3], fov: 50 },
  { f: 150, a: 0, r: 12.8, h: 19.8, t: [0.1, 0, -1.3], fov: 50 },
  { f: 420, a: 60, r: 12.6, h: 19.4, t: [0, 0.2, -1.3], fov: 50 },
  { f: 500, a: 85, r: 16.4, h: 23.0, t: [0, 1.2, -1.5], fov: 50 },
  { f: 630, a: 120, r: 16.0, h: 22.6, t: [0, 1.1, -1.5], fov: 50 },
  { f: 690, a: 150, r: 13.9, h: 21.0, t: [0, 0.6, -1.3], fov: 50 },
  { f: 850, a: 180, r: 13.7, h: 20.8, t: [0, 0.6, -1.3], fov: 50 },
  { f: 900, a: 200, r: 13.3, h: 20.0, t: [0, 0.4, -1.3], fov: 50 },
  { f: 1040, a: 235, r: 13.9, h: 20.6, t: [0, 0.6, -1.3], fov: 50 },
  { f: 1260, a: 270, r: 15.0, h: 22.0, t: [0, 0.6, -1.0], fov: 50 },
  { f: 1480, a: 310, r: 15.6, h: 22.6, t: [0, 0.6, -1.0], fov: 50 },
  { f: 1640, a: 340, r: 19.0, h: 25.0, t: [0, 3.4, 0], fov: 50 },
], 1640);

const clampX = (x: number, w: number, W: number) => Math.max(24, Math.min(W - w - 24, x));

const CameraRig: React.FC = () => {
  const frame = useCurrentFrame();
  const keys = useCameraKeys();
  const { camera, size } = useThree();
  applyCamera(camera as THREE.PerspectiveCamera, cameraAt(frame, keys), size.width / size.height);
  return null;
};

/** the country as a dark glass slab with a bright rim */
const SaudiMap: React.FC<{ appear: number; edge: string; accent: string; gold: number }> = ({ appear, edge, accent, gold }) => {
  const { geom, rim } = useMemo(() => {
    const shape = new THREE.Shape(SAUDI_OUTLINE.map(([lon, lat]) => new THREE.Vector2((lon - LON0) * K, (lat - LAT0) * K)));
    const g = new THREE.ExtrudeGeometry(shape, { depth: MAP_H, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 2 });
    const r = new THREE.BufferGeometry().setFromPoints(SAUDI_OUTLINE.map(([lon, lat]) => new THREE.Vector3((lon - LON0) * K, MAP_H + 0.045, (LAT0 - lat) * K)));
    return { geom: g, rim: r };
  }, []);
  const rimColor = new THREE.Color(edge).lerp(new THREE.Color(accent), gold);
  return (
    <group>
      <mesh geometry={geom} rotation-x={-Math.PI / 2} position={[0, 0, 0]}>
        <meshPhysicalMaterial color="#1a202b" metalness={0.3} roughness={0.78} clearcoat={0.15} clearcoatRoughness={0.6} envMapIntensity={0.12} specularIntensity={0.25} transparent={appear < 1} opacity={appear} />
      </mesh>
      {/* @ts-expect-error three line element (not svg) */}
      <line geometry={rim}>
        <lineBasicMaterial color={rimColor} transparent opacity={0.9 * appear} toneMapped={false} />
      </line>
      {/* @ts-expect-error three line element (not svg) */}
      <line geometry={rim} position={[0, -MAP_H - 0.04, 0]}>
        <lineBasicMaterial color={accent} transparent opacity={0.25 * appear} toneMapped={false} />
      </line>
    </group>
  );
};

const Ring: React.FC<{ p: V3; t: number; color: string; size: number }> = ({ p, t, color, size }) => {
  if (t <= 0 || t >= 1) return null;
  const s = 0.15 + t * size;
  return (
    <mesh position={[p[0], p[1] + 0.02, p[2]]} rotation-x={-Math.PI / 2} scale={[s, s, s]}>
      <ringGeometry args={[0.86, 1, 48]} />
      <meshBasicMaterial color={color} transparent opacity={(1 - t) * 0.9} toneMapped={false} depthWrite={false} side={THREE.DoubleSide} />
    </mesh>
  );
};

const World: React.FC<{ config: FilmConfig }> = ({ config }) => {
  const frame = useCurrentFrame();
  const T = useTiming() as NT;
  const c = config.brand.colors;
  const look = useMemo(() => lookFor(false, c.background), [c.background]);
  const dim = 1 - 0.7 * prog(frame, T.endStart, T.endStart + 34);
  const mapIn = prog(frame, 0, 40, easeOut);
  const ly = layerY(frame);
  const layerOn = prog(frame, T.layerForm, T.layerForm + 30, easeOut) * (1 - prog(frame, T.eventsOut - 10, T.eventsOut + 24));
  // after capture, each event beam runs from its spot up to the TAWSAM sky
  const beams = useMemo(() => EVENTS.map((e) => new THREE.CatmullRomCurve3([new THREE.Vector3(e.p[0], e.p[1] + 0.05, e.p[2]), new THREE.Vector3(e.p[0] * 0.85, (e.p[1] + LAYER_Y + LAYER_LIFT) / 2, e.p[2] * 0.85), new THREE.Vector3(e.p[0] * 0.6, LAYER_Y + LAYER_LIFT - 0.1, e.p[2] * 0.6)])), []);
  const offerT = (i: number) => {
    const d = Math.hypot(CITY_POS[i][0] - RIYADH[0], CITY_POS[i][2] - RIYADH[2]);
    return prog(frame, T.offerIn + d * 7, T.offerIn + d * 7 + 26);
  };
  const flash = Math.max(0, 1 - Math.abs(frame - T.layerImpact) / 14) ** 2 * 0.7;
  const goldMap = prog(frame, T.offerIn, T.offerIn + 90);
  return (
    <LookContext.Provider value={look}>
      <CameraRig />
      <Stage background={c.background} primary={c.primary} raw={c.raw} insight={c.insight} dim={dim} light={false} coreLight={false} />
      <mesh rotation-x={-Math.PI / 2} position={[0, -0.6, 0]}>
        <planeGeometry args={[90, 90]} />
        <MeshReflectorMaterial resolution={512} mirror={0.6} blur={[400, 120]} mixBlur={1} mixStrength={2.4} depthScale={0.6} minDepthThreshold={0.4} maxDepthThreshold={1.2} color="#06070a" metalness={0.5} roughness={0.9} />
      </mesh>
      <SaudiMap appear={mapIn} edge={c.primary} accent={c.insight} gold={goldMap} />

      {/* branches: gold lights; the 9 am counter-offer rolls out from Riyadh as a wave */}
      {CITY_POS.map((p, i) => {
        const on = prog(frame, 20 + i * 2, 44 + i * 2, easeOut);
        const sleepy = 0.55 + 0.45 * (1 - prog(frame, 120, 200)); // stores close for the night
        const wake = offerT(i);
        const k = on * Math.max(sleepy, wake) * dim;
        return (
          <group key={i}>
            <mesh position={[p[0], p[1] + 0.06, p[2]]}>
              <sphereGeometry args={[0.075, 16, 16]} />
              <meshBasicMaterial color={c.insight} transparent opacity={k} toneMapped={false} />
            </mesh>
            <Glow position={[p[0], p[1] + 0.1, p[2]]} color={c.insight} size={0.7 + wake * 1.2} opacity={0.35 * k} depthTest={false} />
            <Ring p={p} t={prog(frame, T.offerIn + Math.hypot(p[0] - RIYADH[0], p[2] - RIYADH[2]) * 7, T.offerIn + Math.hypot(p[0] - RIYADH[0], p[2] - RIYADH[2]) * 7 + 40)} color={c.insight} size={1.3} />
          </group>
        );
      })}

      {/* the web node */}
      {(() => {
        const a = prog(frame, 296, 320, easeOut) * (1 - prog(frame, T.eventsOut, T.eventsOut + 20));
        return a > 0 ? (
          <group position={ONLINE}>
            <mesh>
              <icosahedronGeometry args={[0.28, 1]} />
              <meshBasicMaterial color={c.raw} wireframe transparent opacity={0.7 * a} toneMapped={false} />
            </mesh>
            <Glow color={RED} size={1.4} opacity={0.25 * a} />
          </group>
        ) : null;
      })()}

      {/* competitor moves: red pulses + a short red pillar while unseen */}
      {EVENTS.map((e, i) => {
        const caught = T.layerImpact + 6 + i * 7;
        const live = prog(frame, e.at, e.at + 10) * (1 - prog(frame, T.eventsOut, T.eventsOut + 20));
        const isRed = frame < caught;
        const col = isRed ? RED : c.insight;
        const t1 = ((frame - e.at) % 40) / 40;
        return (
          <group key={i}>
            {e.p !== ONLINE && live > 0 && <Ring p={e.p} t={frame >= e.at ? t1 : 0} color={col} size={1.6} />}
            {e.p !== ONLINE && live > 0 && <Glow position={[e.p[0], e.p[1] + 0.2, e.p[2]]} color={col} size={1.6} opacity={0.45 * live} depthTest={false} />}
            <LightPath curve={beams[i]} color={c.insight} progress={prog(frame, caught - 14, caught + 10)} opacity={0.8 * live * dim} />
          </group>
        );
      })}
      <ParticleFlow curves={beams} perCurve={10} frame={frame} start={T.layerImpact} end={T.eventsOut} travel={26} color={c.insight} size={0.16} intensity={dim} seed={30} />

      {/* TAWSAM descends as a glass sky over the whole country */}
      {layerOn > 0 && (
        <group position={[0, ly - LAYER_Y, 0]} scale={LAYER_SCALE}>
          <Layer form={layerOn} edge={prog(frame, T.layerForm + 6, T.layerForm + 36)} grid={prog(frame, T.layerImpact, T.layerImpact + 24)} scan={prog(frame, T.scan, T.scan + 40)} flash={flash} primary={c.primary} insight={c.insight} />
        </group>
      )}
    </LookContext.Provider>
  );
};
const CITY_POS: V3[] = CITIES.map((ct) => geo(ct.lat, ct.lon));

// ── overlays ───────────────────────────────────────────────────────────────────────────────────────────────
const Clock: React.FC<{ config: FilmConfig }> = ({ config }) => {
  const frame = useCurrentFrame();
  const T = useTiming() as NT;
  const { width, height } = useVideoConfig();
  const portrait = height > width;
  const c = config.brand.colors;
  // the phone carries the time during its beat
  const a = prog(frame, 10, 30) * (1 - prog(frame, T.dataIn - 10, T.dataIn + 6)) * (portrait ? 1 : 1 - prog(frame, T.phoneIn - 6, T.phoneIn + 8) * (1 - prog(frame, T.phoneOut - 4, T.phoneOut + 10)));
  const { txt, ampm, night } = clockAt(frame);
  const jump = Math.max(0, 1 - Math.abs(frame - T.offerIn) / 10);
  return (
    <div style={{ position: "absolute", left: 0, right: portrait ? 0 : "auto", width: portrait ? "auto" : 520, top: portrait ? 44 : 70, paddingLeft: portrait ? 0 : 96, textAlign: portrait ? "center" : "right", opacity: a, direction: "rtl", color: c.text }}>
      <div style={{ fontFamily: mono, fontSize: portrait ? 18 : 15, letterSpacing: 3, opacity: 0.6 }}>{night ? "LIVE · NIGHT" : "LIVE · MORNING"}</div>
      <div style={{ display: "flex", justifyContent: portrait ? "center" : "flex-start", alignItems: "baseline", gap: 12, marginTop: 4, transform: `scale(${1 + jump * 0.08})`, transformOrigin: "100% 50%" }}>
        <span style={{ fontFamily: text, fontSize: portrait ? 76 : 64, fontWeight: 500, color: night ? c.text : c.insight, fontVariantNumeric: "tabular-nums" }}>{txt}</span>
        <span style={{ fontFamily: arabic, fontSize: portrait ? 34 : 28, opacity: 0.8 }}>{ampm}</span>
      </div>
      <div style={{ display: portrait ? "none" : "block", fontFamily: text, fontSize: 17, opacity: 0.55, marginTop: 2 }}>
        <span style={{ color: c.insight }}>●</span> فروع السيف غاليري · مواقع توضيحية
      </div>
    </div>
  );
};

const EventTags: React.FC<{ config: FilmConfig }> = ({ config }) => {
  const frame = useCurrentFrame();
  const T = useTiming() as NT;
  const keys = useCameraKeys();
  const { width, height } = useVideoConfig();
  const portrait = height > width;
  const c = config.brand.colors;
  // the two web events stack above the web node
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {EVENTS.map((e, i) => {
        const a = prog(frame, e.at + 4, e.at + 18, easeOut) * (1 - prog(frame, T.eventsOut - 14, T.eventsOut));
        if (a <= 0) return null;
        const caught = prog(frame, T.layerImpact + 6 + i * 7, T.layerImpact + 14 + i * 7);
        const web = e.p === ONLINE;
        const stackUp = web ? (i === 3 ? 1 : 0) : 0;
        const pr = project([e.p[0], e.p[1] + (web ? 0.35 : 0.5), e.p[2]], frame, width, height, keys);
        const col = caught > 0.5 ? c.insight : RED;
        const W = portrait ? 400 : 350;
        return (
          <div key={i} style={{ position: "absolute", left: clampX(pr.x - W / 2 + (portrait ? e.dxP ?? (e.dx ?? 0) * 0.6 : e.dx ?? 0), W + (portrait ? 36 : 32), width), top: Math.max((portrait ? 250 : web ? 40 : 150) + (web ? (portrait ? 140 : 118) : 0), pr.y - (portrait ? 150 : 128)) - stackUp * (portrait ? 140 : 118), width: W, opacity: a, transform: `translateY(${(1 - a) * 10}px)`, direction: "rtl", background: "rgba(10,12,16,0.86)", borderTop: `3px solid ${col}`, padding: portrait ? "12px 18px" : "10px 16px", boxShadow: "0 10px 30px rgba(0,0,0,0.5)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontFamily: text, fontSize: portrait ? 19 : 16, opacity: 0.85, color: col }}>
              <span>{e.where}</span>
              <span style={{ fontVariantNumeric: "tabular-nums" }}>{e.clock}</span>
            </div>
            <div style={{ fontFamily: text, fontSize: portrait ? 25 : 21, fontWeight: 600, color: c.text, marginTop: 3 }}>{e.text}</div>
            <div style={{ fontFamily: text, fontSize: portrait ? 18 : 15, color: c.text, opacity: 0.65, marginTop: 2 }}>{caught > 0.5 ? "✓ رصده توسام" : e.sub}</div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

/** 6:00 am: the alerts and the ready recommendations, on the manager's phone */
const Phone: React.FC<{ config: FilmConfig }> = ({ config }) => {
  const frame = useCurrentFrame();
  const T = useTiming() as NT;
  const { width, height } = useVideoConfig();
  const portrait = height > width;
  const c = config.brand.colors;
  const a = prog(frame, T.phoneIn, T.phoneIn + 22, easeOut) * (1 - prog(frame, T.phoneOut - 12, T.phoneOut + 4));
  if (a <= 0) return null;
  const items = [
    { alert: "إكسترا أرخص منك بـ ٩٠ ر.س", act: "راجع سعر الثلاجة اليوم" },
    { alert: "السبيعي أرخص منك بـ ٣٢٩ ر.س", act: "عرض مضاد: توصيل وتركيب مجاني" },
    { alert: "أمازون: قلاية فيليبس بـ ٦٤٠ بدل ١٬١٩٩", act: "جهّز عرض القلايات قبل الويكند" },
  ];
  const ok = prog(frame, T.approve, T.approve + 10, easeOut);
  const tap = prog(frame, T.approve - 8, T.approve + 14);
  const PW = portrait ? 560 : 470, PH = portrait ? 1000 : 860;
  return (
    <div style={{ position: "absolute", left: portrait ? (width - PW) / 2 : 170, top: portrait ? 560 : (height - PH) / 2 + 30, width: PW, height: PH, opacity: a, transform: `translateY(${(1 - a) * 40}px) scale(${0.96 + 0.04 * a})`, borderRadius: 54, background: "linear-gradient(160deg,#1a1d24,#0b0d11)", border: "2px solid rgba(255,255,255,0.18)", boxShadow: `0 30px 80px rgba(0,0,0,0.7), 0 0 60px ${c.insight}22`, padding: 22, boxSizing: "border-box", direction: "rtl" }}>
      <div style={{ height: "100%", borderRadius: 38, background: "linear-gradient(180deg,#121722 0%,#0c0f15 100%)", overflow: "hidden", position: "relative", padding: "26px 26px", boxSizing: "border-box", color: c.text }}>
        <div style={{ display: "flex", justifyContent: "space-between", fontFamily: text, fontSize: 20, opacity: 0.7 }}>
          <span style={{ fontVariantNumeric: "tabular-nums" }}>٦:٠٠</span>
          <span>مدير المتجر · السيف غاليري</span>
        </div>
        <div style={{ marginTop: 26, display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ width: 44, height: 44, borderRadius: 12, background: c.insight, color: "#0B0C0F", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: arabic, fontWeight: 700, fontSize: 24 }}>ت</div>
          <div>
            <div style={{ fontFamily: arabic, fontSize: 26, fontWeight: 600 }}>توسام</div>
            <div style={{ fontFamily: text, fontSize: 18, opacity: 0.65 }}>أسعار حقيقية · قبل افتتاح الفروع</div>
          </div>
        </div>
        <div style={{ fontFamily: text, fontSize: 30, fontWeight: 600, marginTop: 22 }}>٣ تنبيهات… والتوصيات جاهزة</div>
        {items.map((it, i) => {
          const s = T.phoneIn + 26 + i * 22;
          const ia = prog(frame, s, s + 14, easeOut);
          return (
            <div key={i} style={{ marginTop: 16, padding: "14px 16px", borderRadius: 16, background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)", opacity: ia, transform: `translateX(${(1 - ia) * -24}px)` }}>
              <div style={{ fontFamily: text, fontSize: 18, color: RED, opacity: 0.95 }}>⚠ {it.alert}</div>
              <div style={{ fontFamily: text, fontSize: 22, fontWeight: 600, marginTop: 4, display: "flex", gap: 8, alignItems: "center" }}>
                <span style={{ color: c.insight }}>↳</span>
                {it.act}
              </div>
            </div>
          );
        })}
        <div style={{ position: "absolute", left: 26, right: 26, bottom: 30, height: 70, borderRadius: 18, background: ok > 0.5 ? "rgba(226,162,29,0.18)" : c.insight, border: `2px solid ${c.insight}`, color: ok > 0.5 ? c.insight : "#0B0C0F", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: text, fontSize: 26, fontWeight: 700, opacity: prog(frame, T.phoneIn + 96, T.phoneIn + 110), transform: `scale(${1 - 0.04 * Math.sin(Math.PI * tap)})` }}>
          {ok > 0.5 ? "✓ اعتُمدت · تبدأ ٩:٠٠ ص" : "اعتمد التوصيات"}
        </div>
        <div style={{ position: "absolute", left: "50%", bottom: 50, width: 70, height: 70, marginLeft: -35, borderRadius: 35, background: "rgba(255,255,255,0.35)", opacity: tap > 0 && tap < 1 ? (1 - tap) * 0.8 : 0, transform: `scale(${0.4 + tap * 1.4})` }} />
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 8, textAlign: "center", fontFamily: text, fontSize: 15, opacity: 0.45 }}>التنبيهات حقيقية · التوصيات مقترحة</div>
      </div>
    </div>
  );
};

/** 9:00 am: the counter-offer goes live everywhere */
const OfferTag: React.FC<{ config: FilmConfig }> = ({ config }) => {
  const frame = useCurrentFrame();
  const T = useTiming() as NT;
  const keys = useCameraKeys();
  const { width, height } = useVideoConfig();
  const portrait = height > width;
  const c = config.brand.colors;
  const a = prog(frame, T.offerIn + 10, T.offerIn + 28, easeOut) * (1 - prog(frame, T.offerOut - 12, T.offerOut + 4));
  if (a <= 0) return null;
  const pr = project([RIYADH[0], RIYADH[1] + 0.5, RIYADH[2]], frame, width, height, keys);
  const W = portrait ? 520 : 440;
  return (
    <div style={{ position: "absolute", left: clampX(pr.x - W / 2, W + (portrait ? 40 : 36), width), top: pr.y - (portrait ? 190 : 160), width: W, opacity: a, direction: "rtl", background: "rgba(10,12,16,0.88)", borderTop: `3px solid ${c.insight}`, padding: portrait ? "14px 20px" : "12px 18px", boxShadow: `0 10px 40px rgba(0,0,0,0.5), 0 0 40px ${c.insight}22` }}>
      <div style={{ fontFamily: text, fontSize: portrait ? 20 : 17, color: c.insight }}>٩:٠٠ ص · التوصية بعد الاعتماد</div>
      <div style={{ fontFamily: text, fontSize: portrait ? 30 : 26, fontWeight: 700, color: c.text, marginTop: 2 }}>عرض الثلاجات: توصيل وتركيب مجاني</div>
      <div style={{ fontFamily: text, fontSize: portrait ? 20 : 17, color: c.text, opacity: 0.7, marginTop: 2 }}>الفروع · الموقع · التطبيق — قبل عرض المنافس</div>
    </div>
  );
};

/** night → dawn: a warm horizon glow from 5 am */
const Dawn: React.FC = () => {
  const frame = useCurrentFrame();
  const T = useTiming() as NT;
  const a = prog(frame, 560, 700) * (1 - prog(frame, T.endStart, T.endStart + 40));
  const day = prog(frame, T.offerIn - 10, T.offerIn + 40);
  return <AbsoluteFill style={{ pointerEvents: "none", background: `radial-gradient(ellipse 90% 45% at 50% 0%, rgba(226,162,29,${0.1 * a + 0.06 * day}) 0%, transparent 70%)`, mixBlendMode: "screen" }} />;
};

// ── real market data, Saudi Arabia ─────────────────────────────────────────────────────────────────────────
// brand searches / month: Google Ads via DataForSEO (Dec 2026). Prices: Google Shopping KSA via DataForSEO,
// 19 Dec 2026 06:31 KSA, exact model codes only. See docs/alsaif-market-data-2026-12.md + alsaif-price-radar-2026-12-19.md
const RIVALS = [
  { n: "إكسترا", search: 1000000 },
  { n: "السيف غاليري", search: 550000, me: true },
  { n: "ساكو", search: 450000 },
  { n: "المنيع", search: 450000 },
];
const PRICES = [
  { item: "ثلاجة سامسونج ١٣٫٧ قدم", model: "RT38CG6420S9", rival: "إكسترا", theirs: 2509, mine: 2599 },
  { item: "ثلاجة سامسونج ٥٨٥ لتر", model: "RT58K7050SL", rival: "السبيعي", theirs: 3570, mine: 3899 },
];
const PRODUCTS: [string, number][] = [["ثلاجة", 33100], ["مكنسة كهربائية", 33100], ["قلاية هوائية", 27100], ["مكيف", 22200], ["خلاط", 22200], ["فرن كهربائي", 22200]];
const PRODUCT_SUM = PRODUCTS.reduce((t, p) => t + p[1], 0);
const fmt = (v: number) => new Intl.NumberFormat("ar-SA").format(Math.round(v));
const RED_SOFT = "#FF7A6B";

const DataScene: React.FC<{ config: FilmConfig }> = ({ config }) => {
  const frame = useCurrentFrame();
  const T = useTiming() as NT;
  const { width, height } = useVideoConfig();
  const portrait = height > width;
  const c = config.brand.colors;
  const vis = prog(frame, T.dataIn, T.dataIn + 20, easeOut) * (1 - prog(frame, T.dataOut - 16, T.dataOut));
  if (vis <= 0) return null;
  const W = portrait ? 940 : 1060;
  const ROW = portrait ? 120 : 96;
  const fs = portrait ? 1.18 : 1;
  const barsOut = prog(frame, T.dataMorph - 14, T.dataMorph + 4);
  const price = prog(frame, T.dataMorph, T.dataMorph + 16, easeOut) * (1 - prog(frame, T.dataProducts - 14, T.dataProducts + 2));
  const products = prog(frame, T.dataProducts, T.dataProducts + 12) * (1 - prog(frame, T.dataPunch + 50, T.dataOut));
  const punch = prog(frame, T.dataPunch, T.dataPunch + 22, easeOut);
  const nameW = portrait ? 280 : 250;
  const barMax = W - nameW - (portrait ? 230 : 210);
  const cardW = portrait ? W : (W - 28) / 2;
  return (
    <AbsoluteFill style={{ pointerEvents: "none", opacity: vis }}>
      <AbsoluteFill style={{ background: `radial-gradient(ellipse 70% 60% at 50% 55%, rgba(6,8,12,0.82) 0%, rgba(6,8,12,0.55) 60%, rgba(6,8,12,0.2) 100%)` }} />
      <div style={{ position: "absolute", left: (width - W) / 2, top: portrait ? 470 : 250, width: W, direction: "rtl", color: c.text }}>
        {/* 1 · brand searches per month (real) */}
        <div style={{ opacity: 1 - barsOut, transform: `translateY(${-barsOut * 30}px)` }}>
          <div style={{ fontFamily: text, fontSize: 26 * fs, opacity: 0.8, marginBottom: 22 }}>كم مرة ينبحث عن اسم كل متجر… بالشهر</div>
          <div style={{ position: "relative", height: ROW * 4 }}>
            {RIVALS.map((r, i) => {
              const grow = prog(frame, T.dataIn + 14 + i * 8, T.dataIn + 54 + i * 8, easeOut);
              const v = r.search * grow;
              const col = r.me ? c.insight : "rgba(255,255,255,0.28)";
              return (
                <div key={i} style={{ position: "absolute", top: i * ROW, right: 0, left: 0, height: ROW - 22, display: "flex", alignItems: "center", gap: 18 }}>
                  <div style={{ width: nameW, display: "flex", alignItems: "center", gap: 12 }}>
                    {r.me && config.client ? <Img src={staticFile(config.client.logo)} style={{ width: 44 * fs, height: 44 * fs, borderRadius: 10 }} /> : null}
                    <span style={{ fontFamily: text, fontSize: 30 * fs, fontWeight: r.me ? 700 : 500, opacity: r.me ? 1 : 0.8 }}>{r.n}</span>
                  </div>
                  <div style={{ width: (barMax * v) / 1000000, height: r.me ? 30 : 22, background: r.me ? `linear-gradient(270deg, ${col}, ${col}aa)` : col, borderRadius: 4, boxShadow: r.me ? `0 0 30px ${col}66` : "none" }} />
                  <span style={{ fontFamily: text, fontSize: 30 * fs, fontWeight: 600, fontVariantNumeric: "tabular-nums", color: r.me ? col : c.text }}>{fmt(v)}</span>
                </div>
              );
            })}
          </div>
          <div style={{ height: 60 * fs, marginTop: 8, fontFamily: text, fontSize: 30 * fs, fontWeight: 700, color: c.insight, opacity: prog(frame, T.dataIn + 70, T.dataIn + 90) }}>اسمك ثاني أكثر اسم ينبحث بين الأربعة.</div>
        </div>
        {/* 2 · same model, same day: exact prices (real) */}
        <div style={{ position: "absolute", top: 0, right: 0, left: 0, opacity: price }}>
          <div style={{ fontFamily: text, fontSize: 26 * fs, opacity: 0.8, marginBottom: 22 }}>نفس الموديل… نفس اليوم · Google Shopping</div>
          <div style={{ display: "flex", flexDirection: portrait ? "column" : "row", gap: 28 }}>
            {PRICES.map((p, i) => {
              const k = prog(frame, T.dataMorph + 8 + i * 14, T.dataMorph + 44 + i * 14, easeOut);
              const gap = prog(frame, T.dataMorph + 46 + i * 14, T.dataMorph + 60 + i * 14, easeOut);
              const max = p.mine;
              const bar = (label: string, v: number, me: boolean) => (
                <div style={{ display: "flex", alignItems: "center", gap: 14, marginTop: 14 }}>
                  <span style={{ width: 150 * fs, fontFamily: text, fontSize: 24 * fs, fontWeight: me ? 700 : 500, opacity: me ? 1 : 0.8 }}>{label}</span>
                  <div style={{ flex: 1, height: me ? 26 : 20, position: "relative" }}>
                    <div style={{ position: "absolute", right: 0, top: 0, bottom: 0, width: `${(v / max) * 100 * k}%`, background: me ? RED_SOFT : "rgba(255,255,255,0.35)", borderRadius: 4, boxShadow: me ? `0 0 24px ${RED_SOFT}55` : "none" }} />
                  </div>
                  <span style={{ width: 120 * fs, fontFamily: text, fontSize: 30 * fs, fontWeight: 700, fontVariantNumeric: "tabular-nums", color: me ? RED_SOFT : c.text }}>{fmt(v * k)}</span>
                </div>
              );
              return (
                <div key={i} style={{ width: cardW, boxSizing: "border-box", padding: portrait ? "24px 26px" : "20px 24px", background: "rgba(255,255,255,0.05)", border: `1px solid ${RED_SOFT}${gap > 0.5 ? "66" : "22"}`, borderRadius: 16, opacity: prog(frame, T.dataMorph + 4 + i * 14, T.dataMorph + 18 + i * 14), transform: `translateY(${(1 - k) * 20}px)` }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                    <span style={{ fontFamily: text, fontSize: 26 * fs, fontWeight: 700 }}>{p.item}</span>
                    <span style={{ fontFamily: mono, fontSize: 17 * fs, opacity: 0.6, direction: "ltr" }}>{p.model}</span>
                  </div>
                  {bar(p.rival, p.theirs, false)}
                  {bar("السيف غاليري", p.mine, true)}
                  <div style={{ marginTop: 16, fontFamily: text, fontSize: 30 * fs, fontWeight: 800, color: RED_SOFT, opacity: gap, transform: `scale(${0.9 + 0.1 * gap})`, transformOrigin: "100% 50%" }}>
                    أغلى بـ {fmt((p.mine - p.theirs) * gap)} ر.س
                  </div>
                </div>
              );
            })}
          </div>
          <div style={{ marginTop: 22, fontFamily: text, fontSize: 30 * fs, fontWeight: 700, color: c.insight, opacity: prog(frame, T.dataMorph + 74, T.dataMorph + 90) }}>
            العميل يشوف الفرق قبلك… توسام يخلّيك تشوفه أول.
          </div>
        </div>
        {/* 3 · demand: monthly searches on 6 products (real) */}
        <div style={{ position: "absolute", top: 0, right: 0, left: 0, opacity: products }}>
          <div style={{ fontFamily: text, fontSize: 26 * fs, opacity: 0.8, marginBottom: 22 }}>بحث شهري على منتجاتك… في السعودية</div>
          <div style={{ display: "grid", gridTemplateColumns: portrait ? "1fr 1fr" : "1fr 1fr 1fr", gap: 16 }}>
            {PRODUCTS.map(([n, v], i) => {
              const k = prog(frame, T.dataProducts + 6 + i * 9, T.dataProducts + 30 + i * 9, easeOut);
              return (
                <div key={i} style={{ padding: portrait ? "22px 24px" : "18px 22px", background: "rgba(255,255,255,0.05)", border: `1px solid ${c.insight}${k > 0.9 ? "55" : "22"}`, borderRadius: 14, opacity: k, transform: `translateY(${(1 - k) * 24}px) scale(${0.94 + 0.06 * k})` }}>
                  <div style={{ fontFamily: text, fontSize: 24 * fs, opacity: 0.75 }}>{n}</div>
                  <div style={{ fontFamily: text, fontSize: 44 * fs, fontWeight: 700, color: c.insight, fontVariantNumeric: "tabular-nums", marginTop: 4 }}>{fmt(v * k)}</div>
                </div>
              );
            })}
          </div>
          <div style={{ marginTop: 26, display: "flex", alignItems: "baseline", gap: 16, opacity: prog(frame, T.dataProducts + 66, T.dataProducts + 80) }}>
            <span style={{ fontFamily: text, fontSize: 60 * fs, fontWeight: 800, color: c.text, fontVariantNumeric: "tabular-nums" }}>{fmt(PRODUCT_SUM * prog(frame, T.dataProducts + 66, T.dataProducts + 104, easeOut))}</span>
            <span style={{ fontFamily: text, fontSize: 28 * fs, opacity: 0.8 }}>بحث كل شهر على ٦ منتجات بس</span>
          </div>
          <div style={{ marginTop: 18, fontFamily: text, fontSize: 40 * fs, fontWeight: 700, color: c.insight, opacity: punch, transform: `translateY(${(1 - punch) * 14}px)`, filter: `blur(${(1 - punch) * 6}px)` }}>
            توسام يخلّيهم يلقونك أنت… قبل غيرك.
          </div>
        </div>
      </div>
      <div style={{ position: "absolute", left: 60, right: 60, bottom: portrait ? 70 : 40, textAlign: "center", direction: "rtl", fontFamily: text, fontSize: portrait ? 21 : 17, lineHeight: 1.5, color: c.text, opacity: 0.62 }}>
        بيانات حقيقية · حجم البحث: Google Ads · الأسعار: Google Shopping ١٩ ديسمبر ٢٠٢٦ ٦:٣١ ص · السعودية · عبر DataForSEO
      </div>
    </AbsoluteFill>
  );
};

/** the concept note stays for the illustrative parts and steps aside while real data is on screen */
const ConceptNoteOutsideData: React.FC<{ config: FilmConfig }> = ({ config }) => {
  const frame = useCurrentFrame();
  const T = useTiming() as NT;
  const o = 1 - prog(frame, T.dataIn - 10, T.dataIn + 6) * (1 - prog(frame, T.dataOut - 6, T.dataOut + 10));
  const { width, height } = useVideoConfig();
  const portrait = height > width;
  const a = o * prog(frame, 20, 50) * 0.7;
  return (
    <div style={{ position: "absolute", left: 60, right: 60, bottom: portrait ? 70 : 40, textAlign: "center", direction: "rtl", lineHeight: 1.5, fontFamily: text, fontSize: portrait ? 21 : 18, color: config.brand.colors.text, opacity: a }}>
      الأسعار حقيقية · Google Shopping السعودية · ١٩ ديسمبر ٢٠٢٦ — توقيت الليلة والتوصيات تمثيل توضيحي
    </div>
  );
};

const story: Story = {
  chapters: [
    { num: "01", kickerAr: "السيف غاليري · ليلة عادية", titleAr: "الساعة ١١ بالليل… فروعك سكّرت.", bodyAr: "", from: 30, to: 140 },
    { num: "02", kickerAr: "وأنت نايم", titleAr: "السوق ما نام.", bodyAr: "", from: 148, to: 432 },
    { num: "03", kickerAr: "توسام", titleAr: "توسام صاحي… ولقط كل حركة.", bodyAr: "", from: 442, to: 640 },
    { num: "04", kickerAr: "٦:٠٠ الصبح", titleAr: "قبل ما تفتح… القرار جاهز.", bodyAr: "", from: 652, to: 862 },
    { num: "05", kickerAr: "٩:٠٠ الصبح", titleAr: "وأنت تفتح… عرضك سابقهم.", bodyAr: "", from: 876, to: 1040 },
    { num: "06", kickerAr: "أرقام حقيقية · السوق السعودي", titleAr: "نفس منتجك… أرخص عندهم.", bodyAr: "", from: 1052, to: 1476 },
  ],
  events: [],
  clusters: [],
  pattern: { from: 0, to: 0, textAr: "" },
  kindLabelAr: {} as Story["kindLabelAr"],
};

const cues: Cue[] = [
  ...EVENTS.flatMap((e) => [
    { at: e.at, file: "tick", volume: 0.32, frames: 15 },
    { at: e.at + 2, file: "scan", volume: 0.1, frames: 33 },
  ]),
  ...EVENTS.map((_, i) => ({ at: N.layerImpact + 6 + i * 7, file: `chime${(i % 6) + 1}`, volume: 0.14, frames: 66 })),
  { at: N.phoneIn, file: "chime3", volume: 0.18, frames: 66 },
  ...[0, 1, 2].map((i) => ({ at: N.phoneIn + 26 + i * 22, file: "tick", volume: 0.24, frames: 15 })),
  { at: N.approve, file: "tick", volume: 0.34, frames: 15 },
  { at: N.offerIn - 30, file: "swell", volume: 0.26, frames: 30 },
  { at: N.offerIn, file: "impact", volume: 0.4, frames: 90 },
  { at: N.offerIn + 10, file: "data", volume: 0.1, frames: 120 },
  { at: N.dataIn, file: "swell", volume: 0.2, frames: 30 },
  ...RIVALS.map((_, i) => ({ at: N.dataIn + 14 + i * 8, file: "tick", volume: 0.26, frames: 15 })),
  { at: N.dataIn + 22, file: "data", volume: 0.12, frames: 160 },
  { at: N.dataIn + 70, file: "chime2", volume: 0.18, frames: 66 },
  { at: N.dataMorph, file: "scan", volume: 0.2, frames: 33 },
  { at: N.dataMorph + 44, file: "chime5", volume: 0.16, frames: 66 },
  ...PRODUCTS.map((_, i) => ({ at: N.dataProducts + 6 + i * 9, file: "tick", volume: 0.22, frames: 15 })),
  { at: N.dataProducts + 66, file: "data", volume: 0.12, frames: 60 },
  { at: N.dataPunch - 24, file: "swell", volume: 0.24, frames: 30 },
  { at: N.dataPunch, file: "impact", volume: 0.34, frames: 90 },
];

export const NightMarketFilm: React.FC<FilmConfig> = (config) => {
  const { width, height } = useVideoConfig();
  const CAM = height > width ? CAM_TALL : CAM_WIDE;
  const c = config.brand.colors;
  return (
    <TimingContext.Provider value={N}>
      <CameraContext.Provider value={CAM}>
        <AbsoluteFill style={{ backgroundColor: c.background }}>
          <ThreeCanvas width={width} height={height} dpr={1} gl={{ antialias: true, powerPreference: "high-performance" }}>
            <TimingContext.Provider value={N}>
              <CameraContext.Provider value={CAM}>
                <World config={config} />
              </CameraContext.Provider>
            </TimingContext.Provider>
          </ThreeCanvas>
          <Dawn />
          <EventTags config={config} />
          <OfferTag config={config} />
          <Phone config={config} />
          <Clock config={config} />
          <ClientOpen config={config} />
          <DataScene config={config} />
          <Captions config={config} story={story} />
          <EndCard config={config} />
          <Finish light={false} background={c.background} />
          <ConceptNoteOutsideData config={config} />
          <Sound config={config} extra={cues} bed="bed-xl" />
        </AbsoluteFill>
      </CameraContext.Provider>
    </TimingContext.Provider>
  );
};
