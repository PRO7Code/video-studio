import * as THREE from "three";

/**
 * Deterministic camera path: cubic Hermite through keyframes with Catmull-Rom tangents, so the move never
 * stops at a key. Both the 3D scene and the 2D overlays (labels, card content) read the same camera,
 * which keeps HTML typography locked to 3D objects.
 */
type V3 = [number, number, number];
export type Key = { f: number; pos: V3; target: V3; fov: number };

export const CAMERA_KEYS: Key[] = [
  { f: 0, pos: [0.0, 1.5, 19.5], target: [0, 0.5, 0], fov: 30 },
  { f: 95, pos: [3.6, 2.4, 15.2], target: [0, 0.6, 0], fov: 30 },
  { f: 185, pos: [3.0, 4.6, 13.4], target: [0, 1.5, 0], fov: 30 },
  { f: 255, pos: [1.5, 5.6, 12.8], target: [0, 2.7, 0], fov: 30 },
  { f: 300, pos: [1.0, 5.4, 12.9], target: [0, 2.9, 0], fov: 30 },
  { f: 360, pos: [0.0, 6.2, 17.5], target: [0, 4.6, 0], fov: 30 },
];

const hermite = (keys: Key[], f: number, pick: (k: Key) => number[]) => {
  const n = keys.length;
  if (f <= keys[0].f) return pick(keys[0]);
  if (f >= keys[n - 1].f) return pick(keys[n - 1]);
  let i = 0;
  while (f > keys[i + 1].f) i++;
  const k0 = keys[i], k1 = keys[i + 1];
  const dt = k1.f - k0.f;
  const s = (f - k0.f) / dt;
  const tangent = (j: number) => {
    if (j === 0 || j === n - 1) return pick(keys[j]).map(() => 0);
    const a = pick(keys[j - 1]), b = pick(keys[j + 1]);
    const span = keys[j + 1].f - keys[j - 1].f;
    return a.map((_, c) => (b[c] - a[c]) / span);
  };
  const p0 = pick(k0), p1 = pick(k1), m0 = tangent(i), m1 = tangent(i + 1);
  const s2 = s * s, s3 = s2 * s;
  const h00 = 2 * s3 - 3 * s2 + 1, h10 = s3 - 2 * s2 + s, h01 = -2 * s3 + 3 * s2, h11 = s3 - s2;
  return p0.map((_, c) => h00 * p0[c] + h10 * dt * m0[c] + h01 * p1[c] + h11 * dt * m1[c]);
};

export type CamState = { pos: V3; target: V3; fov: number };

export const cameraAt = (frame: number, keys: Key[] = CAMERA_KEYS): CamState => ({
  pos: hermite(keys, frame, (k) => k.pos) as V3,
  target: hermite(keys, frame, (k) => k.target) as V3,
  fov: hermite(keys, frame, (k) => [k.fov])[0],
});

const scratch = new THREE.PerspectiveCamera();
const v = new THREE.Vector3();

export const applyCamera = (cam: THREE.PerspectiveCamera, s: CamState, aspect: number) => {
  cam.position.set(...s.pos);
  cam.fov = s.fov;
  cam.aspect = aspect;
  cam.near = 0.1;
  cam.far = 200;
  cam.lookAt(...s.target);
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();
};

/** project a world point to pixel coordinates; `scale` = pixels per world unit at that depth */
export const project = (p: V3, frame: number, w: number, h: number, keys: Key[] = CAMERA_KEYS) => {
  const s = cameraAt(frame, keys);
  applyCamera(scratch, s, w / h);
  v.set(...p).project(scratch);
  const dist = Math.hypot(p[0] - s.pos[0], p[1] - s.pos[1], p[2] - s.pos[2]);
  const scale = h / (2 * dist * Math.tan(((s.fov * Math.PI) / 180) / 2));
  return { x: ((v.x + 1) / 2) * w, y: ((1 - v.y) / 2) * h, scale, visible: v.z < 1 };
};

/** the active camera path (teaser by default; the explainer provides its own) */
import { createContext, useContext } from "react";
export const CameraContext = createContext<Key[]>(CAMERA_KEYS);
export const useCameraKeys = () => useContext(CameraContext);
