# Decisions & research log (moved here from chat, 2026-11-13/14)

## Anan Thursday reel (delivered)
- 39 s, 1080×1920, 30 fps. Story: ideas → discussion → technical project; agent shown as "in development".
- Hook replaced at the client's request (original hook: a student adjusting her seat → rejected). New hook: student
  presenting at the screen (hall-pan 1.0–3.1 s), text moved to the bottom so presenter and screen stay visible.
- No subtitles: Whisper medium produced only low-confidence hallucinations (e.g. repeated "راتب ثانية").
- Music: original procedural bed (tools/compose_music.py), 120 BPM, cuts on beats. SFX: procedural kit, cue sheet
  on exact frames; whoosh peak mid-transition (cue = transition start − 6 frames). Mix ≈ −18.3 LUFS, peak −1.3 dBFS.
- earshot check of the synthesized whoosh: p_real 0.15 ("likely code-synthesized") → real recordings preferred.
- Real SFX via Openverse failed: Freesound CDN returns 403 to automated downloads; Wikimedia hits are pronunciations.

## Video AI tools (verified from official docs, 2026-11-14)
- Runway Aleph 2.0 (`aleph2`, /v1/video_to_video): $0.28/s, input 2–30 s ≤30 fps, keeps input resolution ≤1080p,
  $10 minimum credit. 9:16 not confirmed.
- Luma Modify (ray-2 / ray-flash-2): ~$1.75 / $0.60 per 5 s 720p (legacy docs), ≤10 s / 15 s, needs public URL.
- fal Wan VACE 14B: $0.08/s 720p. Background removal on fal: prices conflict ($0.004–0.14/s).
- Higgsfield: API (key, USD balance, $5 min, /estimate) is the cloud path; MCP/CLI need browser sign-in and a paid
  web plan. 3-day trial reported: ~100 MCP-only credits, card required, auto-renews to Plus — cancel in time.
  Details: .claude/skills/professional-video-director/references/higgsfield.md
- HyperFrames (HeyGen): Apache-2.0 HTML→MP4, candidate alternative renderer.

## Client rules
Arabic replies · approval before any cost, upload, push, account/env change or big download · never change a
delivered video · 5 s test before full production · no unverified claims or invented people/speech.

## Phase 2 (core + brands) — 2026-11-14
- Proof of no loss: `projects/anan/thursday-reel` re-rendered from the repo is byte-identical to the delivered
  `anan-thursday-reel.mp4` (same file SHA-256, same decoded video/audio MD5, SSIM 1.0).
- Reusable parts of the Anan reel extracted into core (Chapters, HighlightBox, FlowDiagram, musicDuck, SFX cue rules);
  the Anan project itself is left untouched (frozen delivered code).
- Brand system: brands/<id>/brand.json; only `anan` has values (as used in the delivered reel). Others are
  "needs-input" until the owner provides colours, logo and tone.

## Phase 2 hardening + first template — 2026-11-14
- Brand registry is generated from brands/*/brand.json by scripts/brands.mjs (validation: id/folder, colour format,
  allowed keys, bundled fonts, "ready" needs core colours). Colour key `ink` renamed to `background`.
- All hard-coded colours removed from shared components (scrim/surface/ink derived from the brand).
- musicDuck rewritten without Remotion's interpolate: short ranges, zero-length/reversed ranges, overlaps (deepest
  level wins) and compositions shorter than the fade no longer throw.
- LEF brand set to draft: #0066CC primary, #FF6600 secondary/accent, #F8FAFC background (owner-provided, may change).
- STEP DECODE template (StepDecode composition) driven by episode JSON; sample is a studio-written practice question,
  labelled as such until the teacher reviews it.

## STEP DECODE v2 — 2026-11-14
- Owner direction: hook «درست STEP ولسه تغلط في هالأسئلة؟», bigger type, 3 s countdown, sequential elimination with
  reasons, clue (would + base verb) → rule (If + past simple → would + base verb) → meaning (hypothetical), two-line CTA,
  20–30 s, practice-question label, no score promises.
- Voice: the Piper ar_JO-kareem voice is MIT-engine but its dataset licence could not be verified → not "approved".
  v1 (with that voice) is kept as an internal draft only; v2 is text-only with an original music bed.
- Sounds: uisfx "soft" pack (audio CC0) for UI moments; soft whooshes for the two big moves.
- Measured sync (SFX-only render, onset detection): 15 UI cues within 0–5 ms of their frames; whooshes start on
  their frame and peak +0.38 s (mid-move).
- Delivery loudness: tools/audio/master.sh → -15.9 LUFS, video stream unchanged.

## STEP DECODE v3 premium motion — 2026-11-14
- Evolved the same template (no rebuild): 30-f timebase + `fps: 60`; KineticText (per-word kinetic, *emphasis* / ^marker^);
  layered depth shadows, drifting light, spotlight during the countdown; calculated motion blur from spring velocity;
  question built word-by-word; staggered options with overshoot; segmented countdown; shake/strike/reason eliminations;
  reveal shockwave + sparks + check draw + blank flip; staged analysis with formula chips; CTA + brand links.
- Pace: 27.2 s (was 28.5 s), hook 1.8 s, 1.6 s per elimination, 7 s analysis.
- Sound: template-owned kit from the preferred identity (A warm + B reveal); tension layers on the D bed (--bed-tension).
- Measured: 19/22 SFX within one 60-fps frame of their beat (others: frame-0 artefact, two slow-attack whooshes by design);
  earshot launch-grade 18/20 (minor: little air after the hiss fix, wide stereo). No voice merged (Arabic slots documented).

## STEP DECODE v3.1 — final review fixes (2026-11-14)
- Delivery check: the source renders are 1080×1920 @ 60 fps (ffprobe: 1752 frames, 29.2 s); the 512×910 @ 30 fps file the
  owner received was the chat app's inline preview. Deliveries are now sent as attachments + ffprobe report + SHA-256.
- Export quality raised: CRF 10, x264 slow (≈3.4 Mbps — flat graphics compress well; visually near-lossless).
- Elimination reasons: 40 px bold chips with filled ✕, full contrast (no longer inherit the struck card's dimming),
  newest reason emphasised, earlier ones settle; mixed Arabic/English order verified at full resolution.
- Analysis: 9 s (was 7 s), steps weighted by reading load (ruleLoadOf), card grows step by step; other scenes unchanged.
- Identity D adopted; SFX and music independently controllable (sfxVolume, music.volume, stems).
- Sync: 19/19 point sounds within one 60-fps frame (max 5.8 ms).

## STEP DECODE v4 — GR-001 (2026-11-28)
- Layout: bigger options (70 px), question card compacts to 86 % during the analysis so the Arabic explanation grows
  (clue 48 px, title 58 px, meaning 46 px, labels 34 px); listen badge fills the space under the card while English is read.
- Episode badge (`episodeId`) next to the wordmark.
- Pace: 1.33 s per elimination (was 1.6 s); countdown-to-reveal 4.4 s (was 5.2 s).
- Sound: think-riser, rising strikes, pre-reveal roll + silence, reveal shimmer (all original, step_kit.py).
- English: clearer chain (presence +2.5 dB, gentler denoise, light compression), speed 0.9; words timed from the audio;
  answer read moved 1 s after the reveal and ducking deepened after a test showed the line masked by the reveal sounds
  (Whisper heard a hallucination). Final file: question/answer read exactly, word confidence mean 0.95 / 0.98.
- Measured: launch-grade 19/20 (minor: mids slightly high from the voice presence boost); 1080×1920 @ 60 fps, 31.6 s.

## 2026-11-28 — LEF.one brand layer (branch studio/lef-brand-character, not merged)
- The LEF.one board is the official visual reference; its colours replace the provisional LEF colours
  (navy #0B2D6B type, blue #0E74FF UI, orange #FF8A00 highlight, #F4F7FB background).
- Character, logo, app mark and six content icons cut from the board as DRAFTS (git-ignored) with tools/brand_kit;
  not final until the brand supplies separated files. New `assets` block in brand.json, validated by scripts/brands.mjs.
- StepDecode: character in the hook, small bottom-left during the analysis only, back with the logo in the outro; never
  over question/options. Icons by content: question, wrong, correct, tip/explain/info. Missing media → built-in fallbacks.

## 2026-11-29 — STEP DECODE season 01 (branch studio/step-decode-season-01, not merged)
- Six practice episodes (GR-002, GR-003, RD-001, RD-002, VC-001, LS-001), content in episodes/*.json, shared settings in series/season-01.
- Template additions are optional props only: reading passage + evidence, vocabulary target + prompt, listening dialogue with
  speaker labels + key-line replay. Card/rows/analysis now use measured heights; GR-001 stills verified pixel-identical to v5.
- Long cards: compact option rows, timer moves into the card header, practice label moves under the wordmark when the rows reach it.
- Audio: Kokoro voices (af_heart, am_michael) — TEST ONLY pending licence review; previews only.

## 2026-12-03 — STEP DECODE v5.1 MASTER
- The series moves to one master template (`StepDecodeMaster`); v5 stays unchanged and v5's default hook timing is restored.
- Fixed character slot; short practice label «سؤال تدريبي يحاكي اختبار STEP»; question and hook inside the first second.
- Only GR-002 is rendered on the master (preview); the other five wait for approval of the template.

## 2026-12-09 — Season 01 exported on v5.1 MASTER
- All six episodes exported at 1080×1920, 60 fps (H.264 High, AAC 192k), loudness-normalised to −14 LUFS / −1 dBTP in separate `-tiktok` files.
- Master fixes found while applying it to all six: measure only after the bundled fonts are registered (`fontsReady`); tall cards (passage / prompt) ease down when the options arrive; practice label goes to the top only while the rows need the bottom.
- RD-001 English corrected: "began staying open" / "Why did the library stay open later?" (was ambiguous "open later").
- Nothing published or scheduled; the English voice is still Kokoro (TEST-ONLY pending licence review).
