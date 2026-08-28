const assert = require('node:assert/strict');
const test = require('node:test');
const { readHtmlWithScripts } = require('./html-with-scripts.cjs');
const { pickMenuPayload } = require('../lib/server/menu-write.js');

function functionBody(html, name) {
  const start = html.lastIndexOf(`function ${name}(`);
  assert.notEqual(start, -1, `${name} should exist`);
  const brace = html.indexOf('{', start);
  let depth = 0;
  for (let index = brace; index < html.length; index += 1) {
    if (html[index] === '{') depth += 1;
    if (html[index] === '}') depth -= 1;
    if (depth === 0) return html.slice(brace + 1, index);
  }
  throw new Error(`Could not parse ${name}`);
}

test('admin menu edits are local drafts until explicit save', () => {
  const html = readHtmlWithScripts('admin.html');
  const renderAdmMenuItems = functionBody(html, 'renderAdmMenuItems');
  const editMenuDraft = functionBody(html, 'editMenuDraft');
  const expandAdmMenuDescription = functionBody(html, 'expandAdmMenuDescription');
  const collapseAdmMenuDescription = functionBody(html, 'collapseAdmMenuDescription');
  const saveAdmMenuChanges = functionBody(html, 'saveAdmMenuChanges');
  const updMenuItem = functionBody(html, 'updMenuItem');

  assert.match(html, /let admMenuDrafts = \{\}/);
  assert.match(html, /let admExpandedDescriptions = \{\}/);
  assert.match(html, /let admMenuSaving = false/);
  assert.match(renderAdmMenuItems, /id="adm-menu-save-btn"/);
  assert.match(renderAdmMenuItems, /Зберегти зміни/);
  assert.match(renderAdmMenuItems, /id="adm-menu-cancel-btn"/);
  assert.match(renderAdmMenuItems, /Скасувати зміни/);
  assert.match(renderAdmMenuItems, /oninput="editMenuDraft\('\$\{it\.id\}','price',this\.value\)"/);
  assert.match(renderAdmMenuItems, /oninput="editMenuDraft\('\$\{it\.id\}','name',this\.value\)"/);
  assert.match(renderAdmMenuItems, /onchange="editMenuDraft\('\$\{it\.id\}','active',this\.checked\)"/);
  assert.match(renderAdmMenuItems, /<textarea id="adm-menu-desc-\$\{it\.id\}"/);
  assert.match(renderAdmMenuItems, /onfocus="expandAdmMenuDescription\('\$\{it\.id\}'\)"/);
  assert.match(renderAdmMenuItems, /Згорнути опис/);
  assert.match(renderAdmMenuItems, /<span>Порядок<\/span>/);
  assert.doesNotMatch(renderAdmMenuItems, /editMenuDraft\('\$\{it\.id\}','category',this\.value\)/);
  assert.match(expandAdmMenuDescription, /admExpandedDescriptions\[key\] = true/);
  assert.match(expandAdmMenuDescription, /renderAdmMenuItems\(\)/);
  assert.match(collapseAdmMenuDescription, /delete admExpandedDescriptions\[key\]/);
  assert.match(editMenuDraft, /admMenuDrafts\[id\] = nextDraft/);
  assert.match(saveAdmMenuChanges, /dirtyIds/);
  assert.match(saveAdmMenuChanges, /await rrApi\('\/api\/menu\/' \+ encodeURIComponent\(id\)/);
  assert.match(saveAdmMenuChanges, /toast\('Зміни збережено'\)/);
  assert.match(updMenuItem, /editMenuDraft\(id, field, value\)/);
  assert.doesNotMatch(updMenuItem, /rrApi|fetch|PUT/);
});

test('admin menu reads admin source and writes ordering metadata', () => {
  const html = readHtmlWithScripts('admin.html');
  const rrLoadMenu = functionBody(html, 'rrLoadMenu');
  const savePayload = functionBody(html, 'admMenuSavePayload');
  const rrMenuSignature = functionBody(html, 'rrMenuSignature');

  assert.match(rrLoadMenu, /isAdminLoggedIn\(\) \? '\/api\/menu\?admin=1' : '\/api\/menu'/);
  assert.match(savePayload, /sort_order/);
  assert.match(savePayload, /active: next\.active !== false/);
  assert.match(rrMenuSignature, /sort_order/);
  assert.match(rrMenuSignature, /updated_at/);

  const payload = pickMenuPayload({
    name: 'Страва',
    price: 999,
    sort_order: 12,
    active: false
  });
  assert.equal(payload.sort_order, 12);
  assert.equal(payload.active, false);
});
