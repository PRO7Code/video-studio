import React from "react";

/** physically based glass (transmission + clearcoat), tinted very slightly */
export const GlassMaterial: React.FC<{ tint?: string; opacity?: number; roughness?: number; thickness?: number }> = ({
  tint = "#ffffff",
  opacity = 1,
  roughness = 0.08,
  thickness = 0.6,
}) => (
  <meshPhysicalMaterial
    color={tint}
    transmission={1}
    thickness={thickness}
    roughness={roughness}
    ior={1.45}
    clearcoat={1}
    clearcoatRoughness={0.05}
    envMapIntensity={2.2}
    iridescence={0.35}
    iridescenceIOR={1.3}
    specularIntensity={1}
    attenuationColor={tint}
    attenuationDistance={4}
    transparent={opacity < 1}
    opacity={opacity}
  />
);

/**
 * thin-panel glass for large flat surfaces (layer, cards): reflective transparent film instead of
 * transmission, which would magnify bright floor spots through a wide slab
 */
export const PanelGlassMaterial: React.FC<{ tint?: string; opacity?: number }> = ({ tint = "#dff1ff", opacity = 1 }) => (
  <meshPhysicalMaterial
    color={tint}
    metalness={0.1}
    roughness={0.06}
    clearcoat={1}
    clearcoatRoughness={0.04}
    envMapIntensity={2.4}
    iridescence={0.25}
    transparent
    opacity={0.16 * opacity}
    depthWrite={false}
    side={2}
  />
);
