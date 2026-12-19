import React from "react";
import { Composition } from "remotion";
import { RasidIntro, RASID_DURATION, RasidPortrait, PORTRAIT_DURATION } from "./RasidIntro";
import { RasidFull, RASID_FULL_DURATION, alsaifRealExplainerProps } from "./RasidFull";
import { IntelligenceFilm } from "./IntelligenceFilm";
import { tasamConfig, tasamDarkConfig, explainerOutputs, explainerSources, forExplainer } from "./config";
import { ExplainerFilm, tawsamStory } from "./ExplainerFilm";
import { alsaifStory, forAlsaif, ALSAIF_CLIENT } from "./alsaif";
import { NightMarketFilm, NIGHT_DURATION } from "./NightMarketFilm";
import { EXPLAINER_DURATION } from "./story";
import { LayersFilm, LAYERS_DURATION, layersSources } from "./LayersFilm";
import { CompetitorFilm, COMPETITOR_DURATION, competitorSources } from "./CompetitorFilm";
import { CompetitorV2Film, COMPETITOR_V2_DURATION } from "./CompetitorV2Film";
import { CompetitorV3Film, COMPETITOR_V3_DURATION, PRICE_DURATION } from "./CompetitorV3Film";
import { DURATION, FPS } from "./timing";
import exampleClient from "../configs/example-client.json";
import type { FilmConfig } from "./config";

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="RasidAlSaif-Full" component={RasidFull} width={1920} height={1080} fps={30} durationInFrames={RASID_FULL_DURATION} />
    <Composition id="TawsamExplainer-AlSaif-Real" component={ExplainerFilm} width={1920} height={1080} fps={FPS} durationInFrames={EXPLAINER_DURATION} defaultProps={alsaifRealExplainerProps} />
    <Composition id="RasidPortrait" component={RasidPortrait} width={1920} height={1080} fps={30} durationInFrames={PORTRAIT_DURATION} />
    <Composition id="RasidIntro" component={RasidIntro} width={1920} height={1080} fps={30} durationInFrames={RASID_DURATION} />
    <Composition id="RasidIntro-Mobile" component={RasidIntro} width={1080} height={1920} fps={30} durationInFrames={RASID_DURATION} />
    <Composition id="RasidIntro-Dive" component={RasidIntro} width={1920} height={1080} fps={30} durationInFrames={RASID_DURATION} defaultProps={{ transition: "dive" as const }} />
    <Composition id="RasidIntro-Qahwa" component={RasidIntro} width={1920} height={1080} fps={30} durationInFrames={RASID_DURATION} defaultProps={{ client: "qahwa" as const }} />
    <Composition id="RasidIntro-Qahwa-Dive" component={RasidIntro} width={1920} height={1080} fps={30} durationInFrames={RASID_DURATION} defaultProps={{ client: "qahwa" as const, transition: "dive" as const }} />
    <Composition id="RasidIntro-Dive-Mobile" component={RasidIntro} width={1080} height={1920} fps={30} durationInFrames={RASID_DURATION} defaultProps={{ transition: "dive" as const }} />
    <Composition id="TaSamIntelligence" component={IntelligenceFilm} width={1920} height={1080} fps={FPS} durationInFrames={DURATION} defaultProps={tasamConfig} />
    <Composition id="TaSamIntelligence-Dark" component={IntelligenceFilm} width={1920} height={1080} fps={FPS} durationInFrames={DURATION} defaultProps={tasamDarkConfig} />
    {/* full explainer: how TAWSAM works (46 s), light + dark */}
    <Composition id="TawsamExplainer" component={ExplainerFilm} width={1920} height={1080} fps={FPS} durationInFrames={EXPLAINER_DURATION} defaultProps={{ ...forExplainer(tasamConfig), sources: explainerSources, outputs: explainerOutputs, story: tawsamStory }} />
    <Composition id="TawsamExplainer-Dark" component={ExplainerFilm} width={1920} height={1080} fps={FPS} durationInFrames={EXPLAINER_DURATION} defaultProps={{ ...forExplainer(tasamDarkConfig), sources: explainerSources, outputs: explainerOutputs, story: tawsamStory }} />
    {/* mobile / vertical (9:16): same film, portrait camera + stacked cards */}
    <Composition id="TawsamExplainer-Mobile" component={ExplainerFilm} width={1080} height={1920} fps={FPS} durationInFrames={EXPLAINER_DURATION} defaultProps={{ ...forExplainer(tasamConfig), sources: explainerSources, outputs: explainerOutputs, story: tawsamStory }} />
    <Composition id="TawsamExplainer-Mobile-Dark" component={ExplainerFilm} width={1080} height={1920} fps={FPS} durationInFrames={EXPLAINER_DURATION} defaultProps={{ ...forExplainer(tasamDarkConfig), sources: explainerSources, outputs: explainerOutputs, story: tawsamStory }} />
    {/* live example for Alsaif Gallery on the full explainer engine (illustrative figures) */}
    <Composition id="TawsamExplainer-AlSaif" component={ExplainerFilm} width={1920} height={1080} fps={FPS} durationInFrames={EXPLAINER_DURATION} defaultProps={{ ...forAlsaif(forExplainer(tasamDarkConfig)), story: alsaifStory }} />
    <Composition id="TawsamExplainer-AlSaif-Mobile" component={ExplainerFilm} width={1080} height={1920} fps={FPS} durationInFrames={EXPLAINER_DURATION} defaultProps={{ ...forAlsaif(forExplainer(tasamDarkConfig)), story: alsaifStory }} />
    {/* "a night in the market": Alsaif Gallery, glass map of KSA (illustrative events) */}
    <Composition id="TawsamNightMarket-AlSaif" component={NightMarketFilm} width={1920} height={1080} fps={FPS} durationInFrames={NIGHT_DURATION} defaultProps={{ ...forExplainer(tasamDarkConfig), sources: [], outputs: [], client: ALSAIF_CLIENT }} />
    <Composition id="TawsamNightMarket-AlSaif-Mobile" component={NightMarketFilm} width={1080} height={1920} fps={FPS} durationInFrames={NIGHT_DURATION} defaultProps={{ ...forExplainer(tasamDarkConfig), sources: [], outputs: [], client: ALSAIF_CLIENT }} />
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
    {/* V2 (23 s, 1920×1080): engine pipeline, historical vs forecast, three-step decision, value without claims */}
    <Composition id="TAWSAM-Competitor-V2" component={CompetitorV2Film} width={1920} height={1080} fps={FPS} durationInFrames={COMPETITOR_V2_DURATION} defaultProps={{ ...forExplainer(tasamDarkConfig), sources: competitorSources, outputs: [], copy: "exec" as const }} />
    <Composition id="TAWSAM-Competitor-V2-Saudi" component={CompetitorV2Film} width={1920} height={1080} fps={FPS} durationInFrames={COMPETITOR_V2_DURATION} defaultProps={{ ...forExplainer(tasamDarkConfig), sources: competitorSources, outputs: [], copy: "saudi" as const }} />
    {/* V3: same story, everything on glass in one 3D world + mirror floor */}
    <Composition id="TAWSAM-Competitor-V3" component={CompetitorV3Film} width={1920} height={1080} fps={FPS} durationInFrames={COMPETITOR_V3_DURATION} defaultProps={{ ...forExplainer(tasamDarkConfig), sources: competitorSources, outputs: [], copy: "exec" as const }} />
    <Composition id="TAWSAM-Competitor-V3-Saudi" component={CompetitorV3Film} width={1920} height={1080} fps={FPS} durationInFrames={COMPETITOR_V3_DURATION} defaultProps={{ ...forExplainer(tasamDarkConfig), sources: competitorSources, outputs: [], copy: "saudi" as const }} />
    {/* live example: one product's price watched across sales channels */}
    <Composition id="TAWSAM-Competitor-PriceWatch" component={CompetitorV3Film} width={1920} height={1080} fps={FPS} durationInFrames={PRICE_DURATION} defaultProps={{ ...forExplainer(tasamDarkConfig), sources: competitorSources, outputs: [], copy: "price" as const }} />
    <Composition id="TAWSAM-Competitor-PriceWatch-SaifGallery" component={CompetitorV3Film} width={1920} height={1080} fps={FPS} durationInFrames={PRICE_DURATION} defaultProps={{ ...forExplainer(tasamDarkConfig), sources: competitorSources, outputs: [], copy: "priceSaif" as const }} />
    <Composition id="TAWSAM-Competitor-PriceWatch-SaifGallery-Mobile" component={CompetitorV3Film} width={1080} height={1920} fps={FPS} durationInFrames={PRICE_DURATION} defaultProps={{ ...forExplainer(tasamDarkConfig), sources: competitorSources, outputs: [], copy: "priceSaif" as const }} />
    {/* same scene, another client: only the JSON changes (brand, sources, outputs, copy) */}
    <Composition id="IntelligenceScene-Example" component={IntelligenceFilm} width={1920} height={1080} fps={FPS} durationInFrames={DURATION} defaultProps={exampleClient as FilmConfig} />
  </>
);
