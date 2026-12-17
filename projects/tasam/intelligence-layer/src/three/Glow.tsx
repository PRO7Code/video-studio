import React from "react";
import { useLook } from "./look";
import { glowTexture } from "./glow";

/** additive camera-facing halo */
export const Glow: React.FC<{ position?: [number, number, number]; color: string; size: number; opacity: number; depthTest?: boolean }> = ({
  position = [0, 0, 0],
  color,
  size,
  opacity,
  depthTest = true,
}) => {
  const look = useLook();
  return (
  <sprite position={position} scale={[size, size, 1]} renderOrder={10}>
    <spriteMaterial
      map={glowTexture()}
      color={color}
      transparent
      opacity={opacity * look.glowK}
      blending={look.blending}
      depthWrite={false}
      depthTest={depthTest}
      toneMapped={false}
    />
  </sprite>
  );
};
