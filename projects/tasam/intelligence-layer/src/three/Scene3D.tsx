import React, { useMemo } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { useCurrentFrame } from "remotion";
import { FilmConfig } from "../config";
import { useTiming } from "../timing";
import { applyCamera, cameraAt, useCameraKeys } from "../camera";
import { CORE_TOP, LAYER_SIZE, LAYER_Y, CARD_SIZE, cardPosition, sourcePosition } from "../layout";
import { prog, easeOut, clamp01 } from "../anim";
import { Stage } from "./Stage";
import { DataSourceNode } from "./DataSourceNode";
import { LightPath, ParticleFlow, makeArc } from "./Streams";
import { Core } from "./Core";
import { Layer } from "./Layer";
import { InsightCard } from "./InsightCard";
import { LookContext, lookFor } from "./look";

/** drives the R3F default camera from the shared deterministic path */
const CameraRig: React.FC = () => {
  const frame = useCurrentFrame();
  const camKeys = useCameraKeys();
  const { camera, size } = useThree();
  applyCamera(camera as THREE.PerspectiveCamera, cameraAt(frame, camKeys), size.width / size.height);
  return null;
};

export const Scene3D: React.FC<{ config: FilmConfig; renderExtras?: (dim: number) => React.ReactNode }> = ({ config, renderExtras }) => {
  const frame = useCurrentFrame();
  const T = useTiming();
  const camKeys = useCameraKeys();
  const c = config.brand.colors;
  const light = config.brand.theme === "light";
  const n = config.sources.length;
  const positions = useMemo(() => config.sources.map((_, i) => sourcePosition(i, n, T.narrow)), [config.sources, n, T.narrow]);
  const inbound = useMemo(() => positions.map((p) => makeArc(p, CORE_TOP, 1.6)), [positions]);
  // core → underside of the layer (vertical feed)
  const feed = useMemo(
    () =>
      [-0.5, -0.17, 0.17, 0.5].map(
        (x) => new THREE.CatmullRomCurve3([new THREE.Vector3(0, CORE_TOP[1], 0), new THREE.Vector3(x * 1.2, 1.4, x * 0.6), new THREE.Vector3(x * 2.6, LAYER_Y - LAYER_SIZE.h / 2, x * 1.1)]),
      ),
    [],
  );
  const nOut = config.outputs.length;
  const cardPos = useMemo(() => config.outputs.map((_, i) => cardPosition(i, nOut, T.cardsRtl, T.cardsStack)), [config.outputs, nOut, T.cardsRtl, T.cardsStack]);
  const outbound = useMemo(
    () =>
      cardPos.map(
        (p) =>
          new THREE.CatmullRomCurve3([
            new THREE.Vector3(p[0] * 0.35, LAYER_Y + LAYER_SIZE.h / 2, p[2] * 0.4),
            new THREE.Vector3(p[0] * 0.8, LAYER_Y + 0.7, p[2] * 0.7),
            new THREE.Vector3(p[0], p[1] - CARD_SIZE.h / 2 - 0.02, p[2]),
          ]),
      ),
    [cardPos],
  );

  const cam = cameraAt(frame, camKeys);
  const dim = 1 - (light ? 0.55 : 0.7) * prog(frame, T.endStart, T.endStart + 30);
  const cardsOut = 1 - prog(frame, T.endStart, T.endStart + 22);
  const coreAppear = prog(frame, 0, 40, easeOut);
  const charge = prog(frame, T.coreCharge, T.layerForm + 10);
  const rest = T.layerRest;
  const reImpact = rest ? rest[1] + 10 : -999;
  const coreFlash = Math.max(0, 1 - Math.abs(frame - T.layerImpact) / 10, 1 - Math.abs(frame - reImpact) / 10);
  // restK: 1 = layer present; folds to 0 during the rest window, then re-forms
  const restK = rest ? Math.min(1, 1 - prog(frame, rest[0], rest[0] + 22, easeOut) + prog(frame, rest[1], rest[1] + 26, easeOut)) : 1;

  const layerForm = prog(frame, T.layerForm, T.layerForm + 26, easeOut) * restK;
  const edge = prog(frame, T.layerForm + 4, T.layerForm + 34) * (rest && frame >= rest[1] ? prog(frame, rest[1] + 4, rest[1] + 34) : 1);
  const grid = prog(frame, T.layerImpact, T.layerImpact + 24) * (rest && frame >= rest[1] ? prog(frame, reImpact, reImpact + 24) : 1);
  const scan = prog(frame, T.scan, T.scan + 30);
  const flash = Math.max(0, 1 - Math.abs(frame - T.layerImpact) / 12, 1 - Math.abs(frame - reImpact) / 12) ** 2;

  const look = useMemo(() => lookFor(light, c.background), [light, c.background]);
  return (
    <LookContext.Provider value={look}>
      <CameraRig />
      <Stage background={c.background} primary={c.primary} raw={c.raw} insight={c.insight} dim={dim} light={light} />

      {config.sources.map((s, i) => {
        const a = T.sourcesIn + i * T.sourceStagger;
        const appear = prog(frame, a, a + 26, easeOut);
        // each source pulses as it emits (periodic, phase-shifted per source)
        const ph = (frame - T.flowStart + i * 9) / 34;
        const pulse = frame > T.flowStart && frame < T.flowEnd ? Math.max(0, 1 - (ph - Math.floor(ph)) * 4) * 0.6 : 0;
        return (
          <DataSourceNode key={s.id} position={positions[i]} shape={s.shape} color={c.raw} appear={appear} pulse={pulse * dim} frame={frame} seed={i * 1.3} />
        );
      })}

      {inbound.map((curve, i) => (
        <LightPath key={i} curve={curve} color={c.raw} progress={prog(frame, T.pathsDraw + i * 4, T.pathsDraw + i * 4 + 40)} opacity={0.55 * dim * (1 - (T.pathsFade ?? 0.5) * prog(frame, T.flowEnd, T.flowEnd + 30))} />
      ))}
      <ParticleFlow curves={inbound} perCurve={46} frame={frame} start={T.flowStart} end={T.flowEnd} travel={58} color={c.raw} size={0.2} intensity={dim} />

      <Core frame={frame} appear={coreAppear} charge={charge} pulse={coreFlash} raw={light ? c.insight : c.raw} primary={c.primary} />

      <ParticleFlow curves={feed} perCurve={22} frame={frame} start={T.layerForm + 6} end={T.endStart + 20} travel={34} color={c.primary} size={0.16} intensity={dim * restK} seed={50} />

      <Layer form={layerForm} edge={edge} grid={grid} scan={scan} flash={flash} primary={c.primary} insight={c.insight} />

      {outbound.map((curve, i) => (
        <LightPath key={i} curve={curve} color={c.insight} progress={prog(frame, T.refineStart + i * 6, T.refineStart + i * 6 + 24)} opacity={0.7 * dim} />
      ))}
      <ParticleFlow curves={outbound} perCurve={26} frame={frame} start={T.refineStart} end={T.duration} travel={30} color={c.insight} size={0.17} intensity={dim} seed={90} />

      {cardPos.map((p, i) => (
        <InsightCard key={i} position={p} camPos={cam.pos} appear={clamp01(prog(frame, T.cardsIn + i * T.cardStagger, T.cardsIn + i * T.cardStagger + 22, easeOut)) * cardsOut} color={c.insight} />
      ))}
      {renderExtras?.(dim)}
    </LookContext.Provider>
  );
};
