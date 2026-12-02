# 3D eyewear model rules (portable)

Paste this into the new project's `CLAUDE.md`. Copy `docs/` and `TRACING-AND-TOLERANCES.md` into the project and adjust the paths below if they move.

**Read `docs/3d-configurator-guide.md` before touching any 3D model, material, viewer or motion.** It records every setting, the mobile-rendering lessons and the lessons learned (section 9). The key settings for new models:
- no `transmission` for crystal acetate;
- keep inlays ≥ 0.09 mm proud;
- camera near 8 / far 1200;
- logarithmic depth buffer;
- polygonOffset on metal.

**M3171 and M5006 viewer (`web/public/3d/eyewear-viewer.js`):** use it as shipped, including its renderer settings (its logarithmic depth buffer is off; leave it). Do not change its geometry numbers, except to meet the trace standard below or for a change the owner asks for.

**Trace accuracy: trace within 0.02 mm of the reference photos, on every model, new or revised.** Method: `TRACING-AND-TOLERANCES.md`.
- Trace against **one colorway photo** per model.
- **The lens edge is where the lens's color, or its clear area, ends.** A bevel outside it is drawn as a bevel.
- Check it, don't assume it: measure the photo's edge to a fraction of a pixel, about every 2 px along each traced edge, and compare it with the finished outline after smoothing. Then look at the whole outline over the photo.
- Where a photo can't support that, get as close as it allows and tell the owner which parts fall short and by how much.

**Before tracing or modeling any part:** look at its photos darkened, with the whites and blacks stretched, and by color strength (`tools/3d/enhance.mjs`). Measure from the untouched pixels.

**Default temple shape (apply to every new model unless the user says otherwise):**
- Side view: temples run nearly level from the hinge, bend down behind the ear, and the tip ends about level with the bottom of the lens.
- Top view: temples run straight back (no outward splay), then the last ~40–55 mm taper inward ~6 mm so the tips wrap behind the head and rest above the mastoid bone. Use a smooth quadratic onset, e.g. `wrap(u) = u>78 ? -6*((u-78)/58)**2 : 0` (u = mm back from the hinge, negative = inward), scaled to the temple length.

**Default nose pad shape:** when the photos don't show a frame's nose pad shape clearly, use the M3171's, unless the user says otherwise: a teardrop plate, narrow at the top, fuller in the lower half, about 5.9 wide × 12.0 long × 1.05 mm thick, flat with rounded edges (`padShape()` in the viewer). Take position, angle, finish and mounting hardware from the frame's own photos.

**Callout camera views (every model, unless the user says otherwise):** when a part is selected on a product page, the model turns to that part's view. Bridge: straight on, `[0,0,1]`. Lens: 45° from the front-left with the near temple in view, `[-1,.12,1]`. The selected part is highlighted, lenses included (brass outline around the lens edge plus a soft glow). Directions are camera offsets from the model's centre in `VIEWS`, front = +z.

**3D renders: no model number, size line or color code,** on any model in any color, even where the product photos show them, and no other white lettering. A brand name printed inside the temples counts as text and is left off. Logo marks stay, white ones too, and so do engraved metal patterns.

**Process:**
- New models start from `docs/new-model-intake.md`: confirm rights, specs and the full photo set before tracing.
- Don't trace or copy other brands' frame designs without the maker's permission.
- Verify visual changes by rendering in headless Chrome (desktop 1280 and mobile 390) before publishing, and check for horizontal overflow.
- Test with the site's real web fonts loaded (route the Google Fonts request to local `@fontsource` copies; `tools/test/real-fonts.js` does this). Headless Chrome without them uses a stand-in typeface, and text measurements are off by a few pixels.
