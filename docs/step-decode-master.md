# STEP DECODE v5.1 MASTER

The single reusable template for the LEF.one STEP DECODE series.
- Code: `core/remotion/src/templates/StepDecodeMaster.tsx`
- Composition: `StepDecodeMaster`, 1080×1920, `fps: 60` from the episode/series.
- v5 (`StepDecode`) is kept unchanged as the approved original.

## Content vs design
- **Content** lives in episode JSON (`projects/lef-academy/step-decode/episodes/*.json`): hook, question, options, reasons, explanation and post copy.
- **Series settings** live in `series.json`: `template`, brand, CTA, practice label and audio.
- Changing a question or an explanation never touches the template.

## What the master changes vs v5
| | v5 | v5.1 MASTER |
|---|---|---|
| Hook | 1.8 s full screen | lands < 0.6 s, then docks into the question card header |
| Question on screen | ≈ 2 s, word by word | whole stem < 1 s; the read-aloud drives the live-word highlight |
| Question size | 74 px | 82 px, or 76 px if 82 would need a 4th line (word-wrap estimate) |
| Options / reasons | 70 / 42 px; chip could touch the next row | 78 → 72 → 64 → 54 px tiers; row step always leaves room for the chip |
| Explanation | 48 / 58 / 46 px | 54 / 64 / 52 px |
| Character | big in opening, corner in analysis, big in outro | ONE fixed slot (`CHAR_SLOT`, bottom-left): opening, explanation, end card; hidden while options are up; layout limits computed against it |
| Practice label | long disclaimer | «سؤال تدريبي يحاكي اختبار STEP» (from frame 0) |
| Timing | — | `TEMPLATE_TIMING.StepDecodeMaster`: hook 24, options 56, reveal 48, outro 90 frames @30 |

Order unchanged: hook → question → options → think → eliminate → reveal → explanation → follow CTA.

## Use
```bash
.venv/bin/python tools/step_series.py validate
.venv/bin/python tools/step_series.py build   --only GR-002
.venv/bin/python tools/step_series.py preview --only GR-002 --version master-vN
.venv/bin/python tools/step_series.py verify  --only GR-002 --version master-vN
```
Layout heights are measured in the browser after the exact font faces load, so rows, the listen badge and the analysis follow the real card.
