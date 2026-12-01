# Resolution Eyecare export (2026-12-01): how it relates to this repo

These files came from the Resolution Eyecare site's export of the M3171 and M5006 viewer. They are kept here as reference. The rules from them are merged into `CLAUDE.md`, `docs/3d-configurator-guide.md` (section 10) and `docs/TRACING-AND-TOLERANCES.md`.

| Topic | Export | This repo | Status |
|---|---|---|---|
| Model versions | Front outlines retraced 2026-11-29 to 0.02 mm; M3171 stepped temple tips | Earlier traces (before that retrace) | **This repo's models are older.** To update, add the export's `web/public/3d/eyewear-viewer.js` and port its geometry |
| Trace accuracy standard | 0.02 mm against one colorway photo, measured | Not measured | Adopted as the standard from now on |
| Lens edge | Where the lens color or clear area ends; bevel built separately | Outer polished edge (guide §9.1, old) | Guide updated to the export's rule |
| Logarithmic depth buffer | Off in the exported viewer (leave it off there) | On in this site's renderer | Both stand: each viewer keeps its own setting |
| three.js loading | Local copy at `/3d/three/`, no CDN | jsDelivr via import map | Either works; keep this site as is |
| Default nose pad | M3171 teardrop when photos don't show the shape | Not stated | Adopted |
| Text on renders | No model numbers, size lines, color codes or printed brand names; logos and engraving stay | Not stated (none rendered) | Adopted |
| Photo study first | Darkened / stretched / color-strength views before tracing | Not stated | Adopted (tool not in this repo yet) |
| React / Next.js wrapper | `KitView`, `ViewerStage`, `motion.ts`, `framing.ts` | Plain HTML site | Not needed here |
| Tools | Node scripts in `tools/3d/` | Python scripts in `tools/` | Node scripts not in this repo yet |
