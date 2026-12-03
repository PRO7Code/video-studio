import { test } from "node:test";
import assert from "node:assert/strict";
import { stepPhases, stepTotal, phaseAt, hookLandFrame, HOOK_TIMING } from "../src/templates/stepDecodeTiming.ts";

test("4 options (3 wrong) = 28.2 s (inside the 20–30 s target), phases contiguous", () => {
  const ph = stepPhases({ wrongCount: 3, thinkSeconds: 3 });
  assert.equal(stepTotal(ph), 846);
  assert.ok(stepTotal(ph) / 30 >= 20 && stepTotal(ph) / 30 <= 30);
  for (let i = 1; i < ph.length; i++) assert.equal(ph[i].from, ph[i - 1].from + ph[i - 1].frames);
  assert.equal(phaseAt(ph, "eliminate").frames, 132);
  assert.ok(phaseAt(ph, "question").from <= 60, "question must be on screen within 2 s");
});
test("think time follows thinkSeconds, minimum 1 s", () => {
  assert.equal(phaseAt(stepPhases({ wrongCount: 3, thinkSeconds: 5 }), "think").frames, 150);
  assert.equal(phaseAt(stepPhases({ wrongCount: 3, thinkSeconds: 0 }), "think").frames, 30);
});
test("overrides change only the named phase; invalid values ignored", () => {
  const ph = stepPhases({ wrongCount: 1, overrides: { rule: 240, hook: -5 } });
  assert.equal(phaseAt(ph, "rule").frames, 240);
  assert.equal(phaseAt(ph, "hook").frames, 54);
  assert.equal(phaseAt(ph, "eliminate").frames, 52);
});
test("fast hook: words moving at frame 0 and an 8-word hook settled inside the first second", () => {
  assert.ok(HOOK_TIMING.fast.at <= 0, "first word must already be on screen at frame 0");
  assert.ok(hookLandFrame("a b c d e f g h") <= 30, `landed at ${hookLandFrame("a b c d e f g h")}`);
  assert.ok(hookLandFrame("*Neither…nor*: الفعل مفرد ولا ^جمع^؟") < hookLandFrame("*Neither…nor*: الفعل مفرد ولا ^جمع^؟", "v5"));
});
test("v5.1 MASTER: hook landed and question card in inside the first second; v5 defaults untouched", async () => {
  const { TEMPLATE_TIMING } = await import("../src/templates/stepDecodeTiming.ts");
  const ph = stepPhases({ wrongCount: 3, thinkSeconds: 3, overrides: { ...TEMPLATE_TIMING.StepDecodeMaster } });
  const q = phaseAt(ph, "question").from;
  assert.ok(q + 6 <= 30, `question card visible by ${q + 6} f`);
  assert.ok(hookLandFrame("one two three four five six seven") <= q, "hook has landed before it docks into the card");
  assert.deepEqual(TEMPLATE_TIMING.StepDecode, {});
  const order = ph.map((x) => x.name).join(">");
  assert.equal(order, "hook>question>options>think>eliminate>reveal>rule>outro");
});
