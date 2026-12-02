// Load the site's real web fonts in headless tests.
//
// The test sandbox usually cannot reach fonts.googleapis.com, so headless
// Chrome falls back to a stand-in typeface. Anything measured that way
// (button text centring, line wraps, label widths, overflow) can be off by
// a few pixels from what visitors see. This routes the Google Fonts request
// to local copies of the same fonts from the @fontsource npm packages.
//
// Setup (once, in the folder that has playwright):
//   npm i @fontsource/courier-prime @fontsource/league-spartan
//
// Use, before page.goto():
//   await require('./tools/test/real-fonts.js')(page);
//   ... await page.goto(url); await page.evaluate(() => document.fonts.ready);
//
// Check it worked: the loaded font list must include Courier Prime and League Spartan:
//   await page.evaluate(() => [...document.fonts].filter(f => f.status === 'loaded').map(f => f.family + ' ' + f.weight))

const fs = require('fs');
const path = require('path');

// The weights the site asks Google Fonts for (see the <link> in index.html).
const FAMILIES = [
  ['Courier Prime', 'courier-prime', [[400, 'normal'], [700, 'normal'], [400, 'italic']]],
  ['League Spartan', 'league-spartan', [[500, 'normal'], [600, 'normal'], [700, 'normal'], [800, 'normal']]],
];

function fontsourceDir(pkg, from) {
  // Find @fontsource/<pkg> next to playwright (FONTSOURCE_FROM) or from this repo.
  const bases = [process.env.FONTSOURCE_FROM, from, process.cwd()].filter(Boolean);
  for (const b of bases) {
    try { return path.dirname(require.resolve(`@fontsource/${pkg}/package.json`, { paths: [b] })); } catch (e) {}
  }
  throw new Error(`@fontsource/${pkg} not found. Run: npm i @fontsource/${pkg}`);
}

module.exports = async function realFonts(page, { from } = {}) {
  const css = FAMILIES.map(([family, pkg, weights]) => weights.map(([w, style]) =>
    `@font-face{font-family:'${family}';font-style:${style};font-weight:${w};font-display:block;` +
    `src:url(https://fonts.local/${pkg}/${pkg}-latin-${w}-${style}.woff2) format('woff2')}`).join('\n')).join('\n');

  await page.route('https://fonts.googleapis.com/**', r => r.fulfill({ body: css, contentType: 'text/css' }));
  await page.route('https://fonts.local/**', r => {
    const [, pkg, file] = new URL(r.request().url()).pathname.split('/');
    r.fulfill({ body: fs.readFileSync(path.join(fontsourceDir(pkg, from), 'files', file)), contentType: 'font/woff2' });
  });
};
