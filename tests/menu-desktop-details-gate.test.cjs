const assert = require('node:assert/strict');
const test = require('node:test');
const { readHtmlWithScripts } = require('./html-with-scripts.cjs');

function functionBody(source, name) {
  const start = source.indexOf(`function ${name}(`);
  assert.notEqual(start, -1, `${name} should exist`);
  const brace = source.indexOf('{', start);
  let depth = 0;
  for (let index = brace; index < source.length; index += 1) {
    if (source[index] === '{') depth += 1;
    if (source[index] === '}') depth -= 1;
    if (depth === 0) return source.slice(brace + 1, index);
  }
  throw new Error(`Could not parse ${name}`);
}

test('menu details are gated to mobile cards only', () => {
  const html = readHtmlWithScripts('index.html');
  const renderPublicMenuCard = functionBody(html, 'renderPublicMenuCard');
  const handleMenuCardKey = functionBody(html, 'handleMenuCardKey');
  const openMenuDetails = functionBody(html, 'openMenuDetails');

  assert.match(html, /function isMobileMenuDetails\(\)/);
  assert.match(renderPublicMenuCard, /const detailsEnabled = isMobileMenuDetails\(\)/);
  assert.match(renderPublicMenuCard, /detailsEnabled\s*\?\s*` role="button" tabindex="0"/);
  assert.match(renderPublicMenuCard, /menu-card-reveal\$\{detailsEnabled \? ' menu-card-interactive' : ''\}/);
  assert.match(handleMenuCardKey, /if \(!isMobileMenuDetails\(\)\) return;/);
  assert.match(openMenuDetails, /if \(!isMobileMenuDetails\(\)\) return;/);
});

test('desktop menu cards do not advertise pointer cursor by default', () => {
  const html = readHtmlWithScripts('index.html');

  assert.match(html, /\.mc\{[^}]*cursor:default/);
  assert.match(html, /\.menu-card-interactive\{cursor:pointer\}/);
});
