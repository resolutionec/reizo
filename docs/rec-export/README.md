# Matsuda M3171 and M5006: 3D viewer, tracing instructions and tolerances

Exported 2026-12-01 from the Resolution Eyecare site. It holds the current version of both models, including the 2026-11-29 retrace of the front outlines and the M3171's stepped temple tips. The older `eyewear-3d-kit` does not have these changes.

The `.md` files describe the work; the 3D models themselves are in `web/public/3d/`. Move the **whole folder** (or the zip) to the other project.

## Read in this order
| File | What it is |
|---|---|
| `INSTALL-VIEWER.md` | How to put the two 3D models on another site |
| `TRACING-AND-TOLERANCES.md` | How to trace from photos, and the accuracy required |
| `CLAUDE-3d-rules.md` | Rules to paste into the other project's `CLAUDE.md` |
| `docs/3d-configurator-guide.md` | All 3D settings and lessons learned (section 9) |
| `docs/new-model-intake.md` | Photos and specs to collect for a new frame |
| `docs/trace-accuracy.md` | Measured accuracy of every model in the source project |
| `assets/3d/m3171/HANDOFF.md` | Changes made to the M3171 |

## Other contents
| Folder | What it is |
|---|---|
| `web/public/3d/` | The viewer (`eyewear-viewer.js`, both models inside it) and its copy of three.js r160 |
| `web/public/demo.html` | A plain test page with a model switch, color swatches and part buttons |
| `web/public/images/` | Product pictures for each colorway, and the measurement drawings |
| `web/src/` | The React / Next.js wrapper and its styles (only needed on a React site) |
| `tools/3d/` | Tracing and accuracy-check scripts (Node) |
| `assets/3d/`, `eyewear-3d-kit/` | The reference photos and original numbers the scripts read |

The folders sit where they did in the source project, so the scripts run without edits.

## Try it first
From this folder:

```
npx serve web/public
```

Open `/demo.html` at the address it prints. Opening the file directly from disk will not work.

## Prompt for Claude Code in the other project
Copy this folder into the project, then paste:

> Read `eyewear-3d-M5006-M3171/README.md`, `INSTALL-VIEWER.md`, `CLAUDE-3d-rules.md` and `docs/3d-configurator-guide.md` first. Install the M3171 and M5006 3D viewer into this site exactly as described: copy `web/public/3d/` unchanged so it is served at `/3d/`, add the host styles and the page contract, and merge `CLAUDE-3d-rules.md` into this project's CLAUDE.md. Don't re-model or edit the geometry. Put the viewer in [WHERE], showing [M3171 / M5006 / both], styled to match this site. Then check the browser console for errors and compare it with `demo.html` at 1280 and 390 px wide, with no sideways scrolling.

## Rights
The M3171 and M5006 shapes, engravings and photos come from the maker's photos, used under **Reizo's reseller permission** (as the original kit records). Use the models and pictures only where that permission applies. If the other project belongs to a different business, confirm it is covered before publishing. The code can be reused for any frame you have rights to.
