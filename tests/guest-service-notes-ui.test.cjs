const assert = require('node:assert/strict');
const path = require('node:path');
const test = require('node:test');
const { readHtmlWithScripts } = require('./html-with-scripts.cjs');

const root = path.join(__dirname, '..');

function read(file) {
  return readHtmlWithScripts(file);
}

test('admin guest service note UI shows indicator logic and modal workflow', () => {
  const html = read('admin.html');
  assert.match(html, /bookingServiceNoteButtonLabel/);
  assert.match(html, /bookingServiceNoteButton/);
  assert.match(html, /rrBookingHasGuestServiceNotes/);
  assert.match(html, /Службова нотатка ⚠/);
  assert.match(html, /openGuestServiceNotes/);
  assert.match(html, /saveGuestServiceNote/);
  assert.match(html, /action=service-notes/);
  assert.match(html, /Службова нотатка гостя/);
  assert.match(html, /Ця нотатка зберігається за номером телефону гостя і буде показуватись у наступних бронюваннях з цього номера\./);
  assert.match(html, /Історія нотаток/);
  assert.match(html, /Службових нотаток по цьому номеру ще немає\./);
  assert.match(html, /border-color:rgba\(128,82,42,.34\)/);
  assert.match(html, /background:rgba\(128,82,42,.12\)/);
  assert.match(html, /background:linear-gradient\(180deg, rgba\(94,56,30,.18\), rgba\(56,36,24,.16\)\)/);
  assert.match(html, /function serviceNoteUnavailableMessage\(error\)/);
  assert.match(html, /Схема службових нотаток гостей ще не активована/);
  assert.match(html, /Додати нотатку/);
  assert.match(html, /Зберегти<\/button>/);
  assert.match(html, /Скасувати<\/button>/);
  assert.match(html, /closeBkModal\(\)/);
  assert.match(html, /await refreshAdminBookingsUi\(\)/);
});
