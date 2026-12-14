import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { FilmConfig, Output } from "../config";
import { useTiming } from "../timing";
import { project, useCameraKeys } from "../camera";
import { CARD_SIZE, cardPosition } from "../layout";
import { prog, easeOut } from "../anim";
import { arabic, latin, mono, text } from "../fonts";

const BASE_PX = 200; // design pixels per world unit
const W = CARD_SIZE.w * BASE_PX, H = CARD_SIZE.h * BASE_PX;

type Colors = FilmConfig["brand"]["colors"];

const Header: React.FC<{ o: Output; c: Colors }> = ({ o, c }) => (
  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
    <div style={{ fontFamily: arabic, fontSize: 25, fontWeight: 500, color: c.text }}>{o.titleAr}</div>
    <div style={{ display: "flex", gap: 8, alignItems: "center", direction: "ltr" }}>
      {o.status === "concept" && (
        <div style={{ fontFamily: text, fontSize: 14, color: "#0B0C0F", background: c.insight, padding: "2px 12px 2px 16px", clipPath: "polygon(0 0,100% 0,100% 100%,8px 100%,0 calc(100% - 10px))" }}>{(o.kind === "decision" && o.badgeAr) || "تصوّر مستقبلي"}</div>
      )}
      <div style={{ fontFamily: mono, fontSize: 11, letterSpacing: 2.5, color: c.text, opacity: 0.5, textTransform: "uppercase" }}>{o.titleEn}</div>
    </div>
  </div>
);

const Body: React.FC<{ o: Output; t: number; c: Colors }> = ({ o, t, c }) => {
  if (o.kind === "kpi") {
    const v = (o.value * prog(t, 4, 40, easeOut)).toFixed(o.decimals);
    const pts = o.series.map((y, i) => `${(i / (o.series.length - 1)) * (W - 56)},${70 - y * 64}`).join(" ");
    const len = 900;
    return (
      <>
        <div style={{ display: "flex", alignItems: "baseline", gap: 10, marginTop: 6, direction: "ltr", justifyContent: "flex-end" }}>
          <span style={{ fontFamily: latin, fontWeight: 600, fontSize: 64, color: c.insight, letterSpacing: -1 }}>
            {o.prefix}
            {v}
            {o.suffix}
          </span>
        </div>
        <div style={{ fontFamily: text, fontSize: 16, color: c.text, opacity: 0.65, marginTop: -6 }}>{o.captionAr}</div>
        <svg width={W - 56} height={74} style={{ marginTop: 8, direction: "ltr" }}>
          <polyline points={pts} fill="none" stroke={c.insight} strokeWidth={2.5} strokeDasharray={len} strokeDashoffset={len * (1 - prog(t, 8, 46))} strokeLinejoin="round" strokeLinecap="round" />
        </svg>
      </>
    );
  }
  if (o.kind === "bars") {
    return (
      <>
        <div style={{ fontFamily: text, fontSize: 16, color: c.text, opacity: 0.65, marginTop: 6 }}>{o.captionAr}</div>
        <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", height: 150, marginTop: 12, direction: "ltr", padding: "0 6px" }}>
          {o.bars.map((b, i) => {
            const g = prog(t, 6 + i * 4, 36 + i * 4, easeOut);
            return (
              <div key={i} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6, width: 58 }}>
                <div
                  style={{
                    width: 34,
                    height: 120 * b.value * g,
                    borderRadius: 4,
                    background: b.highlight ? `linear-gradient(180deg, ${c.insight}, ${c.insight}55)` : `linear-gradient(180deg, ${c.text}55, ${c.text}12)`,
                    boxShadow: b.highlight ? `0 0 22px ${c.insight}66` : "none",
                  }}
                />
                <div style={{ fontFamily: b.highlight ? arabic : mono, fontSize: 13, color: b.highlight ? c.insight : c.text, opacity: b.highlight ? 1 : 0.5 }}>{b.label}</div>
              </div>
            );
          })}
        </div>
      </>
    );
  }
  const check = prog(t, 22, 40);
  return (
    <>
      <div style={{ display: "flex", gap: 14, alignItems: "center", marginTop: 20 }}>
        <svg width={44} height={44} style={{ flexShrink: 0 }}>
          <circle cx={22} cy={22} r={19} fill="none" stroke={c.insight} strokeWidth={2} strokeDasharray={120} strokeDashoffset={120 * (1 - prog(t, 6, 30))} />
          {(o.icon ?? "check") === "check" && <path d="M13 23 l6 6 l12 -13" fill="none" stroke={c.insight} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={30} strokeDashoffset={30 * (1 - check)} />}
          {o.icon === "alert" && (
            <g opacity={check}>
              <path d="M22 12 v13" stroke={c.insight} strokeWidth={3.2} strokeLinecap="round" />
              <circle cx={22} cy={31} r={2.2} fill={c.insight} />
            </g>
          )}
          {o.icon === "spark" && <path d="M22 31 v-17 M15 20 l7 -7 l7 7" fill="none" stroke={c.insight} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={40} strokeDashoffset={40 * (1 - check)} />}
        </svg>
        <div>
          <div style={{ fontFamily: text, fontSize: 24, fontWeight: 500, lineHeight: 1.35, color: c.text, opacity: prog(t, 10, 26) }}>{o.actionAr}</div>
          <div style={{ fontFamily: text, fontSize: 19, marginTop: 4, color: c.text === "#14161A" ? "#8A5A00" : c.insight, opacity: prog(t, 18, 34) }}>{o.detailAr}</div>
        </div>
      </div>
      <div style={{ marginTop: 18, height: 3, borderRadius: 2, background: `${c.text}18`, overflow: "hidden", direction: "ltr" }}>
        <div style={{ height: "100%", width: `${prog(t, 10, 44) * 100}%`, background: `linear-gradient(90deg, ${c.insight}22, ${c.insight})` }} />
      </div>
      {o.stampAr && (
        <div
          style={{
            position: "absolute",
            left: 22,
            bottom: 20,
            fontFamily: text,
            fontSize: 19,
            fontWeight: 600,
            color: "#0B0C0F",
            background: c.insight,
            padding: "5px 16px 5px 20px",
            clipPath: "polygon(0 0,100% 0,100% 100%,10px 100%,0 calc(100% - 12px))",
            opacity: prog(t, 46, 54),
            transform: `scale(${1.25 - 0.25 * prog(t, 46, 56, easeOut)})`,
            transformOrigin: "0% 100%",
          }}
        >
          ✓ {o.stampAr}
        </div>
      )}
    </>
  );
};

/** card content, mapped onto each 3D glass card with the shared projection */
export const InsightCards: React.FC<{ config: FilmConfig }> = ({ config }) => {
  const frame = useCurrentFrame();
  const T = useTiming();
  const camKeys = useCameraKeys();
  const { width, height } = useVideoConfig();
  const c = config.brand.colors;
  const light = config.brand.theme === "light";
  const n = config.outputs.length;
  const dim = 1 - prog(frame, T.endStart, T.endStart + 22);
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {config.outputs.map((o, i) => {
        const start = T.cardsIn + i * T.cardStagger;
        const appear = prog(frame, start + 6, start + 24, easeOut);
        if (appear <= 0) return null;
        const p = cardPosition(i, n, T.cardsRtl, T.cardsStack);
        const lift = (1 - prog(frame, start, start + 22, easeOut)) * 0.5;
        const pr = project([p[0], p[1] - lift, p[2]], frame, width, height, camKeys);
        const k = pr.scale / BASE_PX;
        // early warning first, then a quick flip to the recommendation
        const flipAt = o.kind === "decision" && o.alert && T.cardsFlip !== undefined ? T.cardsFlip + i * T.cardStagger : undefined;
        const f = flipAt === undefined ? 1 : prog(frame, flipAt, flipAt + 12);
        const warnPhase = flipAt !== undefined && f < 0.5;
        const shown: Output = warnPhase && o.kind === "decision" && o.alert ? { ...o, ...o.alert, icon: "alert", stampAr: undefined } : o;
        const swap = flipAt === undefined ? 1 : f < 0.5 ? 1 - 2 * f : 2 * f - 1;
        const tLocal = flipAt !== undefined && !warnPhase ? frame - flipAt - 6 : frame - start - 6;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: pr.x - W / 2,
              top: pr.y - H / 2,
              width: W,
              height: H,
              transform: `scale(${k})`,
              transformOrigin: "50% 50%",
              opacity: appear * dim,
              boxSizing: "border-box",
              padding: "20px 28px",
              direction: "rtl",
              borderRadius: 10,
              background: light ? "linear-gradient(160deg, rgba(255,255,255,0.82), rgba(255,255,255,0.55))" : "linear-gradient(160deg, rgba(255,255,255,0.07), rgba(8,14,26,0.42))",
              backdropFilter: "blur(14px) saturate(1.2)",
              boxShadow: light ? "0 18px 40px rgba(20,22,26,0.12), inset 0 1px 0 rgba(255,255,255,0.9)" : "inset 0 1px 0 rgba(255,255,255,0.14)",
              filter: `blur(${interpolate(appear, [0, 1], [8, 0])}px)`,
              borderTop: warnPhase ? "3px solid #C8473D" : flipAt !== undefined ? `3px solid ${c.insight}` : undefined,
            }}
          >
            <div style={{ opacity: swap }}>
              <Header o={shown} c={c} />
              <Body o={shown} t={tLocal} c={c} />
            </div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};
