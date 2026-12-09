/** World layout shared by the 3D scene and the 2D overlays. Units ≈ metres. */
type V3 = [number, number, number];

export const CORE_TOP: V3 = [0, 0.55, 0];
export const LAYER_Y = 2.35;
export const LAYER_SIZE = { w: 7.2, d: 4.4, h: 0.14 };
export const CARD_Y = 4.05;
export const CARD_SIZE = { w: 2.05, h: 1.32 };

/** sources sit on an elliptical ring around the core, alternating heights; count-agnostic */
/** sources fan out in a U ("amphitheatre") around the core: outer ones forward and low, inner ones back and high,
 *  so no two overlap from the camera's point of view; count-agnostic */
export const sourcePosition = (i: number, n: number, narrow = false): V3 => {
  const u = n === 1 ? 0 : (i / (n - 1)) * 2 - 1; // -1 … 1
  const x = u * (narrow ? 3.9 : 6.1);
  const edge = Math.abs(u);
  return [x, 1.75 - edge * 1.35 + (i % 2) * 0.35, -3.6 + edge * 3.4];
};

export const cardPosition = (i: number, n: number, rtl = false, stack = false): V3 => {
  // portrait: cards stacked top → bottom in reading order, above the layer
  if (stack) return [0, CARD_Y + 0.35 + (n - 1 - i) * 1.55, 0.6];
  const spread = 2.45;
  const x = (i - (n - 1) / 2) * spread * (rtl ? -1 : 1);
  return [x, CARD_Y + Math.abs(i - (n - 1) / 2) * -0.12, 0.6 - Math.abs(i - (n - 1) / 2) * 0.35];
};
