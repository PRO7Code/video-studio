import React from "react";
import { Composition } from "remotion";
import { IntelligenceFilm } from "./IntelligenceFilm";
import { tasamConfig, tasamDarkConfig } from "./config";
import { DURATION, FPS } from "./timing";
import exampleClient from "../configs/example-client.json";
import type { FilmConfig } from "./config";

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="TaSamIntelligence" component={IntelligenceFilm} width={1920} height={1080} fps={FPS} durationInFrames={DURATION} defaultProps={tasamConfig} />
    <Composition id="TaSamIntelligence-Dark" component={IntelligenceFilm} width={1920} height={1080} fps={FPS} durationInFrames={DURATION} defaultProps={tasamDarkConfig} />
    {/* same scene, another client: only the JSON changes (brand, sources, outputs, copy) */}
    <Composition id="IntelligenceScene-Example" component={IntelligenceFilm} width={1920} height={1080} fps={FPS} durationInFrames={DURATION} defaultProps={exampleClient as FilmConfig} />
  </>
);
