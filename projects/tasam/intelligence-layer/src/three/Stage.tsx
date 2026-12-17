import React, { useMemo } from "react";
import * as THREE from "three";
import { ContactShadows, Environment, Lightformer } from "@react-three/drei";
import { Glow } from "./Glow";
import { rand } from "../anim";

/**
 * Lighting + reflections. The environment map is built procedurally from Lightformers (studio softboxes),
 * rendered once — no HDR download — and gives the glass its reflections.
 * light = paper set: bright cyclorama, soft contact shadows, ink-grey dust; dark = void set.
 */
export const Stage: React.FC<{ background: string; primary: string; raw: string; insight: string; dim: number; light: boolean; coreLight?: boolean }> = ({
  background,
  primary,
  raw,
  insight,
  dim,
  light,
  coreLight = true,
}) => {
  const floorDots = useMemo(() => {
    const pts: number[] = [];
    for (let x = -22; x <= 22; x += 0.9) for (let z = -18; z <= 10; z += 0.9) pts.push(x, -1.18, z);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    return g;
  }, []);
  const dust = useMemo(() => {
    const pts: number[] = [];
    for (let i = 0; i < 700; i++) pts.push((rand(i) - 0.5) * 40, rand(i + 99) * 14 - 1, (rand(i + 7) - 0.5) * 30 - 4);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    return g;
  }, []);
  // on paper the scene never goes dark: the end "dim" only quietens contrast
  const lk = light ? 0.75 + 0.25 * dim : dim;
  return (
    <>
      <color attach="background" args={[background]} />
      <fog attach="fog" args={[background, light ? 18 : 16, light ? 46 : 42]} />
      <ambientLight intensity={(light ? 0.9 : 0.08) * lk} />
      <hemisphereLight args={[light ? "#ffffff" : "#000000", light ? "#d9d9d2" : "#000000", light ? 0.6 * lk : 0]} />
      <directionalLight position={[4, 9, 6]} intensity={(light ? 1.6 : 1.1) * lk} color={light ? "#ffffff" : "#dfeaff"} />
      <directionalLight position={[-6, 3, -8]} intensity={(light ? 0.8 : 1.2) * lk} color={light ? "#fff4dd" : primary} />
      {coreLight && <pointLight position={[0, 0.8, 0]} intensity={(light ? 3 : 6) * lk} distance={9} color={light ? insight : raw} />}
      <Environment resolution={256} frames={1}>
        <color attach="background" args={[light ? "#8d8f8c" : "#000000"]} />
        <Lightformer form="rect" intensity={light ? 3 : 2.4} position={[0, 6, 2]} rotation-x={Math.PI / 2} scale={[12, 3, 1]} />
        <Lightformer form="rect" intensity={1.6} position={[-8, 2, 0]} rotation-y={Math.PI / 2} scale={[10, 1.2, 1]} color={light ? "#ffffff" : primary} />
        <Lightformer form="rect" intensity={1.2} position={[8, 1, -2]} rotation-y={-Math.PI / 2} scale={[8, 0.8, 1]} color={light ? "#fff1d6" : "#8fb4ff"} />
        <Lightformer form="ring" intensity={1.4} position={[0, 2, -9]} scale={4} color="#ffffff" />
        {light && <Lightformer form="rect" intensity={0.8} position={[0, -3, 6]} rotation-x={-Math.PI / 2} scale={[20, 4, 1]} color="#2A2E35" />}
      </Environment>
      {/* floor: matte cyclorama on paper, near-black on void */}
      <mesh rotation-x={-Math.PI / 2} position={[0, -1.2, 0]}>
        <planeGeometry args={[80, 80]} />
        <meshStandardMaterial color={light ? background : "#030407"} metalness={0} roughness={0.95} envMapIntensity={0.02 * dim} />
      </mesh>
      {light && <ContactShadows position={[0, -1.19, 0]} scale={26} resolution={1024} far={2.2} blur={2.6} opacity={0.32} color="#14161A" />}
      <points geometry={floorDots}>
        <pointsMaterial color={light ? "#9AA0A9" : primary} size={light ? 0.03 : 0.025} transparent opacity={(light ? 0.45 : 0.22) * lk} depthWrite={false} />
      </points>
      <points geometry={dust}>
        <pointsMaterial color={light ? "#9AA0A9" : "#9fb8d8"} size={0.035} transparent opacity={(light ? 0.35 : 0.28) * lk} depthWrite={false} />
      </points>
      {light ? (
        <Glow position={[0, -1.1, 0]} color={insight} size={7} opacity={0.18 * lk} />
      ) : (
        <>
          <Glow position={[0, -1.1, 0]} color={raw} size={9} opacity={0.18 * dim} />
          {/* distant haze behind the set: gives the glass something to refract */}
          <Glow position={[0, 2.5, -16]} color="#1b3a66" size={34} opacity={0.55 * dim} />
        </>
      )}
    </>
  );
};
