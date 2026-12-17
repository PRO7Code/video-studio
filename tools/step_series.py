#!/usr/bin/env python3
"""STEP DECODE series builder: content files → validated episodes → audio/props → preview renders.

Episode files (projects/lef-academy/step-decode/episodes/<ID>.json) hold only the question content; the season file
(series/<season>/series.json) holds shared settings. Nothing here changes the template.

  .venv/bin/python -I tools/step_series.py validate  [--season season-01]
  .venv/bin/python -I tools/step_series.py build     [--season season-01] [--only GR-002,LS-001]   # audio + props
  .venv/bin/python -I tools/step_series.py preview   [--season season-01] [--only …]               # 540×960 60 fps preview
  .venv/bin/python -I tools/step_series.py audit     [--season season-01] [--only …]               # layout audit (overflow / overlap / cut-off)
  .venv/bin/python -I tools/step_series.py final     [--season season-01] [--only …] --version v5.4 # audit, then 1080×1920 60 fps
  .venv/bin/python -I tools/step_series.py verify    [--season season-01] [--only …]               # Whisper vs script
Rendering is batched: the project is bundled once and every selected episode is rendered from it (core/remotion/scripts/step-render.mjs).
Previews are review copies (not for publishing). Final exports are a separate, approved step.
"""
import argparse, copy, json, os, re, subprocess, sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
SERIES = os.path.join(ROOT, "projects/lef-academy/step-decode")
OUT = os.path.join(SERIES, "out")
PUBLIC = os.path.join(ROOT, "core/remotion/public")
PY = sys.executable
V54_CONFIG = os.path.join(ROOT, "core/remotion/src/templates/step-decode-v54/v54.config.json")


def merge(a, b):
    out = copy.deepcopy(a)
    for k, v in b.items():
        out[k] = merge(out[k], v) if isinstance(v, dict) and isinstance(out.get(k), dict) else copy.deepcopy(v)
    return out


def load(season):
    s = json.load(open(os.path.join(SERIES, "series", season, "series.json"), encoding="utf-8"))
    eps = []
    for eid in s["episodes"]:
        raw = json.load(open(os.path.join(SERIES, "episodes", f"{eid}.json"), encoding="utf-8"))
        ep = merge(merge(s["defaults"], s["skills"].get(eid.split("-")[0], {})), raw)
        eps.append(ep)
    return s, eps


def validate(ep):
    """content checks that catch the usual production mistakes before anything is rendered"""
    err, warn = [], []
    q, opts, eid = ep["question"], ep["options"], ep.get("episodeId", "?")
    if len(opts) != 4: err.append("STEP questions have 4 options")
    if not 0 <= ep["correct"] < len(opts): err.append("correct index out of range")
    for i, o in enumerate(opts):
        if i != ep["correct"] and not o.get("whyAr"): err.append(f"wrong option {o['text']!r} has no whyAr reason")
        if i == ep["correct"] and o.get("whyAr"): warn.append("correct option carries a whyAr (not shown)")
        if len(o["text"]) > (30 if q.get("passage") else 16): warn.append(f"option {o['text']!r} is long for the row")
    if len({o["text"].lower() for o in opts}) != len(opts): err.append("duplicate options")
    blank = q.get("blank")
    if blank and blank not in q["stem"]: err.append("blank marker not in stem")
    if q.get("evidence") and q["evidence"] not in q.get("passage", ""): err.append("evidence is not an exact substring of the passage")
    if q.get("target") and q["target"].lower() not in q["stem"].lower(): err.append("target word not in stem")
    hook = [w for w in re.split(r"\s+", ep["hookAr"]) if w]
    if len(hook) > 7: warn.append(f"hook has {len(hook)} words (≤ 7 lands inside the first second)")
    if ep.get("template") == "StepDecodeV54":
        cfg = json.load(open(V54_CONFIG, encoding="utf-8"))
        if ep.get("hookType") and ep["hookType"] not in cfg["hook"]["kinds"]: err.append(f"hookType must be one of {', '.join(cfg['hook']['kinds'])}")
        tr = q.get("translationAr")
        if not tr: err.append("question.translationAr missing (Arabic translation shown after the reveal)")
        else:
            bidi_check("question.translationAr", tr, err)
            if not q.get("translationSrc"): warn.append("question.translationSrc missing (the English sentence it translates — for review)")
            if len(tr.split()) > 14: warn.append(f"translation has {len(tr.split())} words (≤ 14 keeps it to two lines)")
    post = ep.get("post")
    if post:  # TikTok post copy (never published automatically)
        if not post.get("titleAr") or len(post["titleAr"]) > 90: err.append("post.titleAr missing or over TikTok's 90 characters")
        cap = post.get("captionAr", "")
        if "تدريبي" not in cap or "رسمي" not in cap: err.append("post.captionAr must say it is a practice question, not an official STEP question")
        if re.search(r"مضمون|نضمن|اضمن|ضمان|guarantee", cap + post.get("titleAr", ""), re.I): err.append("post copy promises results")
    label = ep.get("sampleLabelAr") or ""
    if "تدريبي" not in label or "STEP" not in label: err.append("practice label missing (e.g. «سؤال تدريبي يحاكي اختبار STEP»)")
    if re.search(r"(?<!ليس )(?<!ليس سؤالًا )رسمي", label): err.append("practice label must not present the question as official")
    for k in ("clueAr", "titleAr", "explainAr"):
        if k != "clueAr" and not ep["rule"].get(k): err.append(f"rule.{k} missing")
    words_of = lambda s: {re.sub(r"[^a-z']", "", w.lower()) for w in s.split()}
    stemw = words_of(q["stem"])
    for tok in ep["rule"].get("clueTokens", []) + q.get("highlight", []):
        if re.sub(r"[^a-z']", "", tok.lower()) not in stemw: warn.append(f"token {tok!r} not found in stem (no highlight)")
    for k in ("hookAr", "ctaAr"):
        bidi_check(k, ep.get(k) or "", err)
    for k in ("clueAr", "titleAr", "explainAr"):
        bidi_check(f"rule.{k}", ep["rule"].get(k) or "", err)
    en = ep.get("audio", {}).get("en", {})
    if en.get("dialogue") and not all(d.get("speaker") and d.get("text") for d in en["dialogue"]): err.append("dialogue line missing speaker/text")
    return err, warn


def bidi_check(where, text, err):
    """Arabic lines animate word by word in RTL: two Latin words in a row come out reversed → glue them with "_" """
    lat = lambda w: bool(re.search(r"[A-Za-z]", w)) and not re.search(r"[\u0600-\u06FF]", w)
    ws = [w for w in text.split() if re.search(r"[A-Za-z\u0600-\u06FF]", w)]  # punctuation-only tokens don't separate a Latin run
    for a, b in zip(ws, ws[1:]):
        if lat(a) and lat(b):
            err.append(f"{where}: '{a} {b}' will render reversed in RTL — glue with _"); return
    if re.search(r"\([^)]*[A-Za-z][^)]*\)", text): err.append(f"{where}: brackets around Latin flip in RTL")


def run(cmd, **kw):
    r = subprocess.run(cmd, cwd=ROOT, capture_output=True, text=True, **kw)
    if r.returncode:
        sys.exit(f"✘ {' '.join(cmd[:4])}…\n{r.stdout[-1500:]}\n{r.stderr[-1500:]}")
    return r


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("cmd", choices=["validate", "build", "audit", "preview", "final", "verify"])
    ap.add_argument("--season", default="season-01")
    ap.add_argument("--only", default="")
    ap.add_argument("--version", default="v1", help="preview file version (never overwrites: bump it)")
    ap.add_argument("--final", action="store_true", help="verify: check the final 1080x1920 export instead of the preview")
    a = ap.parse_args()
    s, eps = load(a.season)
    only = {x.strip() for x in a.only.split(",") if x.strip()}
    eps = [e for e in eps if not only or e["episodeId"] in only]
    bad = False
    for ep in eps:
        err, warn = validate(ep)
        tag = "✘" if err else ("•" if warn else "✔")
        print(f"{tag} {ep['episodeId']}  {'; '.join(err + warn)}")
        bad |= bool(err)
    if bad: sys.exit(1)
    if a.cmd == "validate": return
    prev_dir = os.path.join(OUT, a.season, "previews")
    os.makedirs(prev_dir, exist_ok=True)
    if a.cmd in ("audit", "preview", "final"):
        return batch(a, eps, prev_dir)
    for ep in eps:
        eid = ep["episodeId"]
        resolved = os.path.join(OUT, a.season, f"{eid}.episode.json")
        props = os.path.join(OUT, a.season, f"{eid}.props.json")
        if a.cmd == "build":
            json.dump(ep, open(resolved, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
            r = run([PY, "-I", "tools/audio/make_vo.py", resolved, "--media-dir", f"core/remotion/public/projects/lef/{eid}", "--out", props, "--text-only", "--music"])
            print(r.stdout.strip().splitlines()[-1])
        elif a.cmd == "verify":
            verify(eid, props, os.path.join(OUT, a.season, "final") if a.final else prev_dir, a.version, ep.get("template", "StepDecode"), a.final)


def batch(a, eps, prev_dir):
    """one bundle, many renders. final = layout audit first (V54), then the 1080x1920 exports"""
    fin_dir = os.path.join(OUT, a.season, "final"); os.makedirs(fin_dir, exist_ok=True)
    props = lambda eid: os.path.join(OUT, a.season, f"{eid}.props.json")
    for ep in eps:
        if not os.path.exists(props(ep["episodeId"])): sys.exit(f"✘ {ep['episodeId']}: run `build` first")
    jobs = []
    if a.cmd in ("audit", "final"):
        jobs += [{"kind": "audit", "composition": ep.get("template", "StepDecode"), "props": props(ep["episodeId"])} for ep in eps if ep.get("template") == "StepDecodeV54"]
    for ep in eps:
        eid, comp = ep["episodeId"], ep.get("template", "StepDecode")
        if a.cmd == "preview":
            jobs.append({"kind": "preview", "composition": comp, "props": props(eid), "out": os.path.join(prev_dir, f"STEP-DECODE-{eid}-preview-{a.version}-540x960-60fps.mp4")})
        elif a.cmd == "final":
            jobs.append({"kind": "final", "composition": comp, "props": props(eid), "out": os.path.join(fin_dir, final_name(eid, a.version))})
    for j in jobs:
        if j.get("out") and os.path.exists(j["out"]): sys.exit(f"✘ {j['out']} exists — bump --version (renders are never overwritten)")
    remotion = os.path.join(ROOT, "core/remotion")
    if a.cmd == "final" and any(j["kind"] == "audit" for j in jobs):  # never export a layout that fails the audit
        audit_jobs = [j for j in jobs if j["kind"] == "audit"]
        if run_batch(audit_jobs, remotion): sys.exit("✘ layout audit failed — nothing exported")
        jobs = [j for j in jobs if j["kind"] != "audit"]
    if run_batch(jobs, remotion): sys.exit(1)


def run_batch(jobs, cwd):
    import tempfile
    with tempfile.NamedTemporaryFile("w", suffix=".json", delete=False) as f:
        json.dump(jobs, f)
    r = subprocess.run(["node", "--experimental-strip-types", "--no-warnings", "scripts/step-render.mjs", f.name], cwd=cwd)
    os.unlink(f.name)
    return r.returncode


def final_name(eid, version):
    return f"STEP-DECODE-{eid}-{version}-1080x1920-60fps.mp4"


def verify(eid, props, prev_dir, version, template="StepDecode", final=False):
    """Whisper on the rendered preview: each English line must be heard, near where the props place it"""
    sys.path.insert(0, os.path.join(ROOT, "tools/audio"))
    from faster_whisper import WhisperModel
    import numpy as np
    global _M
    try: _M
    except NameError: _M = WhisperModel("medium", device="cpu", compute_type="int8")
    p = json.load(open(props, encoding="utf-8"))
    out = os.path.join(prev_dir, final_name(eid, version) if final else f"STEP-DECODE-{eid}-preview-{version}-540x960-60fps.mp4")
    pcm = subprocess.run(["ffmpeg", "-v", "error", "-i", out, "-ac", "1", "-ar", "16000", "-f", "s16le", "-"], capture_output=True).stdout
    audio = np.frombuffer(pcm, np.int16).astype(np.float32) / 32768
    node = subprocess.run(["node", "--experimental-strip-types", "--no-warnings", "-e", f"""
const {{ stepPhases, phaseAt, TEMPLATE_TIMING }} = await import('./src/templates/stepDecodeTiming.ts');
const fs = await import('node:fs');
const p = {json.dumps(p)};
let ph;
if ({json.dumps(template)} === "StepDecodeV54") {{  // v5.4 computes its own phases (reading time, reason time)
  const {{ v54Phases }} = await import('./src/templates/step-decode-v54/model.ts');
  ph = v54Phases(p, JSON.parse(fs.readFileSync('./src/templates/step-decode-v54/v54.config.json', 'utf8')));
}} else ph = stepPhases({{ wrongCount: p.options.length - 1, thinkSeconds: p.thinkSeconds, overrides: {{ ...(TEMPLATE_TIMING[{json.dumps(template)}] ?? {{}}), ...p.timing }}, perOption: p.perOption }});
console.log(JSON.stringify((p.voiceover?.segments ?? []).map(s => phaseAt(ph, s.phase).from + (s.offset ?? 6))));
"""], cwd=os.path.join(ROOT, "core/remotion"), capture_output=True, text=True)
    starts = json.loads(node.stdout.strip().splitlines()[-1])
    segs, _ = _M.transcribe(audio, language="en", beam_size=5, vad_filter=False, word_timestamps=True)
    words = [(w.word.strip(), w.start) for sg in segs for w in sg.words]
    heard_all = " ".join(w for w, _ in words)
    ep = json.load(open(os.path.join(OUT, "season-01", f"{eid}.episode.json"), encoding="utf-8"))
    en = ep.get("audio", {}).get("en", {})
    expected = []
    for seg, st in zip(p["voiceover"]["segments"], starts):
        expected.append((seg["phase"], st / 30, seg))
    norm = lambda x: re.sub(r"[^a-z' ]", "", x.lower()).split()
    print(f"── {eid}")
    for phase, t0, seg in expected:
        # the line we generated for this segment, recovered from the episode
        if seg.get("role") == "passage":
            want = ep["question"]["passage"]
        elif seg.get("role") == "options" or phase == "options":
            want = " ".join(o["text"] for o in ep["options"])
        elif seg.get("lines"):
            want = " ".join(d["text"] for d in en["dialogue"])
        elif phase == "question":
            want = ep["question"]["stem"].replace(ep["question"].get("blank", "@@"), "blank")
        elif en.get("replay") and phase == "reveal" and not en.get("answerText") and "stem" not in en.get("read", []):
            want = en["replay"]["text"]
        else:
            want = en.get("answerText") or ep["question"]["stem"].replace(ep["question"].get("blank", "@@"), ep["options"][ep["correct"]]["text"])
        ww = norm(want)
        win = [w for w, s in words if t0 - 1.0 <= s <= t0 + seg["frames"] / 30 + 0.8]  # Whisper word stamps run ~0.5 s early
        got = norm(" ".join(win))
        hit = sum(1 for w in ww if w in got)
        first = next((s for w, s in words if t0 - 1.0 <= s and norm(w) and norm(w)[0] == ww[0]), None)
        drift = f"{(first - t0) * 1000:+.0f} ms" if first is not None else "n/a"
        ok = hit / max(1, len(ww))
        print(f"  {'✔' if ok >= 0.9 else '✘'} {phase:<8} at {t0:5.2f}s  words heard {hit}/{len(ww)} ({ok:.0%})  first word {drift}")
        print(f"      script: {want}")
        print(f"      heard : {' '.join(win)}")


if __name__ == "__main__":
    main()
