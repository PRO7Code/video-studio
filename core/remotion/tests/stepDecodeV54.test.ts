import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { TEMPLATE_TIMING, phaseAt } from "../src/templates/stepDecodeTiming.ts";
import { readWords, ruleNeeds, v54Phases, v54Events, v54Total, pickRows, rowsBlock, rowTops, ROW_GAP, auditFrames, hookKindOf, type V54Props, type V54Config } from "../src/templates/step-decode-v54/model.ts";

const ROOT = path.resolve(import.meta.dirname, "..");
const CFG: V54Config = JSON.parse(fs.readFileSync(path.join(ROOT, "src/templates/step-decode-v54/v54.config.json"), "utf8"));
const SERIES = path.resolve(ROOT, "../../projects/lef-academy/step-decode");
const season = JSON.parse(fs.readFileSync(path.join(SERIES, "series/season-01/series.json"), "utf8"));
const episodes: V54Props[] = season.episodes.map((id: string) => ({
  ...season.defaults, ...season.skills[id.split("-")[0]],
  ...JSON.parse(fs.readFileSync(path.join(SERIES, "episodes", `${id}.json`), "utf8")),
}));

test("template timing in the TS table matches v54.config.json (verify/Whisper uses the TS table)", () => {
  assert.deepEqual(TEMPLATE_TIMING.StepDecodeV54, CFG.timing.phases);
});

test("reading words ignore markup and count glued terms", () => {
  assert.equal(readWords("*Neither…nor* تعني ^لا…ولا^، والفعل يتبع ^الأقرب^: *students*"), 7);
  assert.equal(readWords("نختار ^فعل_الجمع^"), 3);
  assert.equal(readWords(""), 0);
});

for (const p of episodes) {
  test(`${p.episodeId}: every analysis step stays on screen long enough to read`, () => {
    const ph = v54Phases(p, CFG);
    const ev = v54Events(p, CFG, ph);
    const rule = phaseAt(ph, "rule");
    const need = ruleNeeds(p.rule, CFG);
    const r = CFG.timing.reading;
    const ends = [ev.ruleSteps[1], ev.ruleSteps[2], rule.from + rule.frames - r.tail];
    ev.ruleSteps.forEach((s, i) => {
      if (!need[i]) return;
      const words = readWords([p.rule.clueAr, p.rule.titleAr, p.rule.explainAr][i]);
      assert.ok(ends[i] - s >= (30 * words) / r.wordsPerSecond, `step ${i + 1}: ${ends[i] - s} f for ${words} words`);
      assert.ok(s >= rule.from && ends[i] <= rule.from + rule.frames, `step ${i + 1} inside the rule phase`);
    });
    assert.ok(rule.frames >= r.minRule);
  });

  test(`${p.episodeId}: content for v5.4 (hook kind, translation, practice label, numbering)`, () => {
    assert.ok(p.question.translationAr && p.question.translationAr.length > 4, "translationAr");
    assert.ok(!/[A-Za-z]{2,}\s+[A-Za-z]{2,}/.test(p.question.translationAr!.replace(/[*^]/g, "")), "two Latin words in a row flip in RTL");
    assert.ok(hookKindOf(p, CFG) in CFG.hook.kinds);
    assert.ok(readWords(p.hookAr) <= CFG.hook.maxWords, "hook ≤ max words");
    assert.match(p.sampleLabelAr ?? "", /سؤال تدريبي يحاكي اختبار STEP/);
    assert.match(p.episodeId ?? "", /^(GR|RD|VC|LS)-\d{3}$/);
  });

  test(`${p.episodeId}: the translation appears after the reveal and audit frames are settled, ordered and in range`, () => {
    const ph = v54Phases(p, CFG);
    const ev = v54Events(p, CFG, ph);
    assert.ok(ev.translationIn > ev.reveal + 20 && ev.translationIn <= phaseAt(ph, "rule").from, "translation right after the reveal, as the explanation starts");
    const f = auditFrames(p, CFG, ph).map((x) => x.frame);
    f.forEach((x, i) => { assert.ok(x > 0 && x < v54Total(p, CFG)); if (i) assert.ok(x > f[i - 1], `audit frame ${i} after ${i - 1}`); });
  });
}

test("row tiers: the fully opened block (every reason on screen) ends above the rows limit", () => {
  for (const reasons of [[true, false, true], [true, false, true, true], [false, true, true, true, true]]) {
    for (let h = 300; h <= 1000; h += 50) {
      const L = pickRows(h, reasons, CFG);
      if (L.cardScale >= CFG.rows.minCardScale + 0.001) assert.ok(L.top + rowsBlock(L, reasons) <= CFG.rows.bottom + 1, `${reasons.length} options, card ${h}: ends ${L.top + rowsBlock(L, reasons)}`);
    }
  }
});

test("rows start compact and open room only under wrong options as they are struck", () => {
  const L = pickRows(400, [true, false, true, true], CFG);
  const closed = rowTops(L, [true, false, true, true], [0, 0, 0, 0]);
  const opened = rowTops(L, [true, false, true, true]);
  assert.equal(closed.tops[1] - closed.tops[0], L.row + ROW_GAP);
  assert.ok(opened.tops[1] - opened.tops[0] > L.row + ROW_GAP, "a struck option pushes the next row down to show its reason");
  assert.equal(opened.tops[2] - opened.tops[1], L.row + ROW_GAP, "the correct option reserves no reason room");
});

test("hook kind defaults by skill and falls back to rule", () => {
  const base = episodes[0];
  assert.equal(hookKindOf({ ...base, hookType: undefined, episodeId: "LS-009" }, CFG), "listen");
  assert.equal(hookKindOf({ ...base, hookType: undefined, episodeId: "XX-001" }, CFG), "rule");
  assert.equal(hookKindOf({ ...base, hookType: "trap" }, CFG), "trap");
});

for (const p of episodes) {
  test(`${p.episodeId}: each elimination reason stays long enough to read before the next strike`, () => {
    const ph = v54Phases(p, CFG);
    const ev = v54Events(p, CFG, ph);
    const r = CFG.timing.reading;
    const wrong = p.options.filter((_, i) => i !== p.correct);
    ev.strike.forEach((s, k) => {
      const next = ev.strike[k + 1] ?? ev.reveal;
      assert.ok(next - s >= (30 * readWords(wrong[k].whyAr)) / r.wordsPerSecond, `reason ${k + 1}: ${next - s} f`);
    });
  });
}
