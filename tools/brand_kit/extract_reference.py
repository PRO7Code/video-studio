#!/usr/bin/env python3
"""Extract DRAFT brand assets (character cut-out, logo, app mark, icons) from a brand reference board.

The reference board is a design reference only: outputs are drafts for layout/review until the brand
supplies final separated files. Crop boxes live in a JSON spec next to the brand (no media in git).

  python3 tools/brand_kit/extract_reference.py --ref board.png --spec brands/lef-step/reference-crops.json --out DIR
"""
import argparse, json, os
import numpy as np
import cv2
from PIL import Image, ImageFilter


def save_rgba(rgb, alpha, path, scale=1.0, sharpen=False):
    im = Image.fromarray(np.dstack([rgb, alpha]).astype(np.uint8), "RGBA")
    if scale != 1.0:
        # resize premultiplied to avoid dark/white fringes
        a = alpha.astype(np.float32) / 255.0
        pm = Image.fromarray((rgb * a[..., None]).astype(np.uint8))
        w, h = int(im.width * scale), int(im.height * scale)
        pm = np.asarray(pm.resize((w, h), Image.LANCZOS)).astype(np.float32)
        al = np.asarray(Image.fromarray(alpha.astype(np.uint8)).resize((w, h), Image.LANCZOS)).astype(np.float32)
        rgb2 = np.clip(pm / np.maximum(al[..., None] / 255.0, 1e-3), 0, 255)
        im = Image.fromarray(np.dstack([rgb2, al]).astype(np.uint8), "RGBA")
        if sharpen:
            r, g, b, a2 = im.split()
            rgbim = Image.merge("RGB", (r, g, b)).filter(ImageFilter.UnsharpMask(radius=1.6, percent=70, threshold=2))
            im = Image.merge("RGBA", (*rgbim.split(), a2))
    bbox = im.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox()
    off = (0, 0)
    if bbox:
        pad = 4
        off = (max(0, bbox[0] - pad), max(0, bbox[1] - pad))
        im = im.crop((off[0], off[1], min(im.width, bbox[2] + pad), min(im.height, bbox[3] + pad)))
    im.save(path, optimize=True)
    save_rgba.offset = off
    return im.size


def key_light(rgb, thresh=(14, 70), fill_holes=False, despeck=True):
    """alpha from distance to the (light) background estimated on the crop border; colour un-mixed."""
    border = np.concatenate([rgb[0], rgb[-1], rgb[:, 0], rgb[:, -1]]).astype(np.float32)
    bg = np.median(border, axis=0)
    f = rgb.astype(np.float32)
    d = np.sqrt(((f - bg) ** 2).sum(-1))
    a = np.clip((d - thresh[0]) / (thresh[1] - thresh[0]), 0, 1)
    if fill_holes:
        solid = (a > 0.5).astype(np.uint8)
        h, w = solid.shape
        flood = solid.copy()
        m = np.zeros((h + 2, w + 2), np.uint8)
        cv2.floodFill(flood, m, (0, 0), 2)
        holes = flood == 0  # not reached from border and not solid → enclosed
        a[holes] = 1.0
    fg = np.where(a[..., None] > 0.02, (f - (1 - a[..., None]) * bg) / np.maximum(a[..., None], 0.02), f)
    if fill_holes:
        fg[a >= 1.0] = f[a >= 1.0]
    # drop specks (label fragments, compression noise): keep components >= 4% of the largest
    n, lab, stats, _ = cv2.connectedComponentsWithStats((a > 0.3).astype(np.uint8))
    if despeck and n > 2:
        big = stats[1:, cv2.CC_STAT_AREA].max()
        keep = np.zeros(n, bool); keep[1:] = stats[1:, cv2.CC_STAT_AREA] >= 0.04 * big
        near = cv2.dilate(keep[lab].astype(np.uint8), np.ones((5, 5), np.uint8)) > 0
        a[~near] = 0
    return np.clip(fg, 0, 255), (a * 255)


def character(img, spec):
    x0, y0, x1, y1 = spec["box"]
    crop = img[y0:y1, x0:x1].copy()
    h, w = crop.shape[:2]
    cx, cy, r = spec["circle"]
    cx, cy = cx - x0, cy - y0
    yy, xx = np.mgrid[0:h, 0:w]
    dist = np.sqrt((xx - cx) ** 2 + (yy - cy) ** 2)
    mask = np.full((h, w), cv2.GC_PR_BGD, np.uint8)
    for poly in spec.get("probable_fg", []):
        cv2.fillPoly(mask, [np.array(poly, np.int32) - [x0, y0]], cv2.GC_PR_FGD)
    for poly in spec.get("sure_fg", []):
        cv2.fillPoly(mask, [np.array(poly, np.int32) - [x0, y0]], cv2.GC_FGD)
    for bx in spec.get("sure_bg", []):
        cv2.rectangle(mask, (bx[0] - x0, bx[1] - y0), (bx[2] - x0, bx[3] - y0), cv2.GC_BGD, -1)
    for poly in spec.get("sure_bg_poly", []):
        cv2.fillPoly(mask, [np.array(poly, np.int32) - [x0, y0]], cv2.GC_BGD)
    if spec.get("reject_blue"):  # the character has no blue: blue pixels are room/backdrop
        b, g, rr = crop[..., 0].astype(int), crop[..., 1].astype(int), crop[..., 2].astype(int)
        mask[(b > rr + 30) & (b > g + 5)] = cv2.GC_BGD
    if "reject_orange_below" in spec:  # board swoosh under the bust (orange, unlike the red keffiyeh)
        b, g, rr = crop[..., 0].astype(int), crop[..., 1].astype(int), crop[..., 2].astype(int)
        orange = (rr > 190) & (g > 95) & (g < 200) & (b < 110) & (yy > spec["reject_orange_below"] - y0)
        mask[cv2.dilate(orange.astype(np.uint8), np.ones((5, 5), np.uint8)) > 0] = cv2.GC_BGD
    mask[dist > r] = cv2.GC_BGD
    bgd, fgd = np.zeros((1, 65), np.float64), np.zeros((1, 65), np.float64)
    cv2.grabCut(crop, mask, None, bgd, fgd, 8, cv2.GC_INIT_WITH_MASK)
    m = np.where((mask == cv2.GC_FGD) | (mask == cv2.GC_PR_FGD), 1, 0).astype(np.uint8)
    # keep the largest component, close small gaps, soft 1.5 px edge
    n, lab, stats, _ = cv2.connectedComponentsWithStats(m)
    if n > 1:
        m = (lab == 1 + np.argmax(stats[1:, cv2.CC_STAT_AREA])).astype(np.uint8)
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
    flood = m.copy(); fm = np.zeros((h + 2, w + 2), np.uint8); cv2.floodFill(flood, fm, (0, 0), 2); m[flood == 0] = 1
    a = cv2.GaussianBlur(m.astype(np.float32), (0, 0), 1.2)
    a = np.clip((a - 0.15) / 0.7, 0, 1)
    a[dist > r - 1] = 0  # the board's circle cuts the body: that edge stays a clean cut
    rgb = cv2.cvtColor(crop, cv2.COLOR_BGR2RGB)
    return rgb, a * 255


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--ref", required=True)
    ap.add_argument("--spec", required=True)
    ap.add_argument("--out", required=True)
    args = ap.parse_args()
    spec = json.load(open(args.spec))
    os.makedirs(os.path.join(args.out, "icons"), exist_ok=True)
    bgr = cv2.imread(args.ref)
    rgb_all = cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB)
    report = {}
    c = spec["character"]
    rgb, a = character(bgr, c)
    sc = c.get("scale", 1.0)
    report["character.png"] = save_rgba(rgb, a, os.path.join(args.out, "character.png"), scale=sc)
    ox, oy = save_rgba.offset
    cx, cy, r = c["circle"]
    # the board's medallion circle in the cut-out's own pixels: templates draw the backing disc on it so the cut edge matches
    circle = [round((cx - c["box"][0]) * sc - ox, 1), round((cy - c["box"][1]) * sc - oy, 1), round(r * sc, 1)]
    for name, item in spec["keyed"].items():
        x0, y0, x1, y1 = item["box"]
        src = rgb_all[y0:y1, x0:x1].copy()
        for ex in item.get("erase", []):  # board decoration inside the box → paint with the border colour
            src[ex[1] - y0:ex[3] - y0, ex[0] - x0:ex[2] - x0] = np.median(np.concatenate([src[0], src[-1]]), axis=0)
        rgb, a = key_light(src, tuple(item.get("thresh", (14, 70))), item.get("fill_holes", False), item.get("despeck", True))
        path = os.path.join(args.out, name)
        report[name] = save_rgba(rgb, a, path, scale=item.get("scale", 1.0), sharpen=item.get("scale", 1.0) > 1)
    json.dump({"source": os.path.basename(args.ref), "status": "draft-from-reference", "characterCircle": circle, "files": report},
              open(os.path.join(args.out, "manifest.json"), "w"), indent=2)
    for k, v in report.items():
        print(f"{k:28s} {v[0]}x{v[1]}")


if __name__ == "__main__":
    main()
