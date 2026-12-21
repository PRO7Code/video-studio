/**
 * The full Al Saif film: TAWSAM «أفق الحسم» → through the mark into the decision room → «الراصد» (shootout, smoke,
 * slow 360° radar of real findings) → the TAWSAM explainer with real Al Saif numbers.
 */
import React from "react";
import { AbsoluteFill, Sequence, interpolate, useCurrentFrame } from "remotion";
import { RasidIntro, RASID_DURATION } from "./RasidIntro";
import { ExplainerFilm } from "./ExplainerFilm";
import { tasamDarkConfig, forExplainer } from "./config";
import { alsaifRealStory, forAlsaifReal } from "./alsaif";
import { EXPLAINER_DURATION } from "./story";

const XF = 20; // dissolve from the agent's title into the explainer
export const RASID_FULL_DURATION = RASID_DURATION + EXPLAINER_DURATION - XF;
const explainerProps = { ...forAlsaifReal(forExplainer(tasamDarkConfig)), story: alsaifRealStory };

export const RasidFull: React.FC = () => {
  const frame = useCurrentFrame();
  const at = RASID_DURATION - XF;
  return (
    <AbsoluteFill style={{ background: "#0B0C0F" }}>
      <Sequence from={at}>
        <AbsoluteFill style={{ opacity: interpolate(frame, [at, at + XF], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) }}>
          <ExplainerFilm {...explainerProps} />
        </AbsoluteFill>
      </Sequence>
      <Sequence durationInFrames={RASID_DURATION}>
        <AbsoluteFill style={{ opacity: interpolate(frame, [at, at + XF], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) }}>
          <RasidIntro transition="smoke" client="alsaif" ending="light" />
        </AbsoluteFill>
      </Sequence>
    </AbsoluteFill>
  );
};
export { explainerProps as alsaifRealExplainerProps };
