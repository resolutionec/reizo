# Resolution Eyecare export (2026-12-01): how it relates to this repo

These files came from the Resolution Eyecare site's export of the M3171 and M5006 viewer. They are kept here as reference. The rules from them are merged into `CLAUDE.md`, `docs/3d-configurator-guide.md` (section 10) and `docs/TRACING-AND-TOLERANCES.md`.

| Topic | Export | This repo | Status |
|---|---|---|---|
| Model versions | Front outlines retraced 2026-11-29 to 0.02 mm; M3171 stepped temple tips | **Same as the export since 2026-12-01** | The export's viewer is now `3d/eyewear-viewer.js`; only its five import lines changed |
| Trace accuracy standard | 0.02 mm against one colorway photo, measured | Not measured | Adopted as the standard from now on |
| Lens edge | Where the lens color or clear area ends; bevel built separately | Outer polished edge (guide §9.1, old) | Guide updated to the export's rule |
| Logarithmic depth buffer | Off in the exported viewer | Off (this site now runs the exported viewer) | Leave it off |
| three.js loading | Local copy at `/3d/three/`, no CDN | jsDelivr via import map; the viewer's imports were changed to `three` / `three/addons/` | Keep |
| Default nose pad | M3171 teardrop when photos don't show the shape | Not stated | Adopted |
| Text on renders | No model numbers, size lines, color codes or printed brand names; logos and engraving stay | Not stated (none rendered) | Adopted |
| Photo study first | Darkened / stretched / color-strength views before tracing | Not stated | Adopted (tool not in this repo yet) |
| React / Next.js wrapper | `KitView`, `ViewerStage`, `motion.ts`, `framing.ts` | Plain HTML site | Not needed here |
| Tools | Node scripts in `tools/3d/` | Python scripts in `tools/` | Node scripts not in this repo yet |

## M3171 files (`assets/3d/m3171/`, added 2026-12-01)
- `HANDOFF.md`: the Resolution Eyecare changes to M3171: front outline and lens edge retraced (2026-11-29), and stepped temple tips (inside the teardrop the outer face drops 0.45 mm to a dark floor about 0.45 mm wide, longer past the opening's point toward the hinge, with a fine bright lip; the inner face stays gold with the same see-through opening).
- `kit-trace.json`: the kit's numbers **before** that retrace. Checked: identical to this site's current M3171 geometry (WIRE, EN_OUT, LENS, EN_IN and the temple cutout match to 0.000 mm). So this site is exactly the pre-retrace version.
- `trace-map.json`: where the front photo sits for the retrace scripts: 10.8932 px/mm, centre (799.865, 364.267) on `m3171-front-black-gold.jpg` at 1600 px wide.
- **Still missing to port the retrace:** the retraced numbers themselves. They live in the export's `web/public/3d/eyewear-viewer.js` (and the tip floor outline `GEO.TEMPLE.floor`); neither is in these files.

- 2026-12-01: `assets/3d/m5006/` holds the M5006 `kit-trace.json` (pre-retrace lens outline) and `trace-map.json` (11.2511 px/mm, centre (800.115, 384.086) on `m5006-front.jpg`). The retraced numbers are inside `3d/eyewear-viewer.js`.
