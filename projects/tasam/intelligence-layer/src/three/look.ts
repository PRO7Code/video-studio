import { createContext, useContext } from "react";
import * as THREE from "three";

/**
 * Light / dark rendering mode for the 3D scene. On a dark set, glows are additive light; on a light ("paper")
 * set additive light would vanish into white, so glows become soft normal-blended tints instead.
 */
export type Look = { light: boolean; bg: string; blending: THREE.Blending; glowK: number };
export const lookFor = (light: boolean, bg: string): Look => ({
  light,
  bg,
  blending: light ? THREE.NormalBlending : THREE.AdditiveBlending,
  glowK: light ? 0.45 : 1,
});
export const LookContext = createContext<Look>(lookFor(false, "#000000"));
export const useLook = () => useContext(LookContext);
