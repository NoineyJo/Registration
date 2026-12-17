// Cache busting for GitHub Pages: run by the deploy workflow before publishing.
// Adds ?v=<version> to every local script, stylesheet and module import, so
// browsers fetch new copies after each deploy instead of reusing old ones
// (GitHub Pages lets browsers keep files for up to 10 minutes).
//
//   node scripts/stamp-version.mjs <version> [folder=public]
//
// Every import of a module gets the same version, so each module still loads once.

import fs from 'node:fs';
import path from 'node:path';

const version = String(process.argv[2] || '').replace(/[^A-Za-z0-9._-]/g, '');
const root = path.resolve(process.argv[3] || 'public');
if (!version) { console.error('Usage: node scripts/stamp-version.mjs <version> [folder]'); process.exit(1); }

const files = [];
(function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else if (/\.(html|js)$/.test(e.name)) files.push(p);
  }
})(root);

let changed = 0;
for (const file of files) {
  const before = fs.readFileSync(file, 'utf8');
  let after;
  if (file.endsWith('.html')) {
    // <script src="js/app.js">, <link href="css/styles.css">
    after = before.replace(/\b(src|href)="((?!https?:|\/\/|#|mailto:)[^"?#]+\.(?:js|css))"/g,
      (m, attr, url) => `${attr}="${url}?v=${version}"`);
    // The page's own build, compared with version.json to catch a page kept by the browser.
    after = after.replace(/'__BUILD__'/g, `'${version}'`);
  } else {
    // import … from './x.js', export … from './x.js', import('./x.js')
    after = before.replace(/(\bfrom\s*|\bimport\s*\(\s*|^\s*import\s*)(['"])(\.{1,2}\/[^'"?]+\.js)\2/gm,
      (m, lead, q, url) => `${lead}${q}${url}?v=${version}${q}`);
  }
  if (after !== before) { fs.writeFileSync(file, after); changed++; }
}
// The latest published build, fetched with no-store by every page.
fs.writeFileSync(path.join(root, 'version.json'), JSON.stringify({ version }) + '\n');
console.log(`Stamped version ${version} into ${changed} of ${files.length} files.`);
