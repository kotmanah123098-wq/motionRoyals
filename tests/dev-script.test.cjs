const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.join(__dirname, '..');

test('npm dev script starts the local app server without recursive vercel dev', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));

  assert.equal(pkg.scripts.dev, 'node scripts/local-dev.cjs');
  assert.equal(pkg.scripts.start, 'node scripts/local-dev.cjs');
  assert.ok(fs.existsSync(path.join(root, 'scripts/local-dev.cjs')));
});

test('local app server serves crawler files with explicit text and XML types', () => {
  const server = fs.readFileSync(path.join(root, 'scripts/local-dev.cjs'), 'utf8');

  assert.match(server, /'\.txt': 'text\/plain; charset=utf-8'/);
  assert.match(server, /'\.xml': 'application\/xml; charset=utf-8'/);
});
