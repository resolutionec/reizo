# Project notes for Claude
The Reizo website: a single `index.html` with hash routes, plus 3D viewers in `3d/`. GitHub Pages publishes it from `main`.

**This repo is public.** The working notes are in the private `resolutionec/eyewear-cad` repo. Add that repo to the session and read `website/README.md` and `website/SITE-RULES.md` there before changing the site or its 3D pages. If it can't be added, tell the owner before going ahead.

- Don't put how-to notes, model settings, tracing data, test scripts, drawings, STEP files or construction sizes here.
- When a viewer or GLB changes, bump its `?v=`; for a GLB also update `data-bytes`.
- After each change: test at 1280 and 390 px, commit, push to `origin main`, and update the claude.ai preview artifact.
