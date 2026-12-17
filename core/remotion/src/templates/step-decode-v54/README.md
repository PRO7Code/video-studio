# STEP DECODE v5.4 MASTER — production engine

Built on the approved v5.3 (`StepDecodeMaster`, kept unchanged so delivered files stay reproducible).
Same LEF.one identity, colours, fonts, motion, sound kit and explanation order.

```
hook (kind pill + skill + episode hook line)  →  question (karaoke read-aloud)  →  options  →  think (countdown)
→  eliminate (reason under each wrong option)  →  reveal  →  translation + clue → rule (+ formula) → meaning  →  LEF.one end card
```

## Where things live

| What | File | Who edits it |
|---|---|---|
| Question content (stem, options, reasons, rule, hook, translation, post copy) | `projects/lef-academy/step-decode/episodes/<ID>.json` | content team |
| Season defaults (template, CTA, practice label, voice, fps) | `projects/lef-academy/step-decode/series/<season>/series.json` | producer |
| Design tokens (sizes, tiers, safe zones, timing, reading speed, hook kinds, audit limits) | `v54.config.json` | designer |
| Pure timing / layout model (unit-tested) | `model.ts` | engineer |
| Stages as reusable components | `ui/` (Hook, QuestionCard, Options, Analysis, Outro, Audio, primitives) | engineer |
| Layout audit (overflow / overlap / cut-off) | `audit.ts` | engineer |
| Composition | `StepDecodeV54.tsx` (id `StepDecodeV54`) | engineer |

## New episode fields (v5.4)

- `hookType`: `trap` · `rule` · `evidence` · `context` · `listen`. It sets the pill shown in the first second. If it is missing, the skill decides (see `hook.defaultBySkill`).
- `question.translationAr`: the Arabic translation of the key sentence. It replaces the hook line in the card as soon as the explanation starts. Markup works as in `hookAr`: `^…^` marks, `_` glues words.
- `question.translationSrc`: the English sentence being translated. It is for review only and is not rendered.

## Production (from the repo root)

```bash
.venv/bin/python -I tools/step_series.py validate                 # content checks (RTL, practice label, translation, hook kind)
.venv/bin/python -I tools/step_series.py build                    # voice + props per episode
.venv/bin/python -I tools/step_series.py audit                    # layout audit of every episode (key frames)
.venv/bin/python -I tools/step_series.py preview --version r1     # 540×960 review copies (batch)
.venv/bin/python -I tools/step_series.py final --version v5.4     # audit, then 1080×1920 / 60 fps (batch, one bundle)
.venv/bin/python -I tools/step_series.py verify --final --version v5.4   # Whisper: every English line heard where expected
```

Rendering is batched (`core/remotion/scripts/step-render.mjs`). The project is bundled once, one browser is opened, and every selected episode is rendered from it. `--only GR-002,LS-001` limits the run. Existing files are never overwritten.

## Guarantees

- **Reading time:** each explanation step stays on screen for its animation lead plus `words ÷ 2.5 words per s` (`timing.reading`), so the rule phase grows with the text. This is unit-tested per episode.
- **Space:** the option rows start compact. Each wrong option opens room for its (larger) reason only when it is struck. The correct option reserves no room. The largest type tier that fits is chosen from the **measured** card height. The explanation type scales up (×1.06 / ×1.12) when there is room above the character.
- **Safe zones:** content stays between y 250 and 1516 and clear of TikTok's right-side buttons. The practice label moves under the wordmark only while the rows need the bottom.
- **Audit:** `audit: true` makes the render fail if any tagged block (`data-zone`) leaves the safe band, overlaps another block, spills out of its parent, or if text is cut off (`data-clip`). `final` refuses to export until every episode passes.
