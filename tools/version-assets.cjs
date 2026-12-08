/* Optional pre-push command: node tools/version-assets.cjs
 * Checked-in HTML stays directly deployable on GitHub Pages, with no server code.
 */
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

function versionHtml(html, filename, root, hashes = new Map()) {
  return html.replace(/<!--[\s\S]*?-->|<script\b[^>]*>[\s\S]*?<\/script\s*>|<link\b[^>]*>/gi, block => {
    if (block.startsWith('<!--')) return block;
    const opening = block.match(/^<[^>]+>/)[0];
    const script = /^<script\b/i.test(opening);
    if (!script && !/\brel\s*=\s*["']stylesheet["']/i.test(opening)) return block;
    const attribute = script ? 'src' : 'href';
    const pattern = new RegExp('\\b' + attribute + '\\s*=\\s*(["\'])([^"\']+)\\1', 'i');
    const match = opening.match(pattern);
    if (!match) return block;
    const reference = match[2].replaceAll('&amp;', '&');
    if (/^(?:[a-z][a-z\d+.-]*:|\/\/|#)/i.test(reference)) return block;
    const hashIndex = reference.indexOf('#');
    const fragment = hashIndex < 0 ? '' : reference.slice(hashIndex);
    const withoutFragment = hashIndex < 0 ? reference : reference.slice(0, hashIndex);
    const [pathname, search = ''] = withoutFragment.split('?');
    if (!/\.(?:css|m?js)$/i.test(pathname)) return block;
    const target = pathname.startsWith('/') ? path.resolve(root, '.' + decodeURIComponent(pathname)) :
      path.resolve(path.dirname(filename), decodeURIComponent(pathname));
    if (target !== root && !target.startsWith(root + path.sep)) throw new Error('Asset escapes site root: ' + reference);
    if (!hashes.has(target)) {
      if (!fs.existsSync(target)) throw new Error('Missing local asset in ' + path.relative(root, filename) + ': ' + reference);
      hashes.set(target, crypto.createHash('sha256').update(fs.readFileSync(target)).digest('hex').slice(0, 12));
    }
    const parameters = new URLSearchParams(search);
    parameters.set('v', hashes.get(target));
    const next = pathname + '?' + parameters.toString().replaceAll('&', '&amp;') + fragment;
    const tag = opening.replace(pattern, attribute + '=' + match[1] + next + match[1]);
    return tag + block.slice(opening.length);
  });
}

function versionAssets(root = path.resolve(__dirname, '..'), { write = true } = {}) {
  root = path.resolve(root);
  const htmlFiles = [];
  function walk(directory) {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true }).sort((a,b) => a.name.localeCompare(b.name))) {
      if (entry.name.startsWith('.') || ['node_modules', 'tools'].includes(entry.name)) continue;
      const filename = path.join(directory, entry.name);
      if (entry.isDirectory()) walk(filename);
      else if (entry.isFile() && filename.endsWith('.html')) htmlFiles.push(filename);
    }
  }
  walk(root);
  const hashes = new Map(), updates = [];
  for (const filename of htmlFiles) {
    const original = fs.readFileSync(filename, 'utf8');
    const updated = versionHtml(original, filename, root, hashes);
    if (original !== updated) updates.push({ filename, html: updated });
  }
  // Validate every reference before changing any page.
  if (write) for (const update of updates) fs.writeFileSync(update.filename, update.html);
  return { pages: htmlFiles.length, assets: hashes.size, changed: updates.map(update => path.relative(root, update.filename)) };
}

if (require.main === module) {
  const check = process.argv.includes('--check');
  const result = versionAssets(undefined, { write: !check });
  console.log(`${check ? 'Checked' : 'Versioned'} ${result.assets} local CSS/JS assets across ${result.pages} pages; ${result.changed.length} ${check ? 'outdated' : 'updated'} pages.`);
  if (check && result.changed.length) process.exitCode = 1;
}
module.exports = { versionHtml, versionAssets };
