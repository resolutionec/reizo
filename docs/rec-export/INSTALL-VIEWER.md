# Installing the M3171 and M5006 3D viewer

## What the viewer is
- One JavaScript module, `web/public/3d/eyewear-viewer.js` (about 210 KB). Both models are built in code, with the traced outlines and engraving textures inside the file. There are no GLB files.
- It imports **three.js r160** from `/3d/three/...`, so the whole `3d/` folder must be served at the site root as `/3d/`. No CDN and no import map. To serve it elsewhere, change the five import lines at the top.
- It loads as an ES module over HTTP (not `file://`).

**Don't rewrite the file or change its numbers.** Changing numbers changes the models. The two reasons to edit it are in `CLAUDE-3d-rules.md`.

## The models
| | M3171 | M5006 |
|---|---|---|
| Frame | Round titanium optical, hand-lacquered temples | Rimless hexagonal drill mount, beta titanium temples |
| Lens width / bridge / temple (mm) | 48 / 23 / 145 | 46 / 22 / 145 |
| Lens height / screw-to-screw width (mm, estimated from the model) | 44 / 129 | 40 / 128 |
| Default colorway key | `teal` | `pw-violet` |

| Model | Colorway key | Name | Product picture (`web/public/images/`) |
|---|---|---|---|
| M3171 | `teal` | Teal / Antique Gold | `m3171-front.webp` |
| M3171 | `blackgold` | Black / Gold | `m3171-front-black-gold.webp` |
| M3171 | `blacksilver` | Black / Silver | `m3171-front-black-silver.webp` |
| M3171 | `navy` | Navy / Antique Silver | `m3171-front-navy-silver.webp` |
| M5006 | `pw-violet` | Palladium White / Café Violet Gradient | `m5006-front.webp` |
| M5006 | `pw-cobalt` | Palladium White / Cobalt Blue | `m5006-front-cobalt.webp` |
| M5006 | `ag-sage` | Antique Gold / Sage Green | `m5006-front-sage.webp` |
| M5006 | `bg-grey` | Brushed Gold / Grey | `m5006-front-grey.webp` |
| M5006 | `bg-blue` | Brushed Gold / Café Blue Gradient | `m5006-front-blue.webp` |

## The contract between the page and the viewer
Set this **before** loading the module:

```js
window.PV = {
  cfg: { model: "m5006", way: "teal", way5: "pw-violet" }, // way = M3171 colorway, way5 = M5006 colorway
  view: "object-m5006",   // "object-m3171" or "object-m5006" forces that model; anything else uses cfg.model
  part: null,             // null | "brow" | "end" | "temple" | "lens": highlights a part and turns the camera to it
  locked: null,           // keeps a part selected
};
```

Markup. The viewer attaches to the first `.view.on .mount3d` in the page:

```html
<section class="view on">
  <div class="stage"><div class="mount3d" data-mode="object"></div></div>
</section>
```

Then:

```html
<script type="module" src="/3d/eyewear-viewer.js"></script>
```

| Event on `window` | Send it when |
|---|---|
| `pv:config` | the colorway or model changed |
| `pv:route` | the view changed, or the mount element moved (the viewer re-attaches) |
| `pv:part` | `PV.part` changed |

- `data-mode="home"`: faster turning, zoom limited to about 1.3x. `data-mode="object"`: slow turning, about 1.5x.
- The viewer adds the class `has3d` to `<body>` when it starts, or `no3d` if WebGL is unavailable. Show the product photo in that case.
- `window.__eye` exposes the camera, controls, renderer, scene and both frame objects.
- The module is **one shared viewer**: load it once, and show one model at a time.
- Bump a `?v=` number on the script address whenever the file changes, so browsers don't keep an old copy.

## Required styles
- The canvas is larger than its slot on purpose: `left:-25%; top:-35%; width:150%; height:170%`. It must match `OVX 1.5 / OVY 1.7` in the module.
- Because of that overscan, clip the page horizontally (`overflow-x: clip` on `main` or a wrapper), or phones scroll sideways.
- The slot needs a real height (a fixed height or an aspect ratio).
- `.hit3d` (made by the viewer) takes the pointer.
- Copy the styles from `web/public/demo.html` (plain site) or `web/src/components/kit-viewer.css` (React site).

## Plain HTML site
Start from `web/public/demo.html`: its style block, markup and configurator script are the whole setup.

## React / Next.js site
Copy these, keeping the paths (`@/` means `src/`):

| File | Role |
|---|---|
| `src/components/KitView.tsx` | Loads the viewer, sets `PV`, handles colorway changes and the fallback photo |
| `src/components/ViewerStage.tsx` | On phones, a button that opens the model full screen to turn and pinch-zoom |
| `src/lib/frame3d/motion.ts` | Start view, zoom 0.65x to 1.6x, slow spin, keyboard controls |
| `src/lib/frame3d/framing.ts` | Draws each frame true to size and centered in its slot |
| `src/components/kit-viewer.css` | The styles; set the five variables at the top to your theme |

```tsx
<div style={{ aspectRatio: "4 / 3" }}>
  <KitView model="m5006" variant="pw-violet" label="Matsuda M5006, interactive 3D view" title="Matsuda M5006" note="Palladium White"
    poster={<img src="/images/m5006-front.webp" alt="Matsuda M5006" />} />
</div>
```

Things to adjust:
- `ViewerStage.tsx` calls `window.__lenis` (the source site's smooth-scroll library). Without it, delete those two lines, or TypeScript will report an unknown property.
- The "Reset view" button uses the source site's `btn ghost small` classes. Style it your way.
- `framing.ts` and `KitView.tsx` use three's types: install `three` and `@types/three` for type checking. The viewer itself uses the copy in `/3d/three/`.
- `SLOT_MM` in `framing.ts` sets how large a frame is drawn. It was chosen so the source site's widest frame fills 90% of its slot.
- Source versions: Next.js 16.3.8, React 19.2.8.

## Check before publishing
1. No errors in the browser console. One syntax error stops the whole module.
2. Every colorway and both models show correctly.
3. Desktop 1280 px and phone 390 px wide, with no sideways scrolling.
4. Turn each model all the way round and look from behind and from above.
