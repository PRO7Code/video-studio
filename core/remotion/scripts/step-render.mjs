#!/usr/bin/env node
// Batch renderer for STEP DECODE: bundles the project ONCE, then renders every job in the list
// (final 1080x1920 · half-size preview · layout audit stills). Driven by tools/step_series.py.
//
//   node --experimental-strip-types scripts/step-render.mjs jobs.json
//   jobs.json: [{ "kind": "final" | "preview" | "audit", "composition": "StepDecodeV54", "props": "<props.json>", "out": "<file.mp4>" }]
// Audit jobs render the settled key frames (model.auditFrames) with audit: true; a frame fails when anything overflows,
// overlaps or is cut off. Exit code 1 if any job fails. Existing outputs are never overwritten.
import { bundle } from "@remotion/bundler";
import { selectComposition, renderMedia, renderStill, openBrowser } from "@remotion/renderer";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(here, "..");
const jobs = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const { auditFrames } = await import(path.join(ROOT, "src/templates/step-decode-v54/model.ts"));
const CFG = JSON.parse(fs.readFileSync(path.join(ROOT, "src/templates/step-decode-v54/v54.config.json"), "utf8"));

const t0 = Date.now();
process.stdout.write("bundling once… ");
const serveUrl = await bundle({ entryPoint: path.join(ROOT, "src/index.ts"), rspack: true, publicDir: path.join(ROOT, "public") });
console.log(`${((Date.now() - t0) / 1000).toFixed(0)} s`);
const browser = await openBrowser("chrome", { logLevel: "error" });
const base = { puppeteerInstance: browser, logLevel: "error" };

let failed = 0;
for (const job of jobs) {
  const props = JSON.parse(fs.readFileSync(job.props, "utf8"));
  const id = props.episodeId ?? path.basename(job.props);
  const start = Date.now();
  try {
    if (job.kind === "audit") {
      const inputProps = { ...props, audit: true };
      const composition = await selectComposition({ ...base, serveUrl, id: job.composition, inputProps });
      const issues = [];
      const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "step-audit-"));
      for (const f of auditFrames(props, CFG)) {
        const frame = Math.min(composition.durationInFrames - 1, Math.round((f.frame * composition.fps) / 30));
        try {
          await renderStill({ ...base, serveUrl, composition, inputProps, frame, output: path.join(tmp, `${f.name}.png`), scale: 0.5 });
        } catch (e) {
          const msg = String(e?.message ?? e);
          const m = msg.match(/LAYOUT_AUDIT[^\n]*/);
          issues.push(`${f.name}: ${m ? m[0].replace(/^LAYOUT_AUDIT @\d+: /, "") : msg.split("\n")[0]}`);
        }
      }
      fs.rmSync(tmp, { recursive: true, force: true });
      if (issues.length) { failed++; console.log(`✘ audit ${id}\n   ${issues.join("\n   ")}`); }
      else console.log(`✔ audit ${id}  (${auditFrames(props, CFG).length} frames, ${((Date.now() - start) / 1000).toFixed(0)} s)`);
      continue;
    }
    if (fs.existsSync(job.out)) { failed++; console.log(`✘ ${id}: ${job.out} exists — bump --version`); continue; }
    const composition = await selectComposition({ ...base, serveUrl, id: job.composition, inputProps: props });
    const common = { ...base, serveUrl, composition, inputProps: props, outputLocation: job.out, codec: "h264", concurrency: 4, imageFormat: "jpeg" };
    const opts = job.kind === "final"
      ? { ...common, crf: 18, pixelFormat: "yuv420p", audioBitrate: "192k", x264Preset: "slow", jpegQuality: 95 }
      : { ...common, scale: 0.5, crf: 26, audioBitrate: "128k" };
    await renderMedia(opts);
    console.log(`✔ ${job.kind} ${id} → ${path.relative(path.resolve(ROOT, "../.."), job.out)}  (${(fs.statSync(job.out).size / 1e6).toFixed(1)} MB, ${((Date.now() - start) / 1000).toFixed(0)} s)`);
  } catch (e) {
    failed++;
    console.log(`✘ ${job.kind} ${id}: ${String(e?.message ?? e).split("\n")[0]}`);
  }
}
await browser.close({ silent: true }).catch(() => {});
console.log(`done: ${jobs.length - failed}/${jobs.length} ok in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
process.exit(failed ? 1 : 0);
