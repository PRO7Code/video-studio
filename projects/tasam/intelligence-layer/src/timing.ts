import { createContext, useContext } from "react";

/** Beat sheet (frames @ 30 fps). Visuals and the SFX cue sheet both read from it via TimingContext. */
export const FPS = 30;
export const DURATION = 360;

export type Timing = {
  duration: number;
  sourcesIn: number; // first source appears
  sourceStagger: number;
  labelsOut: number; // source labels fade
  pathsDraw: number; // light paths start drawing
  flowStart: number; // raw particles start travelling
  flowEnd: number;
  /** how much the source light paths fade after flowEnd (0..1) */
  pathsFade?: number;
  coreCharge: number; // core starts filling
  layerForm: number; // glass layer materialises
  layerImpact: number;
  layerTitle: number;
  scan: number;
  refineStart: number; // refined particles leave the layer
  cardsIn: number;
  cardStagger: number;
  /** decision cards with an `alert` show it first, then flip to the recommendation here */
  cardsFlip?: number;
  /** place card 0 on the right (Arabic reading order) */
  cardsRtl?: boolean;
  /** stack cards vertically (portrait / mobile) */
  cardsStack?: boolean;
  /** compress the world horizontally (portrait / mobile) */
  narrow?: boolean;
  /** layer-name windows [in, out]; default: from layerTitle until the end card */
  titleWindows?: [number, number][];
  /** layer folds away at [0] (out of the way of the data scenes) and re-forms with a second impact at [1] */
  layerRest?: [number, number];
  endStart: number; // camera pulls back, scene dims
  endTitle: number;
  endTagline: number;
};

/** scene 01: the 12 s teaser */
export const T: Timing = {
  duration: DURATION,
  sourcesIn: 8,
  sourceStagger: 7,
  labelsOut: 172,
  pathsDraw: 50,
  flowStart: 62,
  flowEnd: 250,
  coreCharge: 96,
  layerForm: 172,
  layerImpact: 182,
  layerTitle: 196,
  scan: 204,
  refineStart: 222,
  cardsIn: 232,
  cardStagger: 12,
  endStart: 296,
  endTitle: 310,
  endTagline: 324,
};

export const TimingContext = createContext<Timing>(T);
export const useTiming = () => useContext(TimingContext);
