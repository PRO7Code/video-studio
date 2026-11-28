# LEF.one brand layer (character · logo · icons)

**Reference:** the LEF.one brand board (owner, 2026-11-28) is the official *visual reference* for the identity.
It is **not** a production file: nothing from it is final until the brand supplies the separated, final assets.

## Draft assets (git-ignored)
Cut from the board by `tools/brand_kit/extract_reference.py` with the crop spec `brands/lef-step/reference-crops.json`:

| file (`core/remotion/public/projects/lef/brand-draft/`) | content |
|---|---|
| `character.png` | character only, background removed (red shemagh, thobe, semi-realistic look kept). The board's circle cut the body, so templates show it in a medallion whose ring hides that edge. |
| `logo.png` | LEF.one wordmark + "Learn Everything Faster" |
| `app-mark.png` | cap-L mark (app icon, white variant) |
| `icons/{question,correct,wrong,tip,info,explain}.png` | content icons (سؤال · إجابة صحيحة · إجابة خاطئة · نصيحة · معلومة سريعة · شرح) |

The board itself is kept in `projects/lef-academy/assets/brand-reference/` (git-ignored). Re-run:
```
python3 tools/brand_kit/extract_reference.py --ref projects/lef-academy/assets/brand-reference/lef-one-brand-board.png \
  --spec brands/lef-step/reference-crops.json --out core/remotion/public/projects/lef/brand-draft
```

## Colours (brands/lef-step/brand.json)
Board: #0B2D6B main navy · #0E74FF blue · #FF8A00 orange highlight · #F4F7FB background.
Template roles: `text` #0B2D6B (the board sets all type in navy), `primary` #0E74FF, `secondary`/`accent` #FF8A00, `background` #F4F7FB.

## Placement rules (all STEP DECODE episodes; `character: false` in an episode turns the character off)
| scene | character | icons |
|---|---|---|
| Hook (opening) | large medallion under the hook line | – |
| Question · options · countdown · eliminations · reveal | **never shown** (nothing over the question or options) | `question` on the card; `wrong` pops on each eliminated option and leads its reason chip; `correct` replaces the letter badge at the reveal |
| Analysis | small medallion, bottom-left corner, inside the safe area, analysis only | `tip` = الدليل, `explain` = القاعدة, `info` = المعنى |
| Outro | returns with the LEF.one logo (logo top, medallion under the links) | – |

Missing media never breaks a render: icons fall back to built-in vector icons, the character and logo are skipped.

## Switching to the final files
1. Put the final separated files under `core/remotion/public/projects/lef/brand/` (still git-ignored).
2. In `brands/lef-step/brand.json` → `assets`: update the paths and `character.size`; set `status` to `final`.
   A full cut-out (not cut by a circle) → drop `character.circle`: the bust then stands free with a faded base.
3. `npm run check` in `core/remotion`, then re-render.

The character is a brand character (an illustration from the brand board), not a real teacher: it does not speak,
and director's notes label it as a brand illustration.
