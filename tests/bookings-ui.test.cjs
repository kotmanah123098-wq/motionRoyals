const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { readHtmlWithScripts } = require('./html-with-scripts.cjs');

const root = path.join(__dirname, '..');

function read(file) {
  return readHtmlWithScripts(file);
}

for (const file of ['index.html', 'admin.html']) {
  test(`${file} removes guest booking info banner text`, () => {
    const html = read(file);
    assert.doesNotMatch(html, /Бронювання працює без входу/);
    assert.doesNotMatch(html, /Заповніть ім'я та телефон вручну/);
  });
}

test('admin booking UI only approves or deletes pending bookings and can copy phone', () => {
  const html = read('admin.html');
  assert.match(html, /copyBookingPhone/);
  assert.match(html, /Скопіювати номер/);
  assert.match(html, /delBooking/);
  assert.doesNotMatch(html, /Виконано<\/button>/);
  assert.match(html, /Скасувати<\/button>/);
  assert.doesNotMatch(html, /setStatus\('\$\{b\.id\}','done'\)/);
  assert.doesNotMatch(html, /setStatus\('\$\{b\.id\}','cancelled'\)/);
});

for (const file of ['index.html', 'admin.html']) {
  test(`${file} booking form uses working-hour time slots and occasion choices`, () => {
    const html = read(file);
    assert.match(html, /id="b-t"[^>]*>/);
    assert.match(html, /buildBookingTimeSlots/);
    assert.match(html, /id="b-o"/);
    assert.match(html, /Романтична вечеря/);
    assert.match(html, /Корпоратив/);
  });
}

test('index.html renders public working hours from admin settings', () => {
  const html = read('index.html');
  assert.match(html, /id="public-hours-schedule"/);
  assert.match(html, /function renderPublicWorkingHours/);
  assert.match(html, /renderPublicWorkingHours\(\)/);
  assert.match(html, /rrLoadSettings\(\)/);
  assert.doesNotMatch(html, /Пн–Пт: 12:00–23:00<br\/>Сб–Нд: 11:00–00:00/);
});

test('index.html exposes guest booking drawer without automatic recovery login', () => {
  const html = read('index.html');
  assert.match(html, /id="guest-booking-btn"/);
  assert.match(html, /id="guest-drawer"/);
  assert.match(html, /Моє бронювання/);
  assert.match(html, /Ваше бронювання/);
  assert.doesNotMatch(html, /Моя заявка/);
  assert.match(html, /Скопіювати номер заявки/);
  assert.match(html, /function applyGuestServerNow/);
  assert.match(html, /function guestServerNowMs/);
  assert.match(html, /function guestBookingAccess/);
  assert.match(html, /function scheduleGuestBookingTimer/);
  assert.match(html, /GUEST_PANEL_RETENTION_MS/);
  assert.match(html, /access\.canEditReservation/);
  assert.match(html, /access\.canSendEmailCopy/);
  assert.match(html, /access\.canCopyRequestNumber/);
  assert.doesNotMatch(html, /const showEditAction = b\.status !== 'deleted'/);
  assert.doesNotMatch(html, /const legacyOnly = !rrState\.guestToken/);
  assert.doesNotMatch(html, /!legacyOnly && b\.status !== 'deleted'/);
  assert.match(html, /access\.canEditReservation \? '<button type="button" class="bg" onclick="openGuestEdit\(\)"><span>Змінити<\/span><\/button>' : ''/);
  assert.match(html, /onclick="openGuestReview\(\)"><span>Залишити відгук<\/span>/);
  assert.match(html, /function openGuestEdit/);
  assert.match(html, /guestEditUnavailableReason/);
  assert.match(html, /Для онлайн-редагування потрібно оновити схему бронювань у Supabase/);
  assert.doesNotMatch(html, /Редагування закрито менш ніж за \$\{rrSettings\(\)\.bookingRules\?\.editLockHours \|\| 2\} год до бронювання/);
  assert.doesNotMatch(html, /<span>Змінити заявку<\/span>/);
  assert.match(html, /booking\.changes_requested_at/);
  assert.match(html, /booking\.status === 'changes_pending'/);
  assert.match(html, /Ви можете редагувати бронювання на сайті не пізніше ніж за 2 години до часу бронювання або зателефонувавши в ресторан/);
  assert.match(html, /\+38 \(050\) 123-45-67/);
  assert.match(html, /вул\. Спортивна/);
  assert.doesNotMatch(html, /Змінити заявку можна не пізніше ніж за 2 години/);
  assert.doesNotMatch(html, /Для змін у бронюванні, будь ласка, зателефонуйте в ресторан/);
  assert.doesNotMatch(html, /Відновити доступ/);
  assert.doesNotMatch(html, /booking_code.*guest_phone/i);
});

test('index.html lets guests email a booking copy from an active guest booking only', () => {
  const html = read('index.html');
  assert.match(html, /Надіслати копію на email/);
  assert.match(html, /openGuestEmailCopy/);
  assert.match(html, /submitGuestEmailCopy/);
  assert.match(html, /action: 'email-copy'/);
  assert.match(html, /headers: \{ 'x-guest-token': rrState\.guestToken \}/);
  assert.match(html, /guestBookingAccess\(rrState\.guestBooking\)\.canSendEmailCopy/);
  assert.match(html, /id="guest-email-copy"/);
  assert.doesNotMatch(html, /<input[^>]+id="b-email"[^>]+required/);
});

test('admin.html does not expose guest booking email copy controls', () => {
  const html = read('admin.html');
  assert.doesNotMatch(html, /Надіслати копію на email/);
  assert.doesNotMatch(html, /openGuestEmailCopy/);
  assert.doesNotMatch(html, /submitGuestEmailCopy/);
});

test('admin.html does not expose the guest booking widget', () => {
  const html = read('admin.html');
  const readyBlock = html.slice(html.lastIndexOf("document.addEventListener('DOMContentLoaded'"));
  assert.doesNotMatch(html, /id="guest-booking-btn"/);
  assert.doesNotMatch(html, /id="guest-drawer"/);
  assert.doesNotMatch(html, /Моє бронювання/);
  assert.doesNotMatch(html, /Ваше бронювання/);
  assert.doesNotMatch(readyBlock, /await loadGuestBooking\(\)/);
});

test('index.html keeps booking success message visible and points to the guest booking widget', () => {
  const html = read('index.html');
  assert.match(html, /Бронювання прийнято\. Ви можете переглянути або змінити бронювання на сайті через кнопку «Моє бронювання»/);
  assert.match(html, /300000/);
  assert.doesNotMatch(html, /setTimeout\(\(\) => document\.getElementById\('bk-ok'\)\.style\.display = 'none', 6000\)/);
});

test('admin.html keeps booking success message visible without guest widget copy', () => {
  const html = read('admin.html');
  assert.match(html, /Заявка доступна в адмін-панелі бронювань/);
  assert.match(html, /300000/);
  assert.doesNotMatch(html, /Бронювання прийнято\. Ви можете переглянути або змінити бронювання на сайті через кнопку «Моє бронювання»/);
  assert.doesNotMatch(html, /setTimeout\(\(\) => document\.getElementById\('bk-ok'\)\.style\.display = 'none', 6000\)/);
});

test('index.html keeps guest booking panel available after a legacy-schema booking', () => {
  const html = read('index.html');
  assert.match(html, /saveGuestBookingAccess\(data\.guest_token, data\.booking, data\)/);
  assert.doesNotMatch(html, /if \(!token\) \{/);
  assert.match(html, /rr_legacy_guest_booking/);
});

test('admin booking UI highlights occasion and pending guest changes', () => {
  const html = read('admin.html');
  assert.match(html, /occasionBadge/);
  assert.match(html, /Гість вніс зміни/);
  assert.match(html, /renderPendingChanges/);
  assert.match(html, /Оновлені зміни/);
  assert.match(html, /approveBookingChanges/);
  assert.match(html, /Підтвердити зміни/);
  assert.doesNotMatch(html, /rejectBookingChanges/);
  assert.doesNotMatch(html, /Залишити стару заявку/);
  assert.doesNotMatch(html, /Підтвердити всі нові/);
});

test('admin booking approval opens a confirmation modal before sending the approve request', () => {
  const html = read('admin.html');
  assert.match(html, /id="booking-approve-modal"/);
  assert.match(html, /Підтвердьте схвалення тільки якщо гість підтвердив бронювання під час дзвінка\./);
  assert.match(html, /confirmApproveBooking\(\)/);
  assert.match(html, /closeApproveBookingConfirm\(\)/);
  assert.match(html, /function openApproveBookingConfirm\(id\)/);
  assert.match(html, /function closeApproveBookingConfirm\(\)/);
  assert.match(html, /function confirmApproveBooking\(\)/);
  assert.match(html, /pendingBookingApprovalId = String\(id \|\| ''\)/);
  assert.match(html, /setStatus\('\$\{b\.id\}','confirmed'\)/);
  assert.match(html, /openApproveBookingConfirm\(id\)/);
  assert.match(html, /await applyBookingStatus\(id, 'confirmed'\)/);
  assert.match(html, /openApproveBookingConfirm\('\$\{b\.id\}'\);closeBkModal\(\)/);
  assert.match(html, /document\.getElementById\('booking-approve-modal'\)\?\.addEventListener\('click'/);
});

test('admin booking UI supports search, rescheduling, and internal notes', () => {
  const html = read('admin.html');
  assert.match(html, /id="bk-search"/);
  assert.match(html, /Пошук за імʼям або телефоном/);
  assert.match(html, /bookingMatchesSearch/);
  assert.match(html, /openBookingReschedule/);
  assert.match(html, /saveBookingReschedule/);
  assert.match(html, /Перенести/);
  assert.match(html, /function bookingDirectNoteButton\(b\)/);
  assert.match(html, /function bookingServiceNoteButton\(b\)/);
  assert.match(html, /return `\$\{bookingDirectNoteButton\(b\)\}/);
  assert.match(html, /\$\{bookingServiceNoteButton\(b\)\}/);
  assert.match(html, /openBookingNotes/);
  assert.match(html, /saveBookingNotes/);
  assert.match(html, /admin_notes/);
  assert.match(html, /Внутрішні нотатки адміністратора/);
  assert.match(html, /<textarea[^>]+id="booking-notes-/);
});

test('admin booking UI sorts bookings by real date and time newest first', () => {
  const html = read('admin.html');
  assert.match(html, /function bookingDateTimeValue\(b\)/);
  assert.match(html, /new Date\(`\$\{date\}T\$\{time\}:00`\)/);
  assert.match(html, /function isBookingExpired\(b, now = new Date\(\)\)/);
  assert.match(html, /return isBookingExpired\(b\);/);
  assert.match(html, /if \(isBookingExpired\(b\)\) \{\s*return bookingServiceNoteButton\(b\);/);
  assert.match(html, /function sortAdminBookings\(bookings\)/);
  assert.match(html, /const dateOrder = bookingDateTimeValue\(b\) - bookingDateTimeValue\(a\);/);
  assert.match(html, /String\(b\.created_at \|\| ''\)\.localeCompare\(String\(a\.created_at \|\| ''\)\)/);
  assert.match(html, /function renderBookingDateGroupRow\(date\)/);
  assert.match(html, /booking-date-group/);
  assert.match(html, /bk = sortAdminBookings\(bk\)/);
  assert.match(html, /const adminTools = bookingAdminTools\(b\)/);
  assert.match(html, /\$\{adminTools\}/);
  assert.doesNotMatch(html, /function isPastBooking\(b\)\s*\{\s*const at = dashboardBookingDateTime\(b\)/);
});

test('admin booking UI visually distinguishes active booking rows', () => {
  const html = read('admin.html');
  assert.match(html, /\.booking-row-active td\{background:rgba\(255,255,255,\.012\)/);
  assert.match(html, /\.booking-row-active:hover td\{background:rgba\(255,255,255,\.025\)/);
  assert.match(html, /\.booking-row-expired td\{background:rgba\(212,175,55,\.055\)/);
  assert.match(html, /\.booking-row-expired:hover td\{background:rgba\(212,175,55,\.085\)/);
  assert.match(html, /\.booking-row-expired \.sn-confirmed\{background:rgba\(255,255,255,\.08\)!important;border-color:rgba\(255,255,255,\.18\)!important;color:#fff!important\}/);
  assert.match(html, /\.sn-expired\{background:rgba\(120,120,120,\.14\)/);
  assert.match(html, /const rowClass = isBookingExpired\(b\) \? 'booking-row-expired' : 'booking-row-active';/);
  assert.match(html, /<tr class="\$\{rowClass\}" onclick="openBkDetail\('\$\{b\.id\}'\)">/);
});

test('mobile booking list uses compact rows without inline actions or CSV', () => {
  const html = read('admin.html');
  assert.match(html, /function renderMobileBookingSummary\(b\)/);
  assert.match(html, /class="bk-mobile-summary"/);
  assert.match(html, /\.bk-mobile-summary\{display:none\}/);
  assert.match(html, /#bk-body td\{display:none!important\}/);
  assert.match(html, /#bk-body td\.bk-mobile-summary\{display:block!important/);
  assert.match(html, /\.bk-mobile-row\{display:grid/);
  assert.match(html, /class="bo admin-desktop-only"[^>]*>⬇ CSV<\/button>/);
  assert.match(html, /Видалити бронювання/);
  assert.match(html, /<td class="bk-mobile-summary">\$\{renderMobileBookingSummary\(b\)\}<\/td>/);
});

test('admin dashboard is an operational overview instead of recent bookings', () => {
  const html = read('admin.html');
  assert.match(html, /Робочі години/);
  assert.match(html, /Потребує уваги/);
  assert.match(html, /Найближчі бронювання/);
  assert.match(html, /Позицій меню/);
  assert.match(html, /Категорій меню/);
  assert.match(html, /Відгуків всього/);
  assert.match(html, /Очікують модерації/);
  assert.match(html, /renderDashboardTasks/);
  assert.match(html, /renderNextBooking/);
  assert.match(html, /restaurantHoursForDate/);
  assert.doesNotMatch(html, /Останні бронювання/);
  assert.doesNotMatch(html, /Бронювань з нотатками/);
  assert.doesNotMatch(html, /Неактивні/);
  assert.doesNotMatch(html, /Приховані/);
  assert.doesNotMatch(html, /Перейти до відгуків/);
});

test('admin settings manages weekly hours and booking rules without danger zone', () => {
  const html = read('admin.html');
  assert.match(html, /Робочі години на тиждень/);
  assert.match(html, /id="settings-hours"/);
  assert.match(html, /renderSettingsHours/);
  assert.match(html, /class="settings-hours-row"/);
  assert.match(html, /class="settings-hours-times"/);
  assert.match(html, /\.settings-hours-times\{[^}]*grid-template-columns:minmax\(0,1fr\) auto minmax\(0,1fr\)/);
  assert.match(html, /saveOperationalSettings/);
  assert.doesNotMatch(html, /id="s-name"/);
  assert.match(html, /id="s-phone"/);
  assert.match(html, /id="s-ig"/);
  assert.match(html, /id="s-addr"/);
  assert.match(html, /Правила бронювання/);
  assert.match(html, /id="settings-max-guests"/);
  assert.match(html, /id="settings-slot-minutes"/);
  assert.match(html, /id="settings-guest-hint"/);
  assert.doesNotMatch(html, /id="settings-edit-lock"/);
  assert.doesNotMatch(html, /id="settings-change-limit"/);
  assert.doesNotMatch(html, /Закрити гостьове редагування за годин/);
  assert.doesNotMatch(html, /Кількість онлайн-змін від гостя/);
  assert.match(html, /name: current\.restaurant\?\.name \|\| RR_DEFAULT_SETTINGS\.restaurant\.name/);
  assert.match(html, /editLockHours: current\.bookingRules\?\.editLockHours \|\| RR_DEFAULT_SETTINGS\.bookingRules\.editLockHours/);
  assert.match(html, /changeRequestLimit: current\.bookingRules\?\.changeRequestLimit \|\| RR_DEFAULT_SETTINGS\.bookingRules\.changeRequestLimit/);
  assert.doesNotMatch(html, /Небезпечна зона/);
  assert.doesNotMatch(html, /Видалити всі нові бронювання/);
  assert.doesNotMatch(html, /Видалити всі відгуки/);
  assert.doesNotMatch(html, /Скинути меню до початкового/);
});

test('admin menu categories expose editable icon and animation controls', () => {
  const html = read('admin.html');
  assert.match(html, /Для кожної категорії можна змінити назву, іконку та характер її руху/);
  assert.match(html, /id="cat-icon-\$\{category\}"/);
  assert.match(html, /id="cat-motion-\$\{category\}"/);
  assert.match(html, /Плавання/);
  assert.match(html, /Мерехтіння/);
  assert.match(html, /Підстрибування/);
  assert.match(html, /Без руху/);
  assert.match(html, /function saveCategoryVisual\(/);
  assert.match(html, /categoryVisuals: nextVisuals/);
});

test('admin account password change uses the server API and no browser-stored credentials', () => {
  const html = read('admin.html');
  assert.match(html, /Змінити пароль адміна/);
  assert.match(html, /id="s-current-pw"/);
  assert.match(html, /autocomplete="current-password"/);
  assert.match(html, /autocomplete="new-password"/);
  assert.match(html, /async function changeAdminPass/);
  assert.match(html, /rrApi\('\/api\/auth\/me'/);
  assert.match(html, /method: 'PATCH'/);
  assert.match(html, /currentPassword/);
  assert.match(html, /newPassword/);
  assert.doesNotMatch(html, /admin_creds/);
  assert.doesNotMatch(html, /LS\.set\([^)]*pass/);
});

test('admin login includes password reset UI prepared for email delivery', () => {
  const html = read('admin.html');
  assert.match(html, /Забули пароль\?/);
  assert.match(html, /showPasswordResetRequest/);
  assert.match(html, /submitPasswordResetRequest/);
  assert.match(html, /submitPasswordResetConfirm/);
  assert.match(html, /request-password-reset/);
  assert.match(html, /reset-password/);
  assert.match(html, /new URLSearchParams\(location\.search\)\.get\('reset'\)/);
  assert.match(html, /id="reset-identifier"/);
  assert.match(html, /id="reset-token"/);
  assert.match(html, /id="reset-new-password"/);
});

test('admin settings auto-sync working hours with dashboard and persistence', () => {
  const html = read('admin.html');
  assert.match(html, /syncOperationalSettingsPreview/);
  assert.match(html, /scheduleOperationalSettingsSave/);
  assert.match(html, /oninput="syncOperationalSettingsPreview\(\)"/);
  assert.match(html, /onchange="scheduleOperationalSettingsSave\(\)"/);
  assert.match(html, /renderDashboard\(\)/);
});

test('admin dashboard shows two upcoming bookings and links to all bookings', () => {
  const html = read('admin.html');
  assert.match(html, /Найближчі бронювання/);
  assert.match(html, /\.slice\(0, 2\)/);
  assert.match(html, /Переглянути всі/);
  assert.match(html, /openAdminSection\('bookings'\)/);
});

test('admin booking UI removes demo and bulk actions', () => {
  const html = read('admin.html');
  assert.doesNotMatch(html, /addDemoBooking/);
  assert.doesNotMatch(html, /Тестове бронювання/);
  assert.doesNotMatch(html, /Підтвердити всі нові/);
  assert.doesNotMatch(html, /markAllConfirmed/);
});

test('admin booking actions refresh the visible booking UI without reload', () => {
  const html = read('admin.html');
  assert.match(html, /refreshAdminBookingsUi/);
  assert.match(html, /await refreshAdminBookingsUi\(\)/);
  assert.match(html, /syncGuestBookingFromAdminUpdate/);
  assert.match(html, /markGuestBookingDeleted/);
  assert.doesNotMatch(html, /location\.reload/);
});

test('admin booking search also matches the last 4 digits of the booking number', () => {
  const html = read('admin.html');
  assert.match(html, /function bookingMatchesSearch\(b, query\)/);
  assert.match(html, /const bookingCode = String\(b && b\.booking_code \|\| ''\)\.toLowerCase\(\)/);
  assert.match(html, /const bookingCodeLast4 = bookingCodeDigits\.slice\(-4\)/);
  assert.match(html, /\|\| \(\!\!digits && bookingCodeLast4 === digits\)/);
});

test('index.html refreshes guest booking status whenever the drawer opens', () => {
  const html = read('index.html');
  assert.match(html, /async function openGuestDrawer/);
  assert.match(html, /await loadGuestBooking\(\)/);
  assert.match(html, /Видалено адміністратором/);
});
