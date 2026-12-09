import React from "react";
import { Html5Audio, Sequence, staticFile } from "remotion";
import { FilmConfig } from "./config";
import { T, DURATION } from "./timing";

export type Cue = { at: number; file: string; volume: number; frames: number };

/** cue sheet built from the same beat sheet as the visuals, so sound and picture can't drift apart */
export const buildCues = (config: FilmConfig): Cue[] => {
  const cues: Cue[] = [{ at: 0, file: "bed", volume: 0.5, frames: DURATION }];
  config.sources.forEach((_, i) => cues.push({ at: T.sourcesIn + i * T.sourceStagger + 3, file: `chime${(i % 6) + 1}`, volume: 0.16, frames: 66 }));
  cues.push({ at: T.flowStart, file: "data", volume: 0.12, frames: 195 });
  cues.push({ at: T.layerImpact - 120, file: "riser", volume: 0.3, frames: 120 });
  cues.push({ at: T.layerImpact - 30, file: "swell", volume: 0.32, frames: 30 });
  cues.push({ at: T.layerImpact, file: "impact", volume: 0.62, frames: 90 });
  cues.push({ at: T.scan, file: "scan", volume: 0.26, frames: 33 });
  config.outputs.forEach((_, i) => cues.push({ at: T.cardsIn + i * T.cardStagger + 6, file: "tick", volume: 0.3, frames: 15 }));
  cues.push({ at: T.endTitle, file: "endhit", volume: 0.62, frames: DURATION - T.endTitle });
  return cues.filter((c) => c.at >= 0 && c.at < DURATION);
};

export const Sound: React.FC<{ config: FilmConfig }> = ({ config }) => {
  if (!config.sound) return null;
  return (
    <>
      {buildCues(config).map((c, i) => (
        <Sequence key={i} from={c.at} durationInFrames={Math.min(c.frames, DURATION - c.at)} layout="none" name={`sfx:${c.file}`}>
          <Html5Audio src={staticFile(`sfx/${c.file}.wav`)} volume={c.volume} />
        </Sequence>
      ))}
    </>
  );
};
