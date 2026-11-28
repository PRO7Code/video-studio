import React from "react";
import { Img, getStaticFiles, staticFile } from "remotion";
import { useBrand, withAlpha } from "./brand";
import type { IconKind } from "./brandResolve";

/**
 * Brand media (character, logo, icons) from brand.json `assets`. Media is git-ignored, so every asset is optional:
 * a missing file falls back (built-in icon / nothing) instead of failing the render.
 */
let staticNames: Set<string> | null = null;
const present = (p?: string | null) => {
  if (!p) return false;
  if (!staticNames) {
    try { staticNames = new Set(getStaticFiles().map((f) => f.name)); } catch { staticNames = new Set(); }
  }
  return staticNames.size === 0 ? true : staticNames.has(p); // list unavailable → trust the path
};
export const useBrandAsset = (p?: string | null) => (p && present(p) ? staticFile(p) : null);

export const useBrandMedia = () => {
  const b = useBrand();
  const a = b.assets;
  const ch = a?.character;
  const character = ch && present(ch.src) && ch.size ? { src: staticFile(ch.src), size: ch.size, circle: ch.circle ?? null } : null;
  return { draft: a?.status !== "final", character, logo: useBrandAsset(a?.logo), mark: useBrandAsset(a?.mark) };
};

const SEMANTIC = { correct: "#1FAA59", wrong: "#E23B3B" };
const FallbackIcon: React.FC<{ kind: IconKind; size: number }> = ({ kind, size }) => {
  const b = useBrand();
  const s = { width: size, height: size, display: "block" } as const;
  switch (kind) {
    case "correct":
    case "wrong":
      return (
        <svg viewBox="0 0 48 48" style={s}>
          <circle cx={24} cy={24} r={22} fill={SEMANTIC[kind]} />
          {kind === "correct"
            ? <path d="M13 25l7 7 15-16" fill="none" stroke="#fff" strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />
            : <path d="M16 16l16 16M32 16L16 32" stroke="#fff" strokeWidth={5} strokeLinecap="round" />}
        </svg>
      );
    case "question":
      return <svg viewBox="0 0 48 48" style={s}><path d="M15 17a9 9 0 1 1 13 8c-3 1.6-4 3-4 6v1" fill="none" stroke={b.colors.secondary} strokeWidth={6} strokeLinecap="round" /><circle cx={24} cy={41} r={3.6} fill={b.colors.secondary} /></svg>;
    case "tip":
      return <svg viewBox="0 0 48 48" style={s}><circle cx={22} cy={26} r={18} fill="none" stroke={b.colors.text} strokeWidth={4} /><circle cx={22} cy={26} r={10} fill="none" stroke={b.colors.primary} strokeWidth={4} /><circle cx={22} cy={26} r={3.5} fill={b.colors.text} /><path d="M22 26L40 8M34 6h7v7" fill="none" stroke={b.colors.secondary} strokeWidth={4} strokeLinecap="round" /></svg>;
    case "info":
      return <svg viewBox="0 0 48 48" style={s}><path d="M24 5a13 13 0 0 0-7 24c1.6 1.2 2 2.5 2 4h10c0-1.5.4-2.8 2-4A13 13 0 0 0 24 5z" fill="none" stroke={b.colors.secondary} strokeWidth={4} strokeLinejoin="round" /><path d="M18 38h12M20 43h8" stroke={b.colors.text} strokeWidth={4} strokeLinecap="round" /></svg>;
    case "explain":
      return <svg viewBox="0 0 48 48" style={s}><rect x={4} y={7} width={40} height={27} rx={4} fill="none" stroke={b.colors.primary} strokeWidth={4} /><path d="M20 14l10 6.5L20 27z" fill={b.colors.primary} /><path d="M18 42h12M24 34v8" stroke={b.colors.primary} strokeWidth={4} strokeLinecap="round" /></svg>;
  }
};

/** content-type icon: question · correct · wrong · tip · info · explain (brand art when present, built-in otherwise) */
export const BrandIcon: React.FC<{ kind: IconKind; size: number; style?: React.CSSProperties }> = ({ kind, size, style }) => {
  const b = useBrand();
  const src = useBrandAsset(b.assets?.icons?.[kind]);
  return (
    <span style={{ display: "inline-flex", width: size, height: size, alignItems: "center", justifyContent: "center", flex: `0 0 ${size}px`, ...style }}>
      {src ? <Img src={src} style={{ maxWidth: "100%", maxHeight: "100%", objectFit: "contain" }} /> : <FallbackIcon kind={kind} size={size} />}
    </span>
  );
};

/**
 * Brand character in its medallion (navy disc · white ring · orange arc, as on the brand board). The cut-out's own
 * circle (assets.character.circle) is mapped onto the disc, so the edge where the board's circle cut the body is hidden
 * under the ring. Without a circle (a final full cut-out) the bust stands free with a faded base. `diameter` in px.
 * Renders nothing when the brand has no character.
 */
export const Medallion: React.FC<{ diameter: number; style?: React.CSSProperties; float?: number; ring?: number }> = ({ diameter: D, style, float = 0, ring }) => {
  const b = useBrand();
  const { character } = useBrandMedia();
  if (!character) return null;
  const [w, h] = character.size;
  if (!character.circle) {
    // final full cut-out (no medallion circle): free-standing bust, base fades into the scene
    return (
      <div style={{ position: "absolute", width: D, height: D, ...style }}>
        <Img src={character.src} style={{ position: "absolute", left: 0, bottom: 0, width: D, height: D, objectFit: "contain", objectPosition: "50% 100%", transform: `translateY(${float}px)`,
          WebkitMaskImage: "linear-gradient(to top, transparent 0%, black 16%)", maskImage: "linear-gradient(to top, transparent 0%, black 16%)",
          filter: `drop-shadow(0 ${D * 0.03}px ${D * 0.05}px ${withAlpha(b.colors.text, 0.25)})` }} />
      </div>
    );
  }
  const [cx, cy, r] = character.circle;
  const k = D / 2 / r;
  const rw = ring ?? Math.max(3, D * 0.022);
  return (
    <div style={{ position: "absolute", width: D, height: D, ...style }}>
      <div style={{ position: "absolute", inset: 0, borderRadius: "50%", overflow: "hidden", transform: `translateY(${float}px)`,
        background: `radial-gradient(circle at 38% 30%, ${b.colors.primary} 0%, ${b.colors.text} 62%, ${withAlpha(b.colors.text, 1)} 100%)`,
        boxShadow: `0 ${D * 0.05}px ${D * 0.12}px -${D * 0.03}px ${withAlpha(b.colors.text, 0.45)}` }}>
        <div style={{ position: "absolute", inset: 0, background: `radial-gradient(circle at 70% 18%, ${withAlpha("#FFFFFF", 0.18)}, transparent 45%)` }} />
        <Img src={character.src} style={{ position: "absolute", width: w * k, height: h * k, left: D / 2 - cx * k, top: D / 2 - cy * k, maxWidth: "none" }} />
      </div>
      <svg width={D} height={D} viewBox={`0 0 ${D} ${D}`} style={{ position: "absolute", inset: 0, overflow: "visible", transform: `translateY(${float}px)` }}>
        <circle cx={D / 2} cy={D / 2} r={D / 2 - rw / 2} fill="none" stroke="#FFFFFF" strokeWidth={rw} />
        <circle cx={D / 2} cy={D / 2} r={D / 2 + rw * 0.9} fill="none" stroke={b.colors.secondary} strokeWidth={rw * 1.3} strokeLinecap="round"
          strokeDasharray={`${Math.PI * D * 0.22} ${Math.PI * D * 2}`} transform={`rotate(70 ${D / 2} ${D / 2})`} />
      </svg>
    </div>
  );
};
