const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const app = fs.readFileSync(path.join(__dirname, '..', 'public', 'js', 'public-app.js'), 'utf8');

test('mobile sections use one compact vertical rhythm', () => {
  assert.match(html, /\/\* Compact mobile rhythm:/);
  assert.match(html, /@media\(max-width:767px\)\{[\s\S]*\.hero-stage\{min-height:0\}/);
  assert.match(html, /\.hero-content\{padding:78px 16px 42px;transform:none\}/);
  assert.match(html, /#menu\{padding:38px 0 14px!important\}/);
  assert.match(html, /\.ember-parallax\{min-height:220px\}/);
  assert.match(html, /#reviews\{padding:40px 0 32px!important\}/);
  assert.match(html, /#contact\{padding:40px 0 28px!important\}/);
  assert.match(html, /footer\{padding:28px 0 16px!important\}/);
});

test('mobile content blocks grow with content instead of reserving empty card space', () => {
  assert.match(html, /\.rc\{height:auto;min-height:210px;padding:19px 17px\}/);
  assert.match(html, /#contact-grid\{gap:32px!important\}/);
  assert.match(html, /#contact-grid iframe\{display:block;height:205px\}/);
  assert.match(html, /footer \.footer-grid\{grid-template-columns:repeat\(2,minmax\(0,1fr\)\)!important;gap:18px 14px!important;margin-bottom:18px!important\}/);
});

test('mobile contact information uses grouped hours and a two-column footer', () => {
  assert.match(html, /class="contact-details"/);
  assert.match(html, /class="contact-item contact-item--hours"/);
  assert.match(html, /\.contact-details\{display:grid!important;grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
  assert.match(html, /footer \.footer-brand\{grid-column:1\/-1\}/);
  assert.match(app, /const groups = \[\];/);
  assert.match(app, /previous\?\.text === text/);
  assert.match(app, /class="hours-row"/);
});

test('mobile booking heading stays inside the viewport', () => {
  assert.match(html, /#menu \.menu-head \.st\{max-width:340px;[^}]*font-size:clamp\(2rem,9\.5vw,2\.65rem\)[^}]*text-wrap:balance/);
  assert.match(html, /#contact \.contact-heading \.st\{max-width:340px;[^}]*font-size:clamp\(2rem,9\.5vw,2\.55rem\)[^}]*text-wrap:balance\}/);
});
