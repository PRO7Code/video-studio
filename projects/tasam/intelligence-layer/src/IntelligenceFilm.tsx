import React from "react";
import { AbsoluteFill, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import "./fonts";
import { FilmConfig } from "./config";
import { Scene3D } from "./three/Scene3D";
import { SourceLabels } from "./overlays/Labels";
import { LayerTitle } from "./overlays/LayerTitle";
import { InsightCards } from "./overlays/Cards";
import { EndCard } from "./overlays/EndCard";
import { ConceptNote, Finish } from "./overlays/Finish";
import { Sound } from "./Sound";

/**
 * Scene 01 — "From raw data to decisions" (12 s).
 * Layers: 3D (R3F) → projected HTML typography → grade → honest concept note → sound.
 */
export const IntelligenceFilm: React.FC<FilmConfig> = (config) => {
  const { width, height } = useVideoConfig();
  return (
    <AbsoluteFill style={{ backgroundColor: config.brand.colors.background }}>
      <ThreeCanvas width={width} height={height} dpr={1} gl={{ antialias: true, powerPreference: "high-performance" }}>
        <Scene3D config={config} />
      </ThreeCanvas>
      <SourceLabels config={config} />
      <LayerTitle config={config} />
      <InsightCards config={config} />
      <EndCard config={config} />
      <Finish light={config.brand.theme === "light"} background={config.brand.colors.background} />
      <ConceptNote config={config} />
      <Sound config={config} />
    </AbsoluteFill>
  );
};
