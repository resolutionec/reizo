# Reizo — gallery website

Site for Reizo (OEM/ODM manufacturer & distributor), built as a replica of the Pro-Vision gallery layout. Single `index.html`, hash routes, Lenis smooth scroll.

## 3D model
Model M3171 (titanium round optical frame) is hand-built in Three.js r160 from the reference photos: right lens traced from the black/gold front photo (0.04896 mm/px) and mirrored; bridge outline and engraving traced from the same photo; temple profile from the side photo. Specs: A 48 · DBL 23 · temple 145 · width ≈132 (B to confirm).

Colourways (fixed SKUs): Teal / Antique Gold (default), Black / Gold, Black / Silver, Navy / Antique Silver.

Tracing scripts: `tools/*.py`. Model code: `3d/eyewear-viewer.js` (both models; the Resolution Eyecare export of 2026-12-01, see `docs/rec-export/`). Serve over HTTP to test.

## Vesper inspect page
`#inspect-vesper` (linked from the Acetate room) is a close-inspection viewer: `3d/vesper-viewer.js` loads `assets/3d/vesper/vesper.glb` (quantized GLB in metres, one mesh per named part: front, temple, core, lens, inlay_bridge, inlay_corner, hinge). The model is built from the factory DWG, not traced from photos. It loads only when the page is opened, has no auto-rotate, and draws only when something moves. Colorways are set in `WAYS`, camera views in `VIEWS`. Bump `?v=` on the script and the GLB when they change, and update `data-bytes` with the GLB's size. Concept until confirmed: colors, silver finish, rib size, hinge detail.

## Placeholders to replace
Contact email (`info@reizo.example`; no public address or phone), Atelier location/founded and portrait, Process step 01 and FAQ copy (still reseller wording), tagline, other collection works and an optical acetate photo.

## Testing
Check visual changes in headless Chrome (Playwright, SwiftShader WebGL) at desktop 1280 px and mobile 390 px, and check for horizontal overflow. Serve the folder over HTTP (e.g. `python3 -m http.server`); the 3D viewer needs it.

**Load the real fonts first.** The test sandbox usually can't reach Google Fonts, so headless Chrome falls back to a stand-in typeface. Text measured that way (button centring, line wraps, label widths) is off by a few pixels from what visitors see. `tools/test/real-fonts.js` routes the Google Fonts request to local copies of Courier Prime and League Spartan:

```js
// once: npm i @fontsource/courier-prime @fontsource/league-spartan   (next to playwright)
await require('./tools/test/real-fonts.js')(page);   // before page.goto
await page.goto(url);
await page.evaluate(() => document.fonts.ready);
// confirm: the loaded list must include Courier Prime and League Spartan
await page.evaluate(() => [...document.fonts].filter(f => f.status === 'loaded').map(f => f.family));
```
If the fonts aren't installed next to the test script, pass their folder: `realFonts(page, { from: '/path/with/node_modules' })`, or set `FONTSOURCE_FROM`.
