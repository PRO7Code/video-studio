import React, { useMemo } from "react";
import * as THREE from "three";
import { Environment, Lightformer } from "@react-three/drei";
import { Glow } from "./Glow";
import { rand } from "../anim";

/**
 * Lighting + reflections. The environment map is built procedurally from Lightformers (studio softboxes),
 * rendered once — no HDR download — and gives the glass its reflections.
 */
export const Stage: React.FC<{ background: string; primary: string; raw: string; dim: number }> = ({
  background,
  primary,
  raw,
  dim,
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
  return (
    <>
      <color attach="background" args={[background]} />
      <fog attach="fog" args={[background, 16, 42]} />
      <ambientLight intensity={0.08 * dim} />
      {/* key: cool overhead softbox; rim: from behind for glass edges */}
      <directionalLight position={[4, 9, 6]} intensity={1.1 * dim} color="#dfeaff" />
      <directionalLight position={[-6, 3, -8]} intensity={1.2 * dim} color={primary} />
      <pointLight position={[0, 0.8, 0]} intensity={6 * dim} distance={9} color={raw} />
      <Environment resolution={256} frames={1}>
        <color attach="background" args={["#000000"]} />
        <Lightformer form="rect" intensity={2.4} position={[0, 6, 2]} rotation-x={Math.PI / 2} scale={[12, 3, 1]} />
        <Lightformer form="rect" intensity={1.6} position={[-8, 2, 0]} rotation-y={Math.PI / 2} scale={[10, 1.2, 1]} color={primary} />
        <Lightformer form="rect" intensity={1.2} position={[8, 1, -2]} rotation-y={-Math.PI / 2} scale={[8, 0.8, 1]} color="#8fb4ff" />
        <Lightformer form="ring" intensity={1.4} position={[0, 2, -9]} scale={4} color="#ffffff" />
              </Environment>
      {/* glossy floor */}
      <mesh rotation-x={-Math.PI / 2} position={[0, -1.2, 0]}>
        <planeGeometry args={[80, 80]} />
        <meshStandardMaterial color="#030407" metalness={0} roughness={0.95} envMapIntensity={0.02 * dim} />
      </mesh>
      <points geometry={floorDots}>
        <pointsMaterial color={primary} size={0.025} transparent opacity={0.22 * dim} depthWrite={false} />
      </points>
      <points geometry={dust}>
        <pointsMaterial color="#9fb8d8" size={0.035} transparent opacity={0.28 * dim} depthWrite={false} />
      </points>
      <Glow position={[0, -1.1, 0]} color={raw} size={9} opacity={0.18 * dim} />
      {/* distant haze behind the set: gives the glass something to refract */}
      <Glow position={[0, 2.5, -16]} color="#1b3a66" size={34} opacity={0.55 * dim} />
    </>
  );
};
