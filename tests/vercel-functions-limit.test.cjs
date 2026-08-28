const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

test('api folder stays within the Vercel Hobby serverless function limit', () => {
  const apiDir = path.join(__dirname, '..', 'api');
  const files = listJsFiles(apiDir).map(file => path.relative(apiDir, file).replace(/\\/g, '/')).sort();

  assert.ok(
    files.length <= 12,
    `Vercel Hobby allows at most 12 Serverless Functions; found ${files.length}: ${files.join(', ')}`
  );
});

function listJsFiles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) return listJsFiles(fullPath);
    return entry.isFile() && entry.name.endsWith('.js') ? [fullPath] : [];
  });
}
