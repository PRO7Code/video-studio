import React from "react";
import * as THREE from "three";
import { glowTexture } from "./glow";

/** additive camera-facing halo */
export const Glow: React.FC<{ position?: [number, number, number]; color: string; size: number; opacity: number }> = ({
  position = [0, 0, 0],
  color,
  size,
  opacity,
}) => (
  <sprite position={position} scale={[size, size, 1]} renderOrder={10}>
    <spriteMaterial
      map={glowTexture()}
      color={color}
      transparent
      opacity={opacity}
      blending={THREE.AdditiveBlending}
      depthWrite={false}
      toneMapped={false}
    />
  </sprite>
);
