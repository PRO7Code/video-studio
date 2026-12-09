# TAWSAM: Intelligence Layer (scene 01, 12 s)

A cinematic 3D scene built with **Remotion + Three.js + React Three Fiber** (`@remotion/three`). There is no video footage, no stock images and no paid AI generation. Everything is built in code: geometry, light, particles, typography and sound.

| Time | Beat |
|---|---|
| 0–2 s | The data sources appear as glass solids in 3D space (sales, competitors, ads, web, operations, API) |
| 2–6 s | Glowing paths draw themselves; data particles travel and gather in the central glass structure, which fills with light |
| 6–7.5 s | The glass layer **TAWSAM Intelligence Layer** forms above the structure (impact + scan) |
| 7.5–10 s | Refined data rises from the layer to three glass cards: KPIs, analytics, executive decisions |
| 10–12 s | The camera pulls back; closing: **TAWSAM** / «طبقة الذكاء فوق أعمالك.» |

## TAWSAM identity
- Logo: `public/brand/tawsam-h2.svg` is the original, copied unchanged from `PRO7Code/Tawsam-edu`. `tawsam-h2-on-void.svg` is the same file with colours swapped for the dark background (awaiting approval).
- Colours: Tawsam tokens. The film uses the paper theme (paper #F3F3EF · ink #14161A · amber #E2A21D as the single accent), at the client's request for a light look. The void theme stays available.
- On paper, the logo appears as-is (`tawsam-h2.svg`). The dark variant is only needed for the void theme.
- Fonts: Readex Pro (display) · IBM Plex Sans Arabic (text) · IBM Plex Mono.

## Commands
```bash
npm ci
npm run dev                         # Remotion Studio (TaSamIntelligence = light · TaSamIntelligence-Dark = dark)
npx remotion still TaSamIntelligence out/f200.jpg --frame=200 --gl=swangle
npx remotion render TaSamIntelligence out/tawsam-scene01-v2.mp4 --gl=swangle --codec=h264 --crf=16 --audio-bitrate=320k
npm run sfx                         # regenerate the sound effects (python3 + numpy)
```
`--gl=swangle` is for CPU-only machines (cloud containers). On a machine with a GPU, `angle` (the default in remotion.config.ts) is faster.

## Customising for any client (no code changes)
Everything lives in one `FilmConfig` object (`src/config.ts`), or in a JSON file:
```bash
npx remotion render IntelligenceScene-Example out/client.mp4 --props=configs/example-client.json --gl=swangle
```
- `brand.theme`: `"light"` (paper, the default for TAWSAM) or `"dark"` (void). On paper, glows switch from additive light to soft tints, and contact shadows are added.
- `brand.name / layerName / taglineAr`: the copy.
- `brand.logo`: a path under `public/` (e.g. `brand/logo.svg`). It replaces the wordmark on the end card.
- `brand.colors`: background · raw (raw data, cool) · primary (glass edges) · insight (refined insight, warm) · text.
- `sources[]`: any number of sources; the U-shaped layout adapts by itself. Each one has an Arabic/English label and a shape (`octahedron | icosahedron | torus | dodecahedron | box | knot`).
- `outputs[]`: insight cards of type `kpi | bars | decision`. **`status: "concept"` shows a «تصوّر مستقبلي» badge.** Change it to `live` only for functions that actually exist.
- `showConceptNote`: the «تصوّر توضيحي — الأرقام افتراضية» caption. Keep it on until every number on screen is real and approved.

## Structure (reusable components)
- `src/three/`: `Stage` (procedural lighting and reflections via Lightformers, no HDR files) · `DataSourceNode` · `Streams` (`LightPath`, `ParticleFlow`) · `Core` · `Layer` · `InsightCard` · `Glass` (transmission glass + thin-panel glass).
- `src/overlays/`: HTML typography tied to the 3D objects through `camera.ts` (one camera path drives both 3D and 2D, so Arabic text stays crisp and locked to its object).
- `src/timing.ts`: one beat sheet that drives the visuals **and** the sound cue sheet (`src/Sound.tsx`).
- Remotion rule: every animation is driven by `useCurrentFrame()`. No `useFrame`, no autonomous animation.

## Sound
`tools/make_sfx.py` generates everything with numpy: an ambient bed (D minor), glass chimes for the sources, a riser, data shimmer, a reverse swell, an impact as the layer forms, a scan, UI ticks and a closing hit. The sounds are synthesized, not recorded.
