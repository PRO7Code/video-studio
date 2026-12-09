/** Beat sheet of the 12 s scene (frames @ 30 fps). Visuals and the SFX cue sheet both read from here. */
export const FPS = 30;
export const DURATION = 360;

export const T = {
  sourcesIn: 8, // first source appears
  sourceStagger: 7,
  pathsDraw: 50, // light paths start drawing
  flowStart: 62, // raw particles start travelling
  flowEnd: 250,
  coreCharge: 96, // core starts filling
  layerForm: 172, // glass layer materialises
  layerImpact: 182,
  layerTitle: 196,
  scan: 204,
  refineStart: 222, // refined particles leave the layer
  cardsIn: 232,
  cardStagger: 12,
  endStart: 296, // camera pulls back, scene dims
  endTitle: 310,
  endTagline: 324,
} as const;
