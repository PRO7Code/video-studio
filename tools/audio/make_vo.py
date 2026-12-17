#!/usr/bin/env python3
"""Episode builder for StepDecode: voice-over (local Piper TTS, no cost) or --text-only, plus an optional music bed.

Reads the episode JSON's "vo" list, synthesises each line, loudness-normalises it, measures its length and writes a
*resolved* props file: voiceover.segments + timing overrides so every phase is long enough for its line.

  .venv/bin/python -I tools/audio/make_vo.py projects/lef-academy/step-decode/episodes/<slug>.json \
      --media-dir core/remotion/public/projects/lef/<slug> --out projects/lef-academy/step-decode/out/<slug>.props.json \
      [--music] [--voice ~/tools/piper/ar_JO-kareem-medium.onnx] [--speed 0.82]

"vo" items: {"phase": "hook|question|options|think|reveal|rule|outro", "text": "..."} or
            {"phase": "eliminate", "option": k, "text": "..."}   (k = k-th WRONG option, in order)
Write the text fully vocalised (tashkeel) and spell English words in Arabic letters for a clean pronunciation.
NOTE: the default Piper voice (ar_JO-kareem) has an unverified dataset licence → drafts only, not for publishing.
"""
import argparse, json, math, os, subprocess, sys

DEFAULTS = {"hook": 54, "question": 84, "options": 66, "think": 90, "reveal": 54, "rule": 270, "outro": 96}  # = stepDecodeTiming.ts (v3)
LEAD, TAIL = 6, {"hook": 18, "question": 24, "options": 12, "think": 12, "reveal": 14, "rule": 36, "outro": 30}
FPS = 30


PASSAGE_GAP = 18  # frames (30-f base) between the end of the passage and the question


def run(cmd, **kw):
    r = subprocess.run(cmd, capture_output=True, **kw)
    if r.returncode:
        sys.exit(f"failed: {' '.join(cmd[:3])}…\n{r.stderr.decode(errors='replace')[-600:]}")
    return r


def duration(path):
    return float(run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path]).stdout)


_WM = None
def word_times(wav, expected):
    """per-word start (seconds) of a generated English line via faster-whisper, aligned to the expected words
    (so the template can reveal/highlight each word exactly when it is spoken). Missing words are interpolated."""
    global _WM
    try:
        from faster_whisper import WhisperModel
    except ImportError:
        return None
    import numpy as np, re as _re
    if _WM is None:
        _WM = WhisperModel("medium", device="cpu", compute_type="int8")
    pcm = subprocess.run(["ffmpeg", "-v", "error", "-i", wav, "-ac", "1", "-ar", "16000", "-f", "s16le", "-"], capture_output=True).stdout
    a = np.frombuffer(pcm, np.int16).astype(np.float32) / 32768
    segs, _ = _WM.transcribe(a, language="en", word_timestamps=True, beam_size=5)
    heard = [(_re.sub(r"[^a-z']", "", w.word.lower()), w.start, w.end) for s_ in segs for w in s_.words]
    norm = lambda x: _re.sub(r"[^a-z']", "", x.lower())
    out, j = [], 0
    for word in expected:
        k = norm(word); hit = None
        for jj in range(j, min(len(heard), j + 3)):
            if heard[jj][0] == k:
                hit = jj; break
        if hit is not None:
            out.append(round(heard[hit][1], 3)); j = hit + 1
        else:
            out.append(None)
    # interpolate gaps
    known = [(i, t) for i, t in enumerate(out) if t is not None]
    for i, t in enumerate(out):
        if t is None and known:
            prev = max([k for k in known if k[0] < i], default=(None, 0.0), key=lambda k: k[0] or -1)
            nxt = min([k for k in known if k[0] > i], default=(None, None), key=lambda k: k[0] or 1e9)
            out[i] = round(prev[1] + 0.25 if nxt[1] is None else (prev[1] + nxt[1]) / 2, 3)
    return out


def english_lines(ep, en):
    """English read-aloud lines from audio.en: stem (blank spoken as "blank"), options, full correct sentence"""
    import math as _m
    blank = ep["question"].get("blank", "___")
    stem = ep["question"]["stem"]
    answer = ep["options"][ep["correct"]]["text"]
    base = {"lang": "en", "accent": en.get("accent", "en-US"), "speaker": en.get("speaker", "af_heart"),
            "speed": en.get("speed", 0.9), "gain_db": 20 * _m.log10(max(0.05, en.get("volume", 1.0))), "phonemes": en.get("phonemes", {})}
    t = en.get("timing", {})
    out = []
    for what in en.get("read", ["stem", "answer"]):
        if what == "passage" and ep["question"].get("passage"):  # reading: the passage first, then the question right after it
            p = ep["question"]["passage"]
            out.append({**base, "phase": "question", "offset": t.get("passageOffset", 10), "stretch": True, "role": "passage",
                        "align": p.split(), "text": p})
        elif what == "stem":
            out.append({**base, "phase": "question", "offset": t.get("stemOffset", 18), "stretch": "question" in en.get("stretch", ["question", "reveal"]),
                        "align": [("blank" if blank in w else w) for w in stem.split(" ")],
                        "text": __import__("re").sub(r"\s*" + __import__("re").escape(blank) + r"\s*", ", blank, ", stem)})
        elif what == "options":
            txt = ". ".join(f"{'ABCDE'[i]}: {o['text']}" for i, o in enumerate(ep["options"])) + "."
            out.append({**base, "phase": "options", "offset": t.get("optionsOffset", 10), "stretch": True, "role": "options",
                        "align": txt.split(), "marks": [k for k, w in enumerate(txt.split()) if __import__("re").fullmatch(r"[A-E]:", w)], "text": txt})
        elif what == "answer":
            if en.get("answerText"):  # reading / vocabulary: a spoken explanation line, not the stem → no karaoke
                out.append({**base, "phase": "reveal", "offset": t.get("answerOffset", 14), "stretch": "reveal" in en.get("stretch", ["question", "reveal"]),
                            "text": en["answerText"]})
            else:
                out.append({**base, "phase": "reveal", "offset": t.get("answerOffset", 14), "stretch": "reveal" in en.get("stretch", ["question", "reveal"]),
                            "align": [(answer if blank in w else w) for w in stem.split(" ")],
                            "text": stem.replace(blank, answer)})
    if en.get("dialogue"):  # listening: several speakers in one clip, played during the question phase
        out.append({**base, "phase": "question", "offset": t.get("dialogueOffset", 30), "stretch": True, "dialogue": en["dialogue"],
                    "gap": en.get("dialogueGap", 0.45), "text": " / ".join(d["text"] for d in en["dialogue"])})
    if en.get("replay"):  # listening: the key line again after the reveal (same speaker)
        r = en["replay"]
        out.append({**base, "phase": "reveal", "offset": t.get("replayOffset", 30), "stretch": True, "speaker": r["speaker"],
                    "accent": accent_of(r["speaker"]), "text": r["text"]})
    return out


def accent_of(voice):
    return "en-GB" if voice.startswith("b") else "en-US"


def tts(item, text, voice, wav):
    cmd = [sys.executable, "-I", os.path.join(os.path.dirname(__file__), "en_tts.py"), text, wav,
           "--accent", accent_of(voice), "--voice", voice, "--speed", str(item["speed"]), "--gain-db", str(item.get("gain_db", 0))]
    for w, ipa in (item.get("phonemes") or {}).items():
        cmd += ["--phoneme", f"{w}={ipa}"]
    run(cmd)


def dialogue_clip(item, wav, tmpdir):
    """render each line with its speaker, join with short gaps → one clip + line starts (seconds)"""
    import numpy as np
    parts, starts, t0 = [], [], 0.0
    gap = np.zeros((int(48000 * item["gap"]), 2), np.float32)
    for k, d in enumerate(item["dialogue"]):
        f = os.path.join(tmpdir, f"_line{k}.wav")
        tts(item, d["text"], d["speaker"], f)
        pcm = subprocess.run(["ffmpeg", "-v", "error", "-i", f, "-ac", "2", "-ar", "48000", "-f", "f32le", "-"], capture_output=True).stdout
        x = np.frombuffer(pcm, np.float32).reshape(-1, 2)
        if parts:
            parts.append(gap); t0 += len(gap) / 48000
        starts.append(round(t0, 3)); parts.append(x); t0 += len(x) / 48000
        os.remove(f)
    y = np.concatenate(parts)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", "48000", "-ac", "2", "-i", "-", wav], input=y.tobytes(), check=True)
    return starts


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("episode"); ap.add_argument("--media-dir", required=True); ap.add_argument("--out", required=True)
    ap.add_argument("--voice", default=os.path.expanduser("~/tools/piper/ar_JO-kareem-medium.onnx"))
    ap.add_argument("--speed", type=float, default=0.82, help="Piper length scale (<1 = faster)")
    ap.add_argument("--music", action="store_true", help="also generate an original music bed (tools/audio/compose_bed.py)")
    ap.add_argument("--text-only", action="store_true", help="no voice: on-screen text carries the explanation (use when no approved voice exists)")
    a = ap.parse_args()
    ep = json.load(open(a.episode, encoding="utf-8"))
    vo = [] if a.text_only else ep.pop("vo", [])
    ep.pop("vo", None)
    if not vo and not a.text_only:
        sys.exit("episode has no \"vo\" list (use --text-only for an on-screen-text version)")
    os.makedirs(a.media_dir, exist_ok=True)
    public = os.path.join("core", "remotion", "public")
    rel = os.path.relpath(a.media_dir, public)
    segs, need, per_opt = [], {}, int(ep.get("perOption") or 40)
    en = (ep.get("audio") or {}).get("en") or {}
    if en.get("enabled"):
        vo = vo + english_lines(ep, en)
    for i, item in enumerate(vo):
        raw, wav = os.path.join(a.media_dir, f"vo{i:02d}_raw.wav"), os.path.join(a.media_dir, f"vo{i:02d}.wav")
        if item.get("dialogue"):
            item["_lines"] = [{"at": round(s * FPS, 1), "label": d.get("label", d["speaker"])} for s, d in zip(dialogue_clip(item, wav, a.media_dir), item["dialogue"])]
        elif item.get("lang") == "en":
            tts(item, item["text"], item["speaker"], wav)
            if item.get("align"):
                wt = word_times(wav, item["align"])
                if wt:
                    item["_words"] = wt
        else:
            run([sys.executable, "-m", "piper", "-m", a.voice, "--length-scale", str(a.speed), "--sentence-silence", "0.1", "-f", raw],
                input=item["text"].encode("utf-8"))
            run(["ffmpeg", "-v", "error", "-y", "-i", raw, "-af", "highpass=f=80,loudnorm=I=-16:TP=-1.5:LRA=7,apad=pad_dur=0.05",
                 "-ar", "48000", "-ac", "2", wav])
            os.remove(raw)
        frames = math.ceil(duration(wav) * FPS)
        seg = {"src": f"{rel}/vo{i:02d}.wav", "phase": item["phase"], "frames": frames}
        prev = next((x for x in reversed(segs) if x["phase"] == item["phase"] and x.get("role") == "passage"), None)
        if prev and item.get("role") != "passage":  # the question line starts after the passage has been read (+0.6 s)
            item["offset"] = prev["offset"] + prev["frames"] + int(PASSAGE_GAP)
        if item.get("role"):
            seg["role"] = item["role"]
        if item["phase"] == "eliminate":
            seg["option"] = int(item["option"]); seg["offset"] = int(item.get("offset", 2))
            per_opt = max(per_opt, frames + seg["offset"] + 14)
        else:
            seg["offset"] = int(item.get("offset", LEAD))
            if item.get("lang"):
                seg["lang"] = item["lang"]
            if item.get("accent"):
                seg["accent"] = item["accent"]
            if item.get("_lines"):
                seg["lines"] = item["_lines"]
            if item.get("_words") and item.get("marks"):  # options read aloud: frame at which each letter is spoken → the option pops in then
                seg["marks"] = [round(item["_words"][k] * FPS, 1) for k in item["marks"]]
            elif item.get("_words"):
                seg["words"] = [round(x * FPS, 1) for x in item["_words"]]  # frames (30-f base) from segment start, one per stem word
            if item.get("stretch", True):
                need[item["phase"]] = max(need.get(item["phase"], 0), seg["offset"] + frames + TAIL.get(item["phase"], 18))
        segs.append(seg)
        print(f"  vo{i:02d} {item.get('lang','ar')} {item['phase']:<9} {frames/FPS:5.2f}s  {item['text'][:48]}")
    timing = dict(ep.get("timing") or {})
    for ph, n in need.items():
        timing[ph] = max(DEFAULTS[ph], n, timing.get(ph, 0))
    ep["timing"] = timing
    ep["perOption"] = per_opt
    ep["voiceover"] = {"segments": segs, "volume": 1.0} if segs else None
    total = sum(timing.get(k, v) for k, v in DEFAULTS.items()) + (len(ep["options"]) - 1) * per_opt + 15
    if a.music:
        bed = os.path.join(a.media_dir, "bed.wav")
        run([sys.executable, "-I", os.path.join(os.path.dirname(__file__), "compose_bed.py"), bed, "--seconds", f"{total / FPS + 0.5:.2f}"])
        ep["music"] = {"src": f"{rel}/bed.wav", "volume": 0.55}
    os.makedirs(os.path.dirname(os.path.abspath(a.out)), exist_ok=True)
    json.dump(ep, open(a.out, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    print(f"resolved props → {a.out}  (≈{total / FPS:.1f}s, perOption={per_opt}f)")


if __name__ == "__main__":
    main()
