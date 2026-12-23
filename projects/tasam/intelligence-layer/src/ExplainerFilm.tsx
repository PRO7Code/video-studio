import { ClientOpen } from "./overlays/ClientMark";
import React from "react";
import { AbsoluteFill, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import "./fonts";
import { FilmConfig } from "./config";
import { E, E_PORTRAIT, EXPLAINER_CAMERA, EXPLAINER_CAMERA_PORTRAIT, Story, tawsamStory } from "./story";
import { TimingContext } from "./timing";
import { CameraContext } from "./camera";
import { Scene3D } from "./three/Scene3D";
import { EventTimeline } from "./three/EventTimeline";
import { KnowledgeGraph } from "./three/KnowledgeGraph";
import { SourceLabels } from "./overlays/Labels";
import { LayerTitle } from "./overlays/LayerTitle";
import { InsightCards } from "./overlays/Cards";
import { EndCard } from "./overlays/EndCard";
import { ConceptNote, Finish } from "./overlays/Finish";
import { Captions } from "./overlays/Captions";
import { EventLabels, GraphLabels } from "./overlays/StoryLabels";
import { CompetitorFile } from "./overlays/CompetitorFile";
import { SystemsNote } from "./overlays/SystemsNote";
import { FaultLabel } from "./overlays/FaultLabel";
import { FaultLink } from "./three/FaultLink";
import { Cue, Sound } from "./Sound";

export type ExplainerProps = FilmConfig & { story: Story };

/** the piano chimes are replaced by the radar-sonar pulse (user pick, scripts/make-sonar-sfx.py) */
const SONAR: Record<string, string> = Object.fromEntries([1, 2, 3, 4, 5, 6].map((i) => [`chime${i}`, `sonar${i}-soft`]));

/** softer background for headphones: less sub-bass in the bed and the hits (scripts/make-soft-bed.sh) */
const SOFT: Record<string, string> = { ...SONAR, impact: "impact-soft", endhit: "endhit-soft" };

/** extra sound cues for the explainer chapters (timeline events, graph build, pattern found) */
const storyCues = (story: Story): Cue[] => [
  ...story.events.map((_, i) => ({ at: E.timelineIn + i * E.eventStagger + 2, file: `chime${(i % 6) + 1}`, volume: 0.14, frames: 66 })),
  // the incident flickers in, and is fixed at the end
  ...[0, 26, 52].map((d) => ({ at: E.faultIn + 24 + d, file: "tick", volume: 0.3, frames: 15 })),
  { at: E.faultIn + 30, file: "scan", volume: 0.14, frames: 33 },
  { at: E.graphStart, file: "data", volume: 0.1, frames: 195 },
  // competitor file fills up, one tick per stored row
  ...(story.dossier?.rows ?? []).map((_, i) => ({ at: E.fileIn + 18 + i * 14, file: "tick", volume: 0.16, frames: 15 })),
  { at: E.graphStart + 120, file: "data", volume: 0.08, frames: 120 },
  // the layer re-forms over the knowledge base: second, softer impact
  ...(E.layerRest ? [{ at: E.layerRest[1] - 30, file: "swell", volume: 0.22, frames: 30 }, { at: E.layerRest[1] + 10, file: "impact", volume: 0.4, frames: 90 }] : []),
  { at: E.patternStart, file: "scan", volume: 0.24, frames: 33 },
  { at: E.patternCallout, file: "tick", volume: 0.3, frames: 15 },
  // the decision is taken: stamp hit on the third card
  ...[0, 1, 2].map((i) => ({ at: E.cardsIn + i * E.cardStagger + 8, file: "tick", volume: 0.26, frames: 15 })),
  { at: E.cardsFlip + 2 * E.cardStagger + 10, file: "impact", volume: 0.32, frames: 60 },
  ...[0, 1, 2].map((i) => ({ at: E.cardsFlip + i * E.cardStagger + 10, file: "tick", volume: 0.3, frames: 15 })),
];

/**
 * "How TAWSAM works" — one continuous 46 s shot:
 * scattered signals → continuous monitoring (dated events) → knowledge base → analysis (pattern) →
 * recommendations & decisions → TAWSAM. Reuses every scene-01 component through Timing/Camera contexts.
 */
export const ExplainerFilm: React.FC<ExplainerProps> = (props) => {
  const { story, ...config } = props;
  const { width, height } = useVideoConfig();
  const c = config.brand.colors;
  const cues = storyCues(story);
  const portrait = height > width;
  const timing = portrait ? E_PORTRAIT : E;
  const keys = portrait ? EXPLAINER_CAMERA_PORTRAIT : EXPLAINER_CAMERA;
  return (
    <TimingContext.Provider value={timing}>
      <CameraContext.Provider value={keys}>
        <AbsoluteFill style={{ backgroundColor: c.background }}>
          <ThreeCanvas width={width} height={height} dpr={1} gl={{ antialias: true, powerPreference: "high-performance" }}>
            <TimingContext.Provider value={timing}>
              <CameraContext.Provider value={keys}>
                <Scene3D
                  config={config}
                  renderExtras={(dim) => (
                    <>
                      <EventTimeline story={story} ink={c.primary} accent={c.insight} raw={c.raw} dim={dim} />
                      <KnowledgeGraph story={story} ink={c.primary} raw={c.raw} accent={c.insight} dim={dim} />
                      <FaultLink n={config.sources.length} accent={c.insight} dim={dim} />
                    </>
                  )}
                />
              </CameraContext.Provider>
            </TimingContext.Provider>
          </ThreeCanvas>
          <SourceLabels config={config} />
          <EventLabels config={config} story={story} />
          <GraphLabels config={config} story={story} />
          <CompetitorFile config={config} story={story} />
          <LayerTitle config={config} />
          <SystemsNote config={config} />
          <FaultLabel config={config} />
          <InsightCards config={config} />
          <Captions config={config} story={story} />
          <EndCard config={config} />
          <ClientOpen config={config} />
          <Finish light={config.brand.theme === "light"} background={c.background} />
          <ConceptNote config={config} />
          <Sound config={config} extra={cues} bed="bed-soft" mute={["tick", "scan", "data"]} swap={SOFT} />
        </AbsoluteFill>
      </CameraContext.Provider>
    </TimingContext.Provider>
  );
};

export { tawsamStory };
