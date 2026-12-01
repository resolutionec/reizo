# Tracing frames from photos: instructions and acceptable tolerances

> **In this repo:** this is the standard for every model traced from now on. The Node scripts it names (`tools/3d/enhance.mjs`, `photo-edge.mjs`, `check-trace.mjs`, `kit-trace.mjs` and the others) are part of the Resolution Eyecare export and are **not in this repo yet**; this repo's own tracing scripts are the Python ones in `tools/`. The accuracy figures in section 1 were measured on the Resolution Eyecare copies of M3171 and M5006, not on this site's copies, which predate that retrace (see `docs/rec-export/README.md`).

The rules developed on the Resolution Eyecare site (as of 2026-12-01). Section 9 of `docs/3d-configurator-guide.md` has the longer list of lessons learned.

## 1. Tolerances

### The standard
**Trace within 0.02 mm of the reference photo, on every model, new or revised.**
- Trace against **one colorway photo per model**, not all of them.
- **The lens edge is where the lens's color, or its clear area, ends:** the first step away from its white or even tint. A bevel outside that is built as a bevel, not as lens.
- At about 10 pixels per mm, 0.02 mm is 0.2 of a pixel, so points picked by eye are only a starting point.
- This is agreement **with the photo**. True size still depends on the scale taken from the spec.
- **Check it, don't assume it** (section 5).

### When a photo can't support it
Blurry or small photo, an edge hidden or against another part, an angled view that needs the camera solved: get as close as the photo allows, **say which parts fall short and by how much**, and record it in the model's notes. Never report the standard as met where it was not measured.

### What was reached on these two models (2026-11-29)
mm; typical (median) gap / worst 2 mm stretch, over the stretches the photo shows clearly.

| Model | Reference photo | Outer edge | Lens edge | Lens edge readable |
|---|---|---|---|---|
| M3171 | `m3171-front-black-gold.jpg` | 0.003 / 0.006 (49% of it readable) | 0.007 / 0.016 | 100% |
| M5006 | `m5006-front.jpg` | the lens is the outer edge | 0.006 / 0.015 | 63% |

### What falls short
| Part | Accuracy |
|---|---|
| Under the frame, where the floor shadow meets the edge | about 0.1 (M3171), about 0.2 (M5006), judged by eye |
| M3171 colored ring, inner edge | about 0.09 |
| Side views (temples), solved from one angled photo | roughly 0.1 to 0.4 |
| Other colorway photos compared with the reference one | differ by up to about 0.1 (not traced against) |
| Edges with something behind them (temple, nose pad, block) | not read; the line is carried across from either side |
| Engravings, end pieces, nose pads, hinges, temple tips, bridges | not measured |

**The reader itself:** on drawn test shapes it lands within 0.01 mm of the true edge when the picture is crisp, and within 0.04 mm when it is soft (1.2 px blur).

## 2. Before tracing
1. **Confirm rights.** Don't trace or copy another brand's design without the maker's permission.
2. **Get specs:** lens width (A), lens height (B), bridge, temple length, total width.
3. **Get photos** (full list in `docs/new-model-intake.md`): front straight on, side straight on, top down, back, and close-ups of every metal or decorated part. Shoot from 1.5 to 2 m and zoom in, in soft even light on a contrasting background, at full resolution.
4. **Study every photo first,** before tracing or modeling any part: darkened, with whites and blacks stretched, and by color strength.

   ```
   node ../tools/3d/enhance.mjs <photo> <out.png> [left top width height [scale]]
   ```
   - **Darkened:** bevels, grooves, rim lines and steps in pale areas stand out.
   - **Stretched:** faint boundaries in flat areas separate.
   - **Color strength:** separates a colored part from a gray, white or black one.

   These views are for **seeing**. Take measurements from the untouched pixels, so no adjustment moves an edge. Inverting adds nothing.

## 3. Tracing
**Order:** lenses, rim or eyewire, bridge, mounts and end pieces, temples, small hardware. Approve an overlay of the trace on the photo before building 3D.

**Scale and symmetry**
- Set mm per pixel so the traced lens width equals A, then check that the gap between the lenses equals the bridge. (M5006: A 46 gave bridge 22.0.) If they disagree, use a value between and say so.
- Check each photo's scale before tracing from it: one colorway photo can be sized differently from the rest.
- Trace both lenses, average where they agree, and mirror one. Where a temple or post hides an edge, use the other side.
- Fit the frame's center line first: it can sit a fraction of a pixel off the picture's center.
- Pixel number `i` covers `i` to `i + 1`, so its center is `i + 0.5`. Counting the other way moved one bridge 0.05 mm.

**Reading edges** (`tools/3d/photo-edge.mjs`)
| Edge | How it is read |
|---|---|
| Part against white background | The first crossing, from the white side, of the level halfway to the part; counted only where the steepest step agrees within a pixel |
| Between two parts | The steepest step in the right direction, only where there is one clear step |
| Lens edge | Read from inside the lens outward, where its color or clear area ends (rule per lens in `lens-spec.mjs`) |

**Traps**
- **Floor shadow:** don't let the reader follow it. It makes lumpy edges that still score well. Read under the frame only where clean white shows; otherwise place the points by eye and hold them.
- **Behind the lens:** a temple showing through pulls the trace off. Mark that stretch and carry the line across it.
- **Beside nose pads:** the rim usually passes in front of them. Measure row by row on an enlarged photo; don't guess.
- **Reflections:** a light patch is not always a part. If the same band runs on along the next surface, it is a reflection.
- **Red markup lines** on a screenshot are a highlight, not a trace, unless the person says "trace this".

**Smoothing**
- Raw pixel traces are jagged: resample evenly along the line, smooth along the contour (Gaussian, about 3 to 7 px), simplify, then 2 or 3 Chaikin passes.
- Smoothing must stay inside the tolerance: ease off where it pulls the line off the measured edge.
- An edge that meets the mirror axis is splined together with its mirror image, then cut to one half, or the halves meet in a notch.
- Take outline, cut-outs and engraving from the same photo and the same half.
- Cut-outs must sit fully inside the outline, or the 3D extrusion silently drops the hole.
- Rounded cast parts, knobs and screws are **built** as smooth solids; trace them only for size and position.

## 4. Parts a photo doesn't show
- **Temples (default):** side view, nearly level, bend down behind the ear, tip about level with the bottom of the lens. Top view, straight back, then the last 40 to 55 mm turn inward about 6 mm. Never splay outward.
- **Nose pad (default):** the M3171's teardrop, about 5.9 wide, 12.0 long, 1.05 thick, narrow at the top and fuller below, with rounded edges (`padShape()` in the viewer). Position, angle, finish and mounting still come from the frame's own photos.
- Say which parts were estimated.

## 5. Checking accuracy
The check reads the photo across each finished outline (after smoothing and conversion to mm) about every 2 px and averages the two halves.

For these two models, from the `web` folder (needs Node and `npm install sharp`):

```
node ../tools/3d/check-trace.mjs <output folder> m3171 m5006
```

Always name the models: the script also lists others from the source project, whose files are not in this package.

| In the report | Meaning |
|---|---|
| read % | how much of the outline the photo shows clearly |
| median | typical gap |
| 90% | nine points in ten are within this |
| within .02 | share meeting the standard |
| worst stretch | the largest typical gap over about 2 mm of outline: a real shape error, not one stray pixel |

Pictures: dots are green up to 0.02 mm, yellow up to 0.05, orange up to 0.1, red beyond; gray could not be read.

**Then look at the whole outline over the photo** (`<model>-review-top.png` and `-review-bottom.png`). The numbers leave out whatever can't be read, **including a trace more than about 0.7 mm off**. A 1.2 mm error once passed on numbers alone.

## 6. Retracing these two models
From the `web` folder:

| Command | Does |
|---|---|
| `node ../tools/3d/kit-trace.mjs` | Moves both front outlines onto their photos and writes them into the viewer. Starts from the kept originals (`assets/3d/<model>/kit-trace.json`) |
| `node ../tools/3d/m3171-tip.mjs [check.png]` | Rebuilds the M3171's stepped temple tips from the side photo |
| `node ../tools/3d/fix-m5006-slots.mjs` | Rebuilds the M5006 bridge's open slots |

These **overwrite `web/public/3d/eyewear-viewer.js`**, so keep a copy. Then bump the viewer's version number.

The viewer turns each half of the front a few degrees, so the stored outline is the one that **appears** on the photo's edge when seen straight on (`SEEN` in `kit-trace.mjs`).

**A new frame** needs its own entry in `check-trace.mjs` (`models()`) and `lens-spec.mjs`, and its own trace script built on `photo-edge.mjs` (`snap`, `traceLens`).

## 7. Review
1. Render the same angle as the reference photo, and at least two others, before answering a correction.
2. Keep a zoomable inspection view for close checks.
3. Compare every colorway by eye.
4. Report what was fixed, what still falls short, and by how much.
