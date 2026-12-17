#!/usr/bin/env python3
"""STEP DECODE → TikTok: master, check, plan and (only with explicit approval) post through Postiz.

Plan and safety rules: projects/lef-academy/step-decode/AUTOPOST-TIKTOK.md

  python3 tools/tiktok_post.py master --version v5.4.1 [--only GR-002]   # final → -tiktok file (-14 LUFS, faststart)
  python3 tools/tiktok_post.py check  --version v5.4.1                   # TikTok spec + caption checks, no network
  python3 tools/tiktok_post.py plan   --version v5.4.1 --start 2026-12-20 # dry run: queue file + the exact postiz commands
  python3 tools/tiktok_post.py post   --version v5.4.1 --only GR-002 --i-approve GR-002   # ONE clip, as a private draft

`plan` never touches the network. `post` needs the Postiz CLI signed in (postiz auth:login or POSTIZ_API_KEY in the
environment, never in a file in this repo), exactly one episode, and the same episode id repeated after --i-approve.
It defaults to a Postiz *draft* with TikTok privacy SELF_ONLY; going public is a separate, deliberate step
(--public, allowed only after the private test was checked on the phone).
Standard library only; needs ffmpeg/ffprobe for master/check.
"""
import argparse, datetime as dt, json, os, re, shutil, subprocess, sys, zoneinfo

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
SERIES = os.path.join(ROOT, "projects/lef-academy/step-decode")
RIYADH = zoneinfo.ZoneInfo("Asia/Riyadh")
CAPTION_MAX = 2200            # TikTok caption limit (characters)
MAX_SECONDS = 600             # TikTok Content Posting API upload limit is 10 min for most accounts; ours are ~1 min
AI_NOTE = "is_aigc"           # TikTok "AI-generated content" flag in Postiz TikTok settings (check integrations:settings)


def load(season):
    s = json.load(open(os.path.join(SERIES, "series", season, "series.json"), encoding="utf-8"))
    return s, [json.load(open(os.path.join(SERIES, "episodes", f"{e}.json"), encoding="utf-8")) for e in s["episodes"]]


def final_dir(season):
    return os.path.join(SERIES, "out", season, "final")


def name(eid, version, tiktok=True):
    return f"STEP-DECODE-{eid}-{version}{'-tiktok' if tiktok else ''}-1080x1920-60fps.mp4"


def caption(ep):
    p = ep.get("post", {})
    text = p.get("captionAr", p.get("titleAr", "")).strip()
    tags = " ".join(p.get("hashtags", []))
    return f"{text}\n\n{tags}".strip()


def probe(path):
    r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "stream=codec_type,codec_name,width,height,r_frame_rate:format=duration,size",
                        "-of", "json", path], capture_output=True, text=True, check=True)
    return json.loads(r.stdout)


def check_ep(ep, path):
    err = []
    if not os.path.exists(path):
        return [f"missing file {os.path.relpath(path, ROOT)} (run master)"]
    j = probe(path)
    v = next((s for s in j["streams"] if s["codec_type"] == "video"), {})
    a = next((s for s in j["streams"] if s["codec_type"] == "audio"), {})
    dur = float(j["format"]["duration"])
    if (v.get("width"), v.get("height")) != (1080, 1920): err.append(f"size {v.get('width')}x{v.get('height')} ≠ 1080x1920")
    if v.get("codec_name") != "h264": err.append(f"video codec {v.get('codec_name')} (want h264)")
    if a.get("codec_name") != "aac": err.append(f"audio codec {a.get('codec_name')} (want aac)")
    if not 3 <= dur <= MAX_SECONDS: err.append(f"duration {dur:.1f}s")
    c = caption(ep)
    if len(c) > CAPTION_MAX: err.append(f"caption {len(c)} chars > {CAPTION_MAX}")
    if "تدريبي" not in c and "practice" not in c.lower(): err.append("caption must say it is a practice question (not official STEP)")
    if re.search(r"مضمون|guarantee", c, re.I): err.append("caption promises a guaranteed score/pass")
    return err


def slots(start, n, hour, every_days):
    d = dt.datetime.combine(dt.date.fromisoformat(start), dt.time(hour, 0), RIYADH)
    return [(d + dt.timedelta(days=i * every_days)) for i in range(n)]


def cmd_master(a, eps):
    fd = final_dir(a.season)
    for ep in eps:
        eid = ep["episodeId"]; src = os.path.join(fd, name(eid, a.version, False)); out = os.path.join(fd, name(eid, a.version))
        if os.path.exists(out): print(f"• {eid} already mastered ({os.path.basename(out)}) — never overwritten"); continue
        if not os.path.exists(src): print(f"✘ {eid} no final export {os.path.basename(src)}"); continue
        m = subprocess.run(["ffmpeg", "-hide_banner", "-i", src, "-af", "loudnorm=I=-14:TP=-1:LRA=11:print_format=json", "-f", "null", "-"],
                           capture_output=True, text=True).stderr
        js = json.loads(m[m.rindex("{"):m.rindex("}") + 1])
        af = ("loudnorm=I=-14:TP=-1:LRA=11:measured_I={input_i}:measured_TP={input_tp}:measured_LRA={input_lra}:"
              "measured_thresh={input_thresh}:offset={target_offset}:linear=true,aresample=48000").format(**js)
        subprocess.run(["ffmpeg", "-v", "error", "-n", "-i", src, "-c:v", "copy", "-af", af, "-c:a", "aac", "-b:a", "192k",
                        "-movflags", "+faststart", out], check=True)
        print(f"✔ {eid} → {os.path.relpath(out, ROOT)}")


def cmd_check(a, eps):
    bad = False
    for ep in eps:
        err = check_ep(ep, os.path.join(final_dir(a.season), name(ep["episodeId"], a.version)))
        print(f"{'✘' if err else '✔'} {ep['episodeId']}  {'; '.join(err)}")
        bad |= bool(err)
    return 1 if bad else 0


def tiktok_settings(public):
    # Rule from the Postiz skill: DIRECT_POST actually publishes; UPLOAD only drops it in the TikTok inbox.
    # The first test is SELF_ONLY ("only me"); unaudited TikTok apps can only post SELF_ONLY anyway.
    return {"privacy_level": "PUBLIC_TO_EVERYONE" if public else "SELF_ONLY", "duet": False, "stitch": False,
            "comment": True, "content_posting_method": "DIRECT_POST", AI_NOTE: True}


def cmd_plan(a, eps):
    times = slots(a.start, len(eps), a.hour, a.every)
    queue = []
    for ep, t in zip(eps, times):
        eid = ep["episodeId"]; path = os.path.join(final_dir(a.season), name(eid, a.version))
        err = check_ep(ep, path)
        queue.append({"episodeId": eid, "file": os.path.relpath(path, ROOT), "when_riyadh": t.isoformat(),
                      "when_utc": t.astimezone(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"), "caption": caption(ep),
                      "settings": tiktok_settings(False), "status": "blocked: " + "; ".join(err) if err else "ready-for-approval"})
    out = os.path.join(SERIES, "out", a.season, f"tiktok-queue-{a.version}.json")   # out/ is git-ignored
    os.makedirs(os.path.dirname(out), exist_ok=True)
    json.dump({"version": a.version, "dry_run": True, "posted": [], "queue": queue}, open(out, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    for q in queue:
        print(f"── {q['episodeId']}  {q['when_riyadh'][:16]} Riyadh  [{q['status']}]")
        print("   " + q["caption"].replace("\n", "\n   "))
    print(f"\nqueue → {os.path.relpath(out, ROOT)}\nNothing was uploaded, scheduled or published. "
          f"First real step (after approval): python3 tools/tiktok_post.py post --version {a.version} --only {queue[0]['episodeId']} --i-approve {queue[0]['episodeId']}")


def pz(*args):
    r = subprocess.run(["postiz", *args], capture_output=True, text=True)
    if r.returncode: sys.exit(f"✘ postiz {args[0]} failed:\n{r.stderr.strip() or r.stdout.strip()}")
    out = r.stdout
    i = min(k for k in (out.find("{"), out.find("[")) if k >= 0)   # the CLI may print a header line before the JSON
    return json.loads(out[i:])


def cmd_post(a, eps):
    if len(eps) != 1: sys.exit("✘ post handles exactly ONE episode (--only ID). Batch scheduling stays off until the first clip is checked.")
    ep = eps[0]; eid = ep["episodeId"]
    if a.i_approve != eid: sys.exit(f"✘ refusing: repeat the episode id to approve it (--i-approve {eid})")
    if a.public and not a.private_test_done: sys.exit("✘ --public needs --private-test-done (the SELF_ONLY test was checked on the phone)")
    if not shutil.which("postiz"): sys.exit("✘ Postiz CLI not installed: npm install -g postiz")
    path = os.path.join(final_dir(a.season), name(eid, a.version))
    err = check_ep(ep, path)
    if err: sys.exit(f"✘ {eid}: {'; '.join(err)}")
    pz("auth:status")
    tt = [i for i in pz("integrations:list") if i.get("identifier", "").startswith("tiktok")]
    if len(tt) != 1: sys.exit(f"✘ expected exactly one TikTok channel in Postiz, found {len(tt)}")
    iid = tt[0]["id"]
    rules = pz("integrations:settings", iid).get("output", {})
    print("TikTok rules from Postiz:\n" + str(rules.get("rules", "(none)")))
    media = pz("upload", path)["path"]
    when = a.when or (dt.datetime.now(dt.timezone.utc) + dt.timedelta(minutes=10)).strftime("%Y-%m-%dT%H:%M:%SZ")
    args = ["posts:create", "-c", caption(ep), "-m", media, "-s", when, "-i", iid, "--settings", json.dumps(tiktok_settings(a.public))]
    if not a.schedule: args += ["-t", "draft"]
    res = pz(*args)
    log = os.path.join(SERIES, "out", a.season, "tiktok-posted.jsonl")
    with open(log, "a", encoding="utf-8") as f:
        f.write(json.dumps({"episodeId": eid, "version": a.version, "at": dt.datetime.now(dt.timezone.utc).isoformat(),
                            "draft": not a.schedule, "public": a.public, "postiz": res}, ensure_ascii=False) + "\n")
    print(f"✔ {eid} sent to Postiz as {'a scheduled post' if a.schedule else 'a DRAFT'} ({'public' if a.public else 'SELF_ONLY'}) — log {os.path.relpath(log, ROOT)}")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("cmd", choices=["master", "check", "plan", "post"])
    ap.add_argument("--season", default="season-01")
    ap.add_argument("--version", required=True)
    ap.add_argument("--only", default="")
    ap.add_argument("--start", default=dt.date.today().isoformat(), help="plan: first day (Riyadh)")
    ap.add_argument("--hour", type=int, default=20, help="plan: posting hour, Riyadh time")
    ap.add_argument("--every", type=int, default=1, help="plan: days between posts")
    ap.add_argument("--i-approve", default="", help="post: repeat the episode id")
    ap.add_argument("--when", default="", help="post: UTC time 2026-12-20T17:00:00Z")
    ap.add_argument("--schedule", action="store_true", help="post: queue it in Postiz instead of saving a draft")
    ap.add_argument("--public", action="store_true")
    ap.add_argument("--private-test-done", action="store_true")
    a = ap.parse_args()
    s, eps = load(a.season)
    only = {x.strip() for x in a.only.split(",") if x.strip()}
    eps = [e for e in eps if not only or e["episodeId"] in only]
    sys.exit({"master": cmd_master, "check": cmd_check, "plan": cmd_plan, "post": cmd_post}[a.cmd](a, eps) or 0)


if __name__ == "__main__":
    main()
