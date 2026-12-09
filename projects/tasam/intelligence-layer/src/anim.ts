import { Easing, interpolate } from "remotion";

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
/** 0→1 between frames a and b with an ease (default: cinematic ease-in-out) */
export const prog = (f: number, a: number, b: number, ease: (t: number) => number = Easing.bezier(0.65, 0, 0.35, 1)) =>
  interpolate(f, [a, b], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: ease });
export const easeOut = Easing.bezier(0.16, 1, 0.3, 1);
export const easeIn = Easing.bezier(0.7, 0, 0.84, 0);
/** deterministic pseudo-random in [0,1) */
export const rand = (seed: number) => {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
