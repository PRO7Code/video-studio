import React from "react";
import { Html5Audio, Sequence, staticFile, useVideoConfig } from "remotion";
import type { Cue } from "../../../lib/SfxTrack";
import { musicDuck } from "../../../lib/audio";
import { ease, BASE_FPS } from "../../../lib/Kinetic";
import type { Phase } from "../../stepDecodeTiming";
import { stepCues } from "../../stepDecodeEvents";
import { formulaChips, segmentStart } from "../../StepDecode";
import type { V54Props } from "../model";
import type { Ev } from "./QuestionCard";

/** SFX on the 30-fps timebase → real frames; ducked ≈ −10 dB while a voice line plays */
const ScaledSfx: React.FC<{ cues: Cue[]; speech: { from: number; to: number }[] }> = ({ cues, speech }) => {
  const { fps } = useVideoConfig();
  const duck = (tBase: number) => {
    let g = 1;
    for (const w of speech) g = Math.min(g, 1 - 0.68 * Math.min(ease(tBase, w.from - 10, w.from - 2), 1 - ease(tBase, w.to, w.to + 8)));
    return g;
  };
  return (
    <>
      {cues.map((c, i) => {
        const from = Math.round((c.at * fps) / BASE_FPS);
        return (
          <Sequence key={i} from={from} durationInFrames={Math.round(2.5 * fps)} layout="none" name={`sfx:${c.file}`}>
            <Html5Audio src={staticFile(`sfx/${c.file}.wav`)} volume={(f) => c.volume * duck(((from + f) * BASE_FPS) / fps)} />
          </Sequence>
        );
      })}
    </>
  );
};

/** voice segments + music bed (ducked under speech) + the STEP DECODE sound kit, all from the same event frames as the picture */
export const SoundTrack: React.FC<{ p: V54Props; ph: Phase[]; ev: Ev; total: number; outroFrom: number }> = ({ p, ph, ev, total, outroFrom }) => {
  const { fps } = useVideoConfig();
  const toReal = (x: number) => Math.round((x * fps) / BASE_FPS);
  const segs = p.voiceover?.segments ?? [];
  return (
    <>
      {p.voiceover?.src ? <Html5Audio src={staticFile(p.voiceover.src)} volume={p.voiceover.volume ?? 1} /> : null}
      {segs.map((sg, i) => (
        <Sequence key={`vo${i}`} from={toReal(segmentStart(ph, sg, p.perOption))} durationInFrames={toReal(sg.frames + 6)} layout="none" name={`vo:${sg.phase}${sg.option ?? ""}`}>
          <Html5Audio src={staticFile(sg.src)} volume={p.voiceover?.volume ?? 1} />
        </Sequence>
      ))}
      {p.music ? (
        <Html5Audio src={staticFile(p.music.src)} volume={(f) => musicDuck({ base: p.music?.volume ?? 0.5, total,
          ducks: p.voiceover?.ducks ?? [
            ...segs.map((sg) => { const a = segmentStart(ph, sg, p.perOption); return { from: a - 16, to: a + sg.frames + 6, level: 0.25 }; }),
            ...(p.voiceover?.src ? [{ from: 0, to: total, level: 0.35 }] : []),
          ] })((f * BASE_FPS) / fps)} />
      ) : null}
      {p.sfx === false ? null : (
        <ScaledSfx
          cues={stepCues(ev, outroFrom, formulaChips(p.rule.pattern).map((c, i) => (c === "+" || c === "→" ? -1 : i)).filter((i) => i >= 0), p.sfxVolume ?? 1)}
          speech={segs.map((sg) => { const a = segmentStart(ph, sg, p.perOption); return { from: a, to: a + sg.frames }; })}
        />
      )}
    </>
  );
};
