const assert = require('node:assert/strict');
const fs = require('node:fs'), os = require('node:os'), path = require('node:path'), crypto = require('node:crypto');
const { versionHtml, versionAssets } = require('./version-assets.cjs');
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'website-assets-'));
try {
  fs.mkdirSync(path.join(root, 'assets'));
  fs.mkdirSync(path.join(root, 'teaching', 'module'), { recursive: true });
  fs.writeFileSync(path.join(root, 'assets/style.css'), 'body { color: indigo; }');
  fs.writeFileSync(path.join(root, 'assets/app.js'), 'window.example = true;');
  const filename = path.join(root, 'teaching/module/index.html');
  const original = `<link rel="stylesheet" href="../../assets/style.css?mode=print&amp;v=old#theme">
<script src='../../assets/app.js' defer></script>
<link rel="stylesheet" href="https://example.com/external.css">
<link rel="icon" href="missing.png">
<!-- <script src="missing.js"></script> -->
<script>const example = '<link rel="stylesheet" href="missing.css">';</script>`;
  fs.writeFileSync(filename, original);
  const result = versionAssets(root);
  assert.equal(result.pages, 1); assert.equal(result.assets, 2); assert.equal(result.changed.length, 1);
  const updated = fs.readFileSync(filename, 'utf8');
  const digest = content => crypto.createHash('sha256').update(content).digest('hex').slice(0, 12);
  assert.ok(updated.includes(`../../assets/style.css?mode=print&amp;v=${digest('body { color: indigo; }')}#theme`));
  assert.ok(updated.includes(`../../assets/app.js?v=${digest('window.example = true;')}`));
  assert.ok(updated.includes('https://example.com/external.css'));
  assert.ok(updated.includes('<!-- <script src="missing.js"></script> -->'));
  assert.ok(updated.includes(`const example = '<link rel="stylesheet" href="missing.css">'`));
  assert.deepEqual(versionAssets(root).changed, []);
  fs.writeFileSync(path.join(root, 'assets/style.css'), 'body { color: saffron; }');
  assert.equal(versionAssets(root, { write: false }).changed.length, 1);
  assert.equal(fs.readFileSync(filename, 'utf8'), updated);
  versionAssets(root);
  assert.ok(fs.readFileSync(filename, 'utf8').includes(digest('body { color: saffron; }')));
  assert.ok(fs.readFileSync(filename, 'utf8').includes(digest('window.example = true;')));
  assert.throws(() => versionHtml('<script src="../../missing.js"></script>', filename, root), /Missing local asset/);
  assert.throws(() => versionHtml('<script src="../../../outside.js"></script>', filename, root), /escapes site root/);
  const absolute = versionHtml('<link rel="stylesheet" href="/assets/style.css">', filename, root);
  assert.ok(absolute.includes('/assets/style.css?v='));
  console.log('Passed: nested/root paths, content-based invalidation, idempotence, check mode, query/fragment preservation, external/inline/comment preservation, and missing/escaped asset checks.');
} finally { fs.rmSync(root, { recursive: true, force: true }); }
