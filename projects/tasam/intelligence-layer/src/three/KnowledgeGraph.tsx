import React, { useMemo } from "react";
import * as THREE from "three";
import { useCurrentFrame } from "remotion";
import { useLook } from "./look";
import { glowTexture } from "./glow";
import { useTiming } from "../timing";
import { ExplainerTiming, Story, clusterCenter } from "../story";
import { CORE_TOP } from "../layout";
import { prog, rand, easeOut } from "../anim";
import { GlassMaterial } from "./Glass";
import { Glow } from "./Glow";
import { LightPath, ParticleFlow } from "./Streams";

type Node = { p: THREE.Vector3; cluster: number; t: number };

/**
 * The knowledge base: records (points) accumulate in category clusters around the core and get linked
 * (edges) — first within a category, then across categories. A highlighted path = a detected pattern.
 */
export const KnowledgeGraph: React.FC<{ story: Story; ink: string; raw: string; accent: string; dim: number }> = ({ story, ink, raw, accent, dim }) => {
  const frame = useCurrentFrame();
  const T = useTiming() as ExplainerTiming;
  const look = useLook();
  const nc = story.clusters.length;
  const PER = 26;

  const { nodes, edges, hubs } = useMemo(() => {
    const hubs = story.clusters.map((_, i) => new THREE.Vector3(...clusterCenter(i, nc, T.narrow)));
    const nodes: Node[] = [];
    for (let c = 0; c < nc; c++)
      for (let j = 0; j < PER; j++) {
        const k = c * PER + j;
        const r = 0.25 + 0.5 * Math.sqrt(rand(k * 1.7 + 3));
        const th = rand(k * 2.9 + 1) * Math.PI * 2, ph = (rand(k * 4.1 + 2) - 0.5) * 1.2;
        const p = hubs[c].clone().add(new THREE.Vector3(Math.cos(th) * r, Math.sin(ph) * r * 0.7, Math.sin(th) * r * 0.8));
        nodes.push({ p, cluster: c, t: rand(k * 0.37 + 9) });
      }
    const edges: [number, number, number][] = []; // a, b, reveal order 0..1
    nodes.forEach((n, i) => {
      // two nearest neighbours in the same cluster
      const d = nodes.map((m, j) => (m.cluster === n.cluster && j !== i ? [n.p.distanceTo(m.p), j] : [1e9, j])).sort((a, b) => a[0] - b[0]);
      for (let q = 0; q < 2; q++) edges.push([i, d[q][1], Math.max(n.t, nodes[d[q][1]].t) * 0.7]);
    });
    for (let q = 0; q < 26; q++) {
      const a = Math.floor(rand(q * 5.3 + 7) * nodes.length), b = Math.floor(rand(q * 8.9 + 1) * nodes.length);
      if (nodes[a].cluster !== nodes[b].cluster) edges.push([a, b, 0.65 + 0.35 * rand(q + 40)]);
    }
    return { nodes, edges, hubs };
  }, [story.clusters, nc, T.narrow]);

  const geo = useMemo(() => {
    const pts = new THREE.BufferGeometry();
    pts.setAttribute("position", new THREE.Float32BufferAttribute(nodes.flatMap((n) => [n.p.x, n.p.y, n.p.z]), 3));
    pts.setAttribute("color", new THREE.BufferAttribute(new Float32Array(nodes.length * 3), 3));
    const ln = new THREE.BufferGeometry();
    ln.setAttribute("position", new THREE.Float32BufferAttribute(edges.flatMap(([a, b]) => [nodes[a].p.x, nodes[a].p.y, nodes[a].p.z, nodes[b].p.x, nodes[b].p.y, nodes[b].p.z]), 3));
    ln.setAttribute("color", new THREE.BufferAttribute(new Float32Array(edges.length * 6), 3));
    return { pts, ln };
  }, [nodes, edges]);

  const feeds = useMemo(
    () => hubs.map((h) => new THREE.CatmullRomCurve3([new THREE.Vector3(...CORE_TOP), new THREE.Vector3(h.x * 0.45, CORE_TOP[1] + 0.9, h.z * 0.45), h.clone()])),
    [hubs],
  );
  const patternCurve = useMemo(() => {
    const a = hubs[story.pattern.from], b = hubs[story.pattern.to];
    const m = a.clone().lerp(b, 0.5).add(new THREE.Vector3(0, 1.1, 0));
    return new THREE.CatmullRomCurve3([a, m, b]);
  }, [hubs, story.pattern]);

  const build = prog(frame, T.graphStart, T.graphFull, (x) => x);
  const out = 1 - prog(frame, T.endStart, T.endStart + 30) * 0.6;
  if (frame < T.graphStart - 10) return null;
  const bg = new THREE.Color(look.bg), cRaw = new THREE.Color(raw), cAcc = new THREE.Color(accent), cInk = new THREE.Color(ink);
  const mix = (target: THREE.Color, k: number) =>
    look.light ? [bg.r + (target.r - bg.r) * k, bg.g + (target.g - bg.g) * k, bg.b + (target.b - bg.b) * k] : [target.r * k, target.g * k, target.b * k];
  const pattern = prog(frame, T.patternStart, T.patternStart + 30);

  const pc = geo.pts.attributes.color as THREE.BufferAttribute;
  nodes.forEach((n, i) => {
    const k = Math.max(0, Math.min(1, (build - n.t * 0.85) / 0.08)) * out * dim;
    const hot = pattern > 0 && (n.cluster === story.pattern.from || n.cluster === story.pattern.to);
    const col = hot ? cAcc.clone().lerp(cInk, 0.0) : cRaw;
    const [r, g, b] = mix(col, k * (hot ? 1 : 0.9));
    pc.setXYZ(i, r, g, b);
  });
  pc.needsUpdate = true;
  const lc = geo.ln.attributes.color as THREE.BufferAttribute;
  edges.forEach(([, , t], i) => {
    const k = Math.max(0, Math.min(1, (build - t) / 0.1)) * 0.55 * out * dim;
    const [r, g, b] = mix(cInk.clone().lerp(cRaw, look.light ? 0.4 : 0.6), k);
    lc.setXYZ(i * 2, r, g, b);
    lc.setXYZ(i * 2 + 1, r, g, b);
  });
  lc.needsUpdate = true;

  return (
    <group>
      <lineSegments geometry={geo.ln} renderOrder={4} frustumCulled={false}>
        <lineBasicMaterial vertexColors transparent blending={look.blending} depthWrite={false} toneMapped={false} />
      </lineSegments>
      <points geometry={geo.pts} renderOrder={11} frustumCulled={false}>
        <pointsMaterial map={glowTexture()} size={0.16} sizeAttenuation vertexColors transparent blending={look.blending} depthWrite={false} toneMapped={false} />
      </points>
      {hubs.map((h, i) => {
        const a = prog(frame, T.graphStart + i * 10, T.graphStart + i * 10 + 30, easeOut) * out;
        const hot = pattern > 0 && (i === story.pattern.from || i === story.pattern.to);
        return (
          <group key={i} position={h}>
            <mesh scale={a}>
              <icosahedronGeometry args={[0.2, 1]} />
              <GlassMaterial opacity={a} thickness={0.3} />
            </mesh>
            <mesh scale={a}>
              <sphereGeometry args={[0.06, 16, 16]} />
              <meshBasicMaterial color={hot ? accent : raw} toneMapped={false} />
            </mesh>
            <Glow color={hot ? accent : raw} size={0.9 + (hot ? pattern * 1.4 : 0)} opacity={(0.3 + (hot ? 0.5 * pattern : 0)) * a * dim} />
          </group>
        );
      })}
      <ParticleFlow curves={feeds} perCurve={16} frame={frame} start={T.graphStart} end={T.graphFull + 40} travel={40} color={raw} size={0.13} intensity={dim} seed={170} />
      <LightPath curve={patternCurve} color={accent} progress={pattern} opacity={0.95 * out} />
      <ParticleFlow curves={[patternCurve]} perCurve={14} frame={frame} start={T.patternStart + 10} end={T.endStart} travel={36} color={accent} size={0.18} intensity={out} seed={210} />
    </group>
  );
};
