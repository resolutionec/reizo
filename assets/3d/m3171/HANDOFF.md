# Matsuda M3171: notes on changes to the kit model

The model is the kit's (`web/public/3d/eyewear-viewer.js`). `kit-trace.json` keeps the kit's own numbers; `trace-map.json` places the front photo.

- Front outline and lens edge retraced, 2026-11-29 (`tools/3d/kit-trace.mjs`; `docs/trace-accuracy.md`).
- **Stepped temple tips** (owner, 2026-11-29, reference: close-ups with the near tip circled): inside the teardrop the outer face drops 0.45 mm to a dark floor (about 0.45 mm wide, longer past the opening's point toward the hinge) with a fine bright lip; the inner face is gold with the same see-through opening. Both outlines come from the kit's side photo (`tools/3d/m3171-tip.mjs`, `GEO.TEMPLE.hole` and `.floor`); the step took the photo's outline in place of the kit's teardrop. The finish is the same in all four colorways: only the antique gold has a photo showing it.
