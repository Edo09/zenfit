#!/usr/bin/env python
"""Trace the muscle-map artwork into per-region SVG paths.

Writes src/components/body-map/shapes.ts: one combined path per body region and
view (front/back) plus the grey silhouette (head, hands, feet, knees). The app's
BodyMap component draws those paths and colors them from the theme, so the
artwork follows light/dark and can be tapped per region.

    python scripts/body-map/trace-body-map.py            # regenerate shapes.ts
    python scripts/body-map/trace-body-map.py --debug    # also write debug.png with shape ids

Needs numpy and opencv-python-headless (pip install numpy opencv-python-headless;
use --libs <dir> if they live in a scratch folder). Do not hand-edit shapes.ts.

HOW IT WORKS. The source is a 315x270 picture with three flat colors (slate
background, grey silhouette, blue muscles) plus antialiasing. Each pixel is
unmixed into how much background / grey / blue it contains (barycentric
coordinates), the coverage maps are upscaled 4x, and every region is cut at 50%
coverage, which gives clean sub-pixel edges with no halo. Each blue blob (one
muscle) is traced, smoothed and simplified.

LABELS. REGIONS below maps traced shape ids to the six regions the app uses
(chest, back, shoulders, arms, core, legs: the same groups as the AI focus
options and the Progress tab). Ids come from contour order in THIS source image;
if the artwork changes, run --debug and re-label from the numbered overlay.
"""
import argparse
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))

REGIONS = {
    "chest": [66, 65, 54, 53],
    "shoulders": [70, 69, 68, 67],
    "arms": [59, 62, 61, 41, 42, 64, 63, 55, 57, 51, 52, 40, 39, 35, 34],
    "core": [58, 56, 46, 45, 37, 36, 31, 30, 47, 48, 38, 49, 50, 26, 25],
    "back": [73, 74, 72, 71, 60, 43, 44, 33, 32, 29],
    "legs": [24, 23, 22, 21, 16, 15, 8, 7, 6, 5, 28, 27, 19, 20, 18, 17, 12, 11, 14, 13, 10, 9, 4, 1, 2, 3],
}
EXPECTED_SHAPES = 74

# Anchor shapes: (id, approx centroid x, y). Guards against ids shifting if the
# source image or the tracing parameters change.
ANCHORS = [(66, 80.3, 57.7), (65, 102.2, 57.8), (71, 257.9, 65.9), (28, 236.7, 121.6), (24, 74.9, 143.9)]

VIEW_W = 130  # width of each figure's viewBox, centered on the figure
UP = 4  # upscale factor for sub-pixel edges


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--src", default=os.path.join(HERE, "source.png"))
    ap.add_argument("--out", default=os.path.join(ROOT, "src", "components", "body-map", "shapes.ts"))
    ap.add_argument("--libs", default=None, help="extra sys.path entry holding numpy/cv2")
    ap.add_argument("--debug", action="store_true", help="write debug.png next to this script")
    args = ap.parse_args()
    if args.libs:
        sys.path.insert(0, args.libs)
    import cv2
    import numpy as np

    img = cv2.imread(args.src, cv2.IMREAD_COLOR)
    if img is None:
        sys.exit(f"cannot read {args.src}")
    img = img[:, :, ::-1].astype(np.float64)
    H, W = img.shape[:2]

    bg = np.array([0x1E, 0x29, 0x3B], dtype=np.float64)
    grey = np.array([0x33, 0x41, 0x55], dtype=np.float64)
    blue = np.array([0x3B, 0x82, 0xF6], dtype=np.float64)
    basis = np.vstack([np.stack([bg, grey, blue], axis=1), np.ones((1, 3))])
    pix = np.concatenate([img.reshape(-1, 3), np.ones((H * W, 1))], axis=1)
    w = np.clip(pix @ np.linalg.pinv(basis).T, 0, 1)
    w /= np.maximum(w.sum(axis=1, keepdims=True), 1e-9)
    big = cv2.resize(w.reshape(H, W, 3), (W * UP, H * UP), interpolation=cv2.INTER_CUBIC)

    def clean(mask, min_area):
        n, lab, stats, _ = cv2.connectedComponentsWithStats(mask, connectivity=8)
        out = np.zeros_like(mask)
        for i in range(1, n):
            if stats[i, cv2.CC_STAT_AREA] >= min_area:
                out[lab == i] = 1
        return out

    blue_mask = clean((big[:, :, 2] > 0.5).astype(np.uint8), 60 * UP * UP // 4)
    grey_mask = clean((big[:, :, 1] > 0.5).astype(np.uint8), 12 * UP * UP)

    def smooth_closed(pts, sigma):
        n = len(pts)
        if n < 8:
            return pts
        k = int(sigma * 3) * 2 + 1
        ker = cv2.getGaussianKernel(k, sigma).reshape(-1)
        pad = k // 2
        ext = np.concatenate([pts[-pad:], pts, pts[:pad]], axis=0)
        return np.stack([np.convolve(ext[:, 0], ker, mode="valid"), np.convolve(ext[:, 1], ker, mode="valid")], axis=1)

    def ring(cnt):
        pts = smooth_closed(cnt.reshape(-1, 2).astype(np.float64), 2.0)
        approx = cv2.approxPolyDP(pts.astype(np.float32).reshape(-1, 1, 2), 1.6, True).reshape(-1, 2)
        return None if len(approx) < 3 else approx / UP  # back to source pixels

    def trace(mask, first_id):
        contours, hier = cv2.findContours(mask, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
        shapes, nid = [], first_id
        for i, hh in enumerate(hier[0]):
            if hh[3] != -1:
                continue
            area = cv2.contourArea(contours[i]) / (UP * UP)
            if area < 8:
                continue
            rings = [ring(contours[i])]
            for j, h2 in enumerate(hier[0]):  # holes
                if h2[3] == i and cv2.contourArea(contours[j]) / (UP * UP) >= 3:
                    rings.append(ring(contours[j]))
            rings = [r for r in rings if r is not None]
            if not rings:
                continue
            m = cv2.moments(contours[i])
            cx = m["m10"] / m["m00"] / UP
            cy = m["m01"] / m["m00"] / UP
            shapes.append({"id": nid, "cx": cx, "cy": cy, "area": area, "rings": rings, "contour": contours[i]})
            nid += 1
        return shapes

    muscles = trace(blue_mask, 1)
    body = trace(grey_mask, 1000)
    if len(muscles) != EXPECTED_SHAPES:
        sys.exit(f"expected {EXPECTED_SHAPES} muscle shapes, traced {len(muscles)}; re-label REGIONS")
    by_id = {m["id"]: m for m in muscles}
    for sid, ax, ay in ANCHORS:
        m = by_id[sid]
        if abs(m["cx"] - ax) > 2 or abs(m["cy"] - ay) > 2:
            sys.exit(f"shape {sid} moved ({m['cx']:.1f},{m['cy']:.1f}) vs ({ax},{ay}); re-label REGIONS")
    assigned = [i for ids in REGIONS.values() for i in ids]
    if sorted(assigned) != sorted(by_id):
        sys.exit("REGIONS must assign every traced muscle exactly once")
    region_of = {i: r for r, ids in REGIONS.items() for i in ids}

    # --- per-view framing: each figure gets the same-size box, centered on itself
    def view_of(s):
        return "front" if s["cx"] < W / 2 else "back"

    frames = {}
    for view in ("front", "back"):
        pts = np.concatenate([r for s in muscles + body if view_of(s) == view for r in s["rings"]])
        frames[view] = {
            "cx": (pts[:, 0].min() + pts[:, 0].max()) / 2,
            "y0": pts[:, 1].min(),
            "y1": pts[:, 1].max(),
        }
    top = min(f["y0"] for f in frames.values()) - 2
    height = int(np.ceil(max(f["y1"] for f in frames.values()) + 2 - top))

    def path_for(shapes, view):
        dx = frames[view]["cx"] - VIEW_W / 2
        out = []
        for s in shapes:
            for r in s["rings"]:
                pts = r - np.array([dx, top])
                out.append("M" + "L".join(f"{x:.1f} {y:.1f}" for x, y in pts) + "Z")
        return "".join(out)

    figures = {}
    for view in ("front", "back"):
        figures[view] = {
            "silhouette": path_for([s for s in body if view_of(s) == view], view),
            "regions": {
                r: path_for([s for s in muscles if view_of(s) == view and region_of[s["id"]] == r], view)
                for r in REGIONS
            },
        }

    def ts_string(s):
        return '"' + s.replace("\\", "\\\\").replace('"', '\\"') + '"'

    lines = [
        "/* GENERATED by scripts/body-map/trace-body-map.py. Do not edit by hand.",
        " *",
        " * The muscle-map artwork traced to vector paths: one combined path per body",
        " * region and view, plus the grey silhouette (head, hands, feet, knees). Both",
        f" * views share a {VIEW_W} x {height} viewBox. Regions are the six groups the app uses",
        " * everywhere: the AI focus options and the Progress muscle data.",
        " */",
        "",
        'export type BodyRegion = "chest" | "back" | "shoulders" | "arms" | "core" | "legs";',
        'export type BodyView = "front" | "back";',
        "",
        "export const BODY_REGIONS: readonly BodyRegion[] = [" + ", ".join(f'"{r}"' for r in REGIONS) + "];",
        "",
        f"export const BODY_VIEWBOX = {{ width: {VIEW_W}, height: {height} }} as const;",
        "",
        "export const BODY_FIGURES: Record<",
        "  BodyView,",
        "  { silhouette: string; regions: Record<BodyRegion, string> }",
        "> = {",
    ]
    for view in ("front", "back"):
        lines.append(f"  {view}: {{")
        lines.append(f"    silhouette: {ts_string(figures[view]['silhouette'])},")
        lines.append("    regions: {")
        for r in REGIONS:
            lines.append(f"      {r}: {ts_string(figures[view]['regions'][r])},")
        lines.append("    },")
        lines.append("  },")
    lines.append("};")
    lines.append("")
    os.makedirs(os.path.dirname(args.out), exist_ok=True)
    with open(args.out, "w", encoding="utf-8", newline="\n") as f:
        f.write("\n".join(lines))
    size = os.path.getsize(args.out)
    print(f"wrote {args.out} ({size / 1024:.1f} KB): {len(muscles)} muscles, {len(body)} silhouette parts, viewBox {VIEW_W}x{height}")

    if args.debug:
        S = 3
        dbg = np.full((H * S, W * S, 3), (0x3B, 0x29, 0x1E), dtype=np.uint8)
        cs, _ = cv2.findContours(grey_mask, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
        cv2.drawContours(dbg, [(c * S // UP).astype(np.int32) for c in cs], -1, (0x55, 0x41, 0x33), -1)
        rng = np.random.RandomState(7)
        for m in muscles:
            col = tuple(int(v) for v in cv2.cvtColor(np.uint8([[[rng.randint(0, 180), 200, 230]]]), cv2.COLOR_HSV2BGR)[0][0])
            cv2.drawContours(dbg, [(m["contour"] * S // UP).astype(np.int32)], -1, col, -1)
        for m in muscles:
            p = (int(m["cx"] * S) - 8, int(m["cy"] * S) + 4)
            cv2.putText(dbg, str(m["id"]), p, cv2.FONT_HERSHEY_SIMPLEX, 0.38, (0, 0, 0), 2, cv2.LINE_AA)
            cv2.putText(dbg, str(m["id"]), p, cv2.FONT_HERSHEY_SIMPLEX, 0.38, (255, 255, 255), 1, cv2.LINE_AA)
        path = os.path.join(HERE, "debug.png")
        cv2.imwrite(path, dbg)
        print("wrote", path)


if __name__ == "__main__":
    main()
