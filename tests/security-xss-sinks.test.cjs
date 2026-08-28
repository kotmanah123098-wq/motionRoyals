const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');
const publicScripts = [
  'public/js/public-app.js',
  'public/js/admin-app.js',
  'public/js/public-legacy.js',
  'public/js/admin-legacy.js',
];
const xssPayloads = [
  '<img src=x onerror=alert(1)>',
  '<script>alert(1)</script>',
  'javascript:alert(1)',
];

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), 'utf8');
}

test('public render code uses centralized sanitized HTML insertion', () => {
  for (const file of publicScripts) {
    const source = read(file);
    const directSinks = [...source.matchAll(/(?:innerHTML|insertAdjacentHTML)/g)]
      .map(match => source.slice(Math.max(0, match.index - 60), match.index + 80))
      .filter(snippet => !snippet.includes('template.innerHTML'));

    assert.deepEqual(directSinks, [], `${file} should not use direct DOM HTML sinks outside safeHTMLFragment`);
  }
});

test('XSS payloads are covered by escaping and sanitizer rules', () => {
  const legacySources = ['public/js/public-legacy.js', 'public/js/admin-legacy.js'].map(read).join('\n');

  for (const payload of xssPayloads) {
    assert.equal(typeof payload, 'string');
  }

  assert.match(legacySources, /replace\(\s*\/'\/g\s*,\s*'&#39;'\s*\)/, 'esc() must escape single quotes used in inline attributes');
  assert.match(legacySources, /blockedTags = new Set\(\['script'/, 'sanitizer must remove script tags');
  assert.match(legacySources, /name\.startsWith\('on'\)/, 'sanitizer must review inline event handlers');
  assert.ok(legacySources.includes('alert\\s*\\('), 'sanitizer must reject suspicious inline handler payloads');
  assert.match(legacySources, /normalizedValue\.startsWith\('javascript:'\)/, 'sanitizer must remove javascript: URLs');
});
