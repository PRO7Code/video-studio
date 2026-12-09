import React, { useMemo } from "react";
import * as THREE from "three";
import { useLook } from "./look";
import { RoundedBox } from "@react-three/drei";
import { PanelGlassMaterial } from "./Glass";
import { Glow } from "./Glow";
import { CARD_SIZE } from "../layout";

type V3 = [number, number, number];

/** glass card that always faces the camera (content is drawn by the HTML overlay, projected onto it) */
export const InsightCard: React.FC<{ position: V3; camPos: V3; appear: number; color: string }> = ({ position, camPos, appear, color }) => {
  const look = useLook();
  const rot = useMemo(() => {
    const m = new THREE.Matrix4().lookAt(new THREE.Vector3(...camPos), new THREE.Vector3(...position), new THREE.Vector3(0, 1, 0));
    return new THREE.Euler().setFromRotationMatrix(m);
  }, [camPos, position]);
  const frameGeom = useMemo(() => {
    const x = CARD_SIZE.w / 2, y = CARD_SIZE.h / 2;
    const s = new THREE.Shape();
    s.moveTo(-x, -y); s.lineTo(x, -y); s.lineTo(x, y); s.lineTo(-x, y); s.lineTo(-x, -y);
    return new THREE.BufferGeometry().setFromPoints(s.getPoints().map((p) => new THREE.Vector3(p.x, p.y, 0.031)));
  }, []);
  if (appear <= 0) return null;
  return (
    <group position={[position[0], position[1] - (1 - appear) * 0.5, position[2]]} rotation={rot} scale={[1, 0.6 + 0.4 * appear, 1]}>
      <RoundedBox args={[CARD_SIZE.w, CARD_SIZE.h, 0.06]} radius={0.05} smoothness={4}>
        <PanelGlassMaterial opacity={appear} />
      </RoundedBox>
      {/* @ts-expect-error three line element (not svg) */}
      <line geometry={frameGeom}>
        <lineBasicMaterial color={color} transparent opacity={0.55 * appear} blending={look.blending} depthWrite={false} toneMapped={false} />
      </line>
      <Glow position={[0, 0, -0.1]} color={color} size={2.6} opacity={0.12 * appear} />
    </group>
  );
};
