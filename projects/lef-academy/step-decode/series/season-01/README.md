# STEP DECODE — Season 01 (6 episodes, review stage)

| ID | Skill | Question (practice, written by the studio — not an official STEP item) | Answer |
|---|---|---|---|
| GR-002 | Grammar | Neither the teacher nor the students ___ aware of the change. | were |
| GR-003 | Grammar | By the time we arrived, the film ___ already started. | had |
| RD-001 | Reading | library passage → Why did the library open later? | students needed a quiet place |
| RD-002 | Reading | bees passage → What is the main idea of the passage? | bees are important for food |
| VC-001 | Vocabulary | "reluctant" in context → closest in meaning | unwilling |
| LS-001 | Listening | bus-stop dialogue → What will the woman probably do next? | cross the street |

## Content vs template
- `series.json` = shared settings (brand, CTA, practice label, fps, audio defaults).
- `../../episodes/<ID>.json` = question content only. New episode = new file + its ID in `series.json`.
- Optional formats (StepDecode props, additive; v5 episodes render unchanged — GR-001 verified pixel-identical):
  `question.passage` + `evidence` (reading), `question.target` + `prompt` (vocabulary),
  `audio.en.dialogue` + `replay` (listening), `audio.en.answerText` (spoken explanation line).

## Pipeline
```
.venv/bin/python -I tools/step_series.py validate          # content checks (4 options, reasons, evidence, RTL/bidi, label…)
.venv/bin/python -I tools/step_series.py build             # English voice (Kokoro, TEST ONLY) + word timings + music bed + props
.venv/bin/python -I tools/step_series.py preview --version v1   # 540×960 60 fps review copies (never overwritten)
.venv/bin/python -I tools/step_series.py verify  --version v1   # Whisper: every spoken line heard where the props place it
```
Final 1080×1920 export and any publishing wait for the owner's approval.
