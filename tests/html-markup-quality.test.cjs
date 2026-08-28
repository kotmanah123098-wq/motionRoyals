const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');

test('the only H1 contains plain text without nested markup', () => {
  const headings = [...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)];
  assert.equal(headings.length, 1);
  assert.equal(headings[0][1].trim(), 'Royals Resto');
  assert.doesNotMatch(headings[0][1], /<[^>]+>/);
});

test('every static image reserves intrinsic layout space', () => {
  const images = [...html.matchAll(/<img\b[^>]*>/gi)].map((match) => match[0]);
  assert.ok(images.length > 0);

  for (const image of images) {
    assert.match(image, /\bwidth="\d+"/i, `missing width: ${image}`);
    assert.match(image, /\bheight="\d+"/i, `missing height: ${image}`);
  }
});

test('every static image has meaningful alternative text', () => {
  const images = [...html.matchAll(/<img\b[^>]*>/gi)].map((match) => match[0]);

  for (const image of images) {
    const alt = image.match(/\balt="([^"]*)"/i)?.[1]?.trim();
    assert.ok(alt, `missing alternative text: ${image}`);
  }
});
