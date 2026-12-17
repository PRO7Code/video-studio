import React, { useLayoutEffect, useRef, useState } from "react";
import { AbsoluteFill, delayRender, continueRender } from "remotion";
import { useBrand, withAlpha } from "../../../lib/brand";
import { arabic, latin, mono, fontsReady } from "../../../lib/theme";
import { Medallion } from "../../../lib/BrandAssets";
import { ease, springT } from "../../../lib/Kinetic";
import { CFG } from "../config";

export type Brand = ReturnType<typeof useBrand>;
/** layered depth: inner top highlight + contact shadow + soft brand-tinted key shadow */
export const depth = (b: Brand, lift = 1) =>
  `inset 0 1.5px 0 rgba(255,255,255,0.95), 0 ${2 * lift}px ${6 * lift}px ${withAlpha(b.colors.text, 0.07)}, 0 ${22 * lift}px ${54 * lift}px -${12 * lift}px ${withAlpha(b.colors.primary, 0.3)}`;

export type Sizes = Record<string, { w: number; h: number }>;
/**
 * Measures every [data-m="key"] element inside the returned container once the webfonts are loaded
 * (one delayRender for the whole set). Layout decisions use real text sizes instead of glyph estimates.
 */
export const useMeasureAll = (key: string) => {
  const ref = useRef<HTMLDivElement>(null);
  const [sizes, setSizes] = useState<Sizes | null>(null);
  const [handle] = useState(() => delayRender(`measure ${key}`));
  useLayoutEffect(() => {
    let live = true;
    const faces = [`500 82px "${latin}"`, `600 84px "${latin}"`, `700 84px "${latin}"`, `700 40px "${arabic}"`, `500 52px "${arabic}"`, `600 54px "${arabic}"`, `800 64px "${arabic}"`, `700 32px "${mono}"`];
    const f = typeof document !== "undefined" && document.fonts ? document.fonts : null;
    const go = () => {
      if (!live) return;
      const m: Sizes = {};
      ref.current?.querySelectorAll<HTMLElement>("[data-m]").forEach((el) => { m[el.dataset.m!] = { w: el.offsetWidth, h: el.offsetHeight }; });
      setSizes(m);
      continueRender(handle);
    };
    fontsReady.then(() => (f ? Promise.all(faces.map((x) => f.load(x).catch(() => []))).then(() => f.ready) : null))
      .then(() => new Promise((r) => requestAnimationFrame(() => r(null)))).then(go);
    return () => { if (live) { live = false; continueRender(handle); } };
  }, [handle]);
  return [ref, sizes] as const;
};

export const Backdrop: React.FC<{ t: number; focus: number }> = ({ t, focus }) => {
  const b = useBrand();
  const dx = Math.sin(t / 90) * 60, dy = Math.cos(t / 110) * 40;
  return (
    <AbsoluteFill style={{ backgroundColor: b.colors.background, overflow: "hidden" }}>
      <div style={{ position: "absolute", width: 1100, height: 1100, left: 380 + dx, top: -420 + dy, borderRadius: 999, background: `radial-gradient(circle, ${withAlpha(b.colors.primary, 0.2)}, transparent 62%)` }} />
      <div style={{ position: "absolute", width: 1000, height: 1000, left: -520 - dx, top: 1250 - dy, borderRadius: 999, background: `radial-gradient(circle, ${withAlpha(b.colors.secondary, 0.17)}, transparent 62%)` }} />
      <AbsoluteFill style={{ backgroundImage: `linear-gradient(${b.colors.line} 1px, transparent 1px), linear-gradient(90deg, ${b.colors.line} 1px, transparent 1px)`, backgroundSize: "72px 72px", backgroundPosition: `0 ${-t * 0.4}px`, opacity: 0.28 }} />
      <AbsoluteFill style={{ background: `linear-gradient(180deg, rgba(255,255,255,0.65) 0%, transparent 22%, transparent 80%, ${withAlpha(b.colors.primary, 0.06)} 100%)` }} />
      <AbsoluteFill style={{ background: `radial-gradient(ellipse 70% 45% at 50% 52%, transparent 40%, ${withAlpha(b.colors.text, 0.1 * focus)} 100%)` }} />
    </AbsoluteFill>
  );
};

/** STEP DECODE wordmark + episode number badge (series numbering, e.g. GR-002) */
export const Wordmark: React.FC<{ t: number; episodeId?: string | null }> = ({ t, episodeId }) => {
  const b = useBrand();
  const a = ease(t, 0, 10);
  const e = springT(t, 6, { damping: 14, stiffness: 200 });
  return (
    <div style={{ position: "absolute", top: 162, left: 0, right: 0, display: "flex", justifyContent: "center", opacity: a, transform: `translateY(${(1 - a) * -14}px)` }}>
      <div data-zone="wordmark" style={{ display: "flex", alignItems: "center", gap: 16, fontFamily: latin }}>
        <span style={{ fontWeight: 700, fontSize: 34, letterSpacing: 7, color: b.colors.primary }}>STEP</span>
        <span style={{ fontWeight: 700, fontSize: 34, letterSpacing: 7, color: b.colors.secondary, marginLeft: -4 }}>DECODE</span>
        {episodeId ? (
          <>
            <span style={{ width: 2, height: 30, background: withAlpha(b.colors.text, 0.18), borderRadius: 1 }} />
            <span style={{ fontFamily: mono, fontWeight: 700, fontSize: 28, letterSpacing: 2, color: b.colors.secondary, border: `2px solid ${withAlpha(b.colors.secondary, 0.55)}`, background: withAlpha(b.colors.secondary, 0.08),
              borderRadius: 10, padding: "4px 12px", opacity: Math.min(1, e * 1.4), transform: `scale(${0.8 + 0.2 * e})` }}>{episodeId}</span>
          </>
        ) : null}
      </div>
    </div>
  );
};

/** the one fixed character position (bottom-left, above TikTok's caption zone) */
export const CHAR_SLOT = { d: CFG.character.d, left: CFG.safe.left - 16, top: CFG.safe.bottom - CFG.character.d };
export const Character: React.FC<{ t: number; show: number }> = ({ t, show }) =>
  show > 0.01 ? (
    <div data-zone="character" style={{ position: "absolute", left: CHAR_SLOT.left, top: CHAR_SLOT.top, width: CHAR_SLOT.d, height: CHAR_SLOT.d, opacity: Math.min(1, show * 1.5), transform: `scale(${0.6 + 0.4 * show}) translateY(${(1 - show) * 30}px)`, transformOrigin: "0% 100%" }}>
      <Medallion diameter={CHAR_SLOT.d} float={Math.sin(t / 16) * 2.5} style={{ left: 0, top: 0 }} />
    </div>
  ) : null;

/** «سؤال تدريبي يحاكي اختبار STEP» — always on screen except under the countdown; moves under the wordmark when the rows need the bottom */
export const PracticeLabel: React.FC<{ text: string; top: boolean }> = ({ text, top }) => {
  const b = useBrand();
  return (
    <div style={{ position: "absolute", top: top ? 216 : CFG.safe.bottom - 4, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
      <span data-zone="label" style={{ fontFamily: arabic, fontWeight: 600, fontSize: top ? CFG.label.compactSize : CFG.label.size, color: b.colors.muted, direction: "rtl", lineHeight: 1.25 }}>{text}</span>
    </div>
  );
};
