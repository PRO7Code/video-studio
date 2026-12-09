import React, { useMemo } from "react";
import * as THREE from "three";
import { useLook } from "./look";
import { RoundedBox } from "@react-three/drei";
import { PanelGlassMaterial } from "./Glass";
import { Glow } from "./Glow";
import { LAYER_SIZE, LAYER_Y } from "../layout";

/**
 * The intelligence layer: a wide glass slab that materialises above the core.
 * form 0→1 = grows from a seam, edge 0→1 = perimeter light draws, grid 0→1 = engraved grid, scan 0→1 = sweep.
 */
export const Layer: React.FC<{ form: number; edge: number; grid: number; scan: number; flash: number; primary: string; insight: string }> = ({
  form,
  edge,
  grid,
  scan,
  flash,
  primary,
  insight,
}) => {
  const look = useLook();
  const { w, d, h } = LAYER_SIZE;
  const perimeter = useMemo(() => {
    const y = h / 2 + 0.004, x = w / 2 - 0.05, z = d / 2 - 0.05;
    const path = new THREE.CurvePath<THREE.Vector3>();
    const c = [
      [0, y, z], [x, y, z], [x, y, -z], [-x, y, -z], [-x, y, z], [0, y, z],
    ].map((p) => new THREE.Vector3(...(p as [number, number, number])));
    for (let i = 0; i < c.length - 1; i++) path.add(new THREE.LineCurve3(c[i], c[i + 1]));
    return new THREE.TubeGeometry(path, 400, 0.012, 6, false);
  }, [w, d, h]);
  perimeter.setDrawRange(0, Math.floor(400 * Math.max(0, Math.min(1, edge))) * 6 * 6);

  const gridGeom = useMemo(() => {
    const pts: number[] = [];
    const y = h / 2 + 0.003;
    for (let x = -w / 2 + 0.4; x <= w / 2 - 0.39; x += 0.4) pts.push(x, y, -d / 2 + 0.2, x, y, d / 2 - 0.2);
    for (let z = -d / 2 + 0.4; z <= d / 2 - 0.39; z += 0.4) pts.push(-w / 2 + 0.2, y, z, w / 2 - 0.2, y, z);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    return g;
  }, [w, d, h]);

  if (form <= 0) return null;
  const sx = Math.max(0.001, form);
  const sz = Math.max(0.001, Math.min(1, form * 1.25));
  const scanZ = d / 2 - scan * d;
  return (
    <group position={[0, LAYER_Y, 0]}>
      <group scale={[sx, 1, sz]}>
        <RoundedBox args={[w, h, d]} radius={0.06} smoothness={4}>
          <PanelGlassMaterial />
        </RoundedBox>
        <lineSegments geometry={gridGeom}>
          <lineBasicMaterial color={primary} transparent opacity={(look.light ? 0.22 : 0.16) * grid} blending={look.blending} depthWrite={false} toneMapped={false} />
        </lineSegments>
        {scan > 0 && scan < 1 && (
          <mesh position={[0, h / 2 + 0.01, scanZ]} rotation-x={-Math.PI / 2}>
            <planeGeometry args={[w - 0.2, 0.08]} />
            <meshBasicMaterial color={insight} transparent opacity={0.85 * Math.sin(scan * Math.PI)} blending={look.blending} depthWrite={false} toneMapped={false} />
          </mesh>
        )}
      </group>
      <mesh geometry={perimeter} renderOrder={6}>
        <meshBasicMaterial color={primary} transparent opacity={look.light ? 0.6 : 0.9} blending={look.blending} depthWrite={false} toneMapped={false} />
      </mesh>
      <Glow position={[0, -0.25, 0]} color={primary} size={7 * form} opacity={0.12 + flash * 0.5} />
      <Glow position={[0, 0.1, 0]} color="#ffffff" size={4 + flash * 8} opacity={flash * 0.55} />
    </group>
  );
};
