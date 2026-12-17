// Layout audit (runs in the render browser). Every visible block is tagged data-zone="name"; at a settled frame the
// audit fails the render when a block leaves the canvas / safe band, two blocks overlap, a block spills out of the
// block it sits in, or text is cut off (data-clip). Used by `step_series.py audit` and before every final export.
import type { V54Config } from "./model";

type Box = { name: string; el: HTMLElement; x0: number; y0: number; x1: number; y1: number; ok: string[] };
const opacityOf = (el: HTMLElement, root: HTMLElement) => {
  let o = 1;
  for (let e: HTMLElement | null = el; e && e !== root.parentElement; e = e.parentElement) o *= Number(getComputedStyle(e).opacity || 1);
  return o;
};

export const runLayoutAudit = (root: HTMLElement, cfg: V54Config): string[] => {
  const a = cfg.audit, tol = a.tolerance;
  const r = root.getBoundingClientRect();
  const k = r.width / cfg.canvas.width; // preview scaling
  const box = (el: HTMLElement, name: string): Box => {
    const b = el.getBoundingClientRect();
    return { name, el, x0: (b.left - r.left) / k, y0: (b.top - r.top) / k, x1: (b.right - r.left) / k, y1: (b.bottom - r.top) / k, ok: (el.dataset.overlapOk ?? "").split(/\s+/).filter(Boolean) };
  };
  const visible = (el: HTMLElement) => !el.closest("[data-audit-skip]") && opacityOf(el, root) >= a.minOpacity;
  const zones = Array.from(root.querySelectorAll<HTMLElement>("[data-zone]")).filter(visible).map((el) => box(el, el.dataset.zone!)).filter((b) => b.x1 - b.x0 > 1 && b.y1 - b.y0 > 1);
  const out: string[] = [];
  const f = (n: number) => Math.round(n);
  for (const z of zones) {
    if (z.x0 < a.minX - tol || z.x1 > a.maxX + tol || z.y0 < a.minY - tol || z.y1 > a.maxY + tol)
      out.push(`${z.name} outside the safe band [${f(z.x0)},${f(z.y0)} → ${f(z.x1)},${f(z.y1)}]`);
    const host = z.el.parentElement?.closest<HTMLElement>("[data-zone]");
    const hz = host && zones.find((x) => x.el === host);
    if (hz && (z.x0 < hz.x0 - tol || z.x1 > hz.x1 + tol || z.y0 < hz.y0 - tol || z.y1 > hz.y1 + tol))
      out.push(`${z.name} spills out of ${hz.name} by ${f(Math.max(hz.x0 - z.x0, z.x1 - hz.x1, hz.y0 - z.y0, z.y1 - hz.y1))}px`);
  }
  for (let i = 0; i < zones.length; i++)
    for (let j = i + 1; j < zones.length; j++) {
      const p = zones[i], q = zones[j];
      if (p.el.contains(q.el) || q.el.contains(p.el) || p.ok.includes(q.name) || q.ok.includes(p.name) || p.ok.includes("*") || q.ok.includes("*")) continue;
      const w = Math.min(p.x1, q.x1) - Math.max(p.x0, q.x0), h = Math.min(p.y1, q.y1) - Math.max(p.y0, q.y0);
      if (w > tol && h > tol) out.push(`${p.name} overlaps ${q.name} (${f(w)}×${f(h)}px)`);
    }
  for (const el of Array.from(root.querySelectorAll<HTMLElement>("[data-clip]")).filter(visible)) {
    if (el.scrollHeight > el.clientHeight + tol || el.scrollWidth > el.clientWidth + tol)
      out.push(`${el.dataset.clip} text is cut off (${el.scrollWidth}×${el.scrollHeight} in ${el.clientWidth}×${el.clientHeight})`);
  }
  return out;
};
