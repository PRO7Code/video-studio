import React from "react";
import { Composition } from "remotion";
import { IntelligenceFilm } from "./IntelligenceFilm";
import { tasamConfig, tasamDarkConfig, explainerOutputs, explainerSources, forExplainer } from "./config";
import { ExplainerFilm, tawsamStory } from "./ExplainerFilm";
import { EXPLAINER_DURATION } from "./story";
import { LayersFilm, LAYERS_DURATION, layersSources } from "./LayersFilm";
import { CompetitorFilm, COMPETITOR_DURATION, competitorSources } from "./CompetitorFilm";
import { DURATION, FPS } from "./timing";
import exampleClient from "../configs/example-client.json";
import type { FilmConfig } from "./config";

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="TaSamIntelligence" component={IntelligenceFilm} width={1920} height={1080} fps={FPS} durationInFrames={DURATION} defaultProps={tasamConfig} />
    <Composition id="TaSamIntelligence-Dark" component={IntelligenceFilm} width={1920} height={1080} fps={FPS} durationInFrames={DURATION} defaultProps={tasamDarkConfig} />
    {/* full explainer: how TAWSAM works (46 s), light + dark */}
    <Composition id="TawsamExplainer" component={ExplainerFilm} width={1920} height={1080} fps={FPS} durationInFrames={EXPLAINER_DURATION} defaultProps={{ ...forExplainer(tasamConfig), sources: explainerSources, outputs: explainerOutputs, story: tawsamStory }} />
    <Composition id="TawsamExplainer-Dark" component={ExplainerFilm} width={1920} height={1080} fps={FPS} durationInFrames={EXPLAINER_DURATION} defaultProps={{ ...forExplainer(tasamDarkConfig), sources: explainerSources, outputs: explainerOutputs, story: tawsamStory }} />
    {/* mobile / vertical (9:16): same film, portrait camera + stacked cards */}
    <Composition id="TawsamExplainer-Mobile" component={ExplainerFilm} width={1080} height={1920} fps={FPS} durationInFrames={EXPLAINER_DURATION} defaultProps={{ ...forExplainer(tasamConfig), sources: explainerSources, outputs: explainerOutputs, story: tawsamStory }} />
    <Composition id="TawsamExplainer-Mobile-Dark" component={ExplainerFilm} width={1080} height={1920} fps={FPS} durationInFrames={EXPLAINER_DURATION} defaultProps={{ ...forExplainer(tasamDarkConfig), sources: explainerSources, outputs: explainerOutputs, story: tawsamStory }} />
    {/* companion clip (~20 s): layers + data security, for client meetings */}
    <Composition id="TawsamLayers" component={LayersFilm} width={1920} height={1080} fps={FPS} durationInFrames={LAYERS_DURATION} defaultProps={{ ...forExplainer(tasamConfig), sources: layersSources, outputs: [] }} />
    <Composition id="TawsamLayers-Dark" component={LayersFilm} width={1920} height={1080} fps={FPS} durationInFrames={LAYERS_DURATION} defaultProps={{ ...forExplainer(tasamDarkConfig), sources: layersSources, outputs: [] }} />
    <Composition id="TawsamLayers-Mobile" component={LayersFilm} width={1080} height={1920} fps={FPS} durationInFrames={LAYERS_DURATION} defaultProps={{ ...forExplainer(tasamConfig), sources: layersSources, outputs: [] }} />
    <Composition id="TawsamLayers-Mobile-Dark" component={LayersFilm} width={1080} height={1920} fps={FPS} durationInFrames={LAYERS_DURATION} defaultProps={{ ...forExplainer(tasamDarkConfig), sources: layersSources, outputs: [] }} />
    {/* simulation (~23 s): outsmarting a competitor with their public data */}
    <Composition id="TawsamCompetitor" component={CompetitorFilm} width={1920} height={1080} fps={FPS} durationInFrames={COMPETITOR_DURATION} defaultProps={{ ...forExplainer(tasamConfig), sources: competitorSources, outputs: [] }} />
    <Composition id="TawsamCompetitor-Dark" component={CompetitorFilm} width={1920} height={1080} fps={FPS} durationInFrames={COMPETITOR_DURATION} defaultProps={{ ...forExplainer(tasamDarkConfig), sources: competitorSources, outputs: [] }} />
    <Composition id="TawsamCompetitor-Mobile" component={CompetitorFilm} width={1080} height={1920} fps={FPS} durationInFrames={COMPETITOR_DURATION} defaultProps={{ ...forExplainer(tasamConfig), sources: competitorSources, outputs: [] }} />
    <Composition id="TawsamCompetitor-Mobile-Dark" component={CompetitorFilm} width={1080} height={1920} fps={FPS} durationInFrames={COMPETITOR_DURATION} defaultProps={{ ...forExplainer(tasamDarkConfig), sources: competitorSources, outputs: [] }} />
    {/* same scene, another client: only the JSON changes (brand, sources, outputs, copy) */}
    <Composition id="IntelligenceScene-Example" component={IntelligenceFilm} width={1920} height={1080} fps={FPS} durationInFrames={DURATION} defaultProps={exampleClient as FilmConfig} />
  </>
);
