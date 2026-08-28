function escapeHtml(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function emailConfigured() {
  return Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
}

async function sendPasswordResetEmail({ to, username, resetUrl }) {
  if (!emailConfigured()) {
    return { sent: false, configured: false, reason: 'RESEND_NOT_CONFIGURED' };
  }

  const safeUsername = escapeHtml(username || 'адміністратор');
  const safeUrl = escapeHtml(resetUrl);
  const body = {
    from: process.env.EMAIL_FROM,
    to,
    subject: 'Скидання пароля Royals Resto',
    text: [
      `Вітаємо, ${username || 'адміністратор'}.`,
      'Для скидання пароля адмін-панелі відкрийте посилання нижче.',
      resetUrl,
      'Посилання діє 15 хвилин. Якщо ви не запитували скидання, просто проігноруйте цей лист.'
    ].join('\n\n'),
    html: `
      <div style="font-family:Arial,sans-serif;line-height:1.55;color:#1b1b1b">
        <h2 style="margin:0 0 14px">Скидання пароля Royals Resto</h2>
        <p>Вітаємо, ${safeUsername}.</p>
        <p>Щоб встановити новий пароль адмін-панелі, відкрийте посилання:</p>
        <p><a href="${safeUrl}" style="color:#8a6a12">${safeUrl}</a></p>
        <p>Посилання діє 15 хвилин. Якщо ви не запитували скидання, просто проігноруйте цей лист.</p>
      </div>`
  };

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(body)
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const err = new Error(payload.message || 'Не вдалося надіслати лист відновлення');
    err.statusCode = 502;
    throw err;
  }
  return { sent: true, configured: true, id: payload.id };
}

function bookingStatusText(status) {
  return {
    pending: 'Очікує підтвердження',
    confirmed: 'Підтверджено',
    changes_pending: 'Зміни на розгляді',
    deleted: 'Видалено адміністратором'
  }[status || 'pending'] || 'Очікує підтвердження';
}

function occasionText(value) {
  return {
    dinner: 'Звичайна вечеря',
    romantic: 'Романтична вечеря',
    birthday: 'День народження',
    corporate: 'Корпоратив',
    banquet: 'Банкет',
    family: 'Сімейна зустріч',
    other: 'Інше'
  }[value || 'dinner'] || 'Інше';
}

function formatDateUk(date) {
  const parsed = new Date(`${date}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return String(date || '');
  return parsed.toLocaleDateString('uk-UA', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

function maskPhone(phone) {
  const value = String(phone || '');
  const digits = value.replace(/\D/g, '');
  if (digits.length < 7) return value;
  const first = value.startsWith('+') ? `+${digits.slice(0, 3)}` : digits.slice(0, 3);
  return `${first}*****${digits.slice(-4)}`;
}

function bookingEmailRows(booking, restaurant) {
  return [
    ['Номер заявки', booking.booking_code || booking.id || ''],
    ['Гість', booking.guest_name || ''],
    ['Телефон', maskPhone(booking.guest_phone)],
    ['Дата', formatDateUk(booking.date)],
    ['Час', String(booking.time || '').slice(0, 5)],
    ['Гостей', booking.guests_count || ''],
    ['Привід', occasionText(booking.occasion)],
    ['Статус', bookingStatusText(booking.status)],
    ['Адреса ресторану', restaurant.address || 'вул. Спортивна, с. Кольчино, 89636'],
    ['Телефон ресторану', restaurant.phone || '+38 (050) 123-45-67']
  ];
}

async function sendBookingCopyEmail({ to, booking, restaurant = {} }) {
  if (!emailConfigured()) {
    return { sent: false, configured: false, reason: 'RESEND_NOT_CONFIGURED' };
  }

  const rows = bookingEmailRows(booking, restaurant);
  const code = booking.booking_code || booking.id || 'бронювання';
  const htmlRows = rows.map(([label, value]) => `
    <tr>
      <td style="padding:8px 12px;border-bottom:1px solid #eee;color:#7b643d">${escapeHtml(label)}</td>
      <td style="padding:8px 12px;border-bottom:1px solid #eee;color:#1b1b1b">${escapeHtml(value)}</td>
    </tr>`).join('');
  const textRows = rows.map(([label, value]) => `${label}: ${value}`).join('\n');
  const body = {
    from: process.env.EMAIL_FROM,
    to,
    subject: `Копія бронювання Royals Resto ${code}`,
    text: [
      'Вітаємо! Нижче копія вашого бронювання Royals Resto.',
      textRows,
      'Якщо потрібно змінити бронювання, відкрийте панель на сайті або зателефонуйте.'
    ].join('\n\n'),
    html: `
      <div style="font-family:Arial,sans-serif;line-height:1.55;color:#1b1b1b">
        <h2 style="margin:0 0 14px">Копія бронювання Royals Resto</h2>
        <p>Вітаємо! Нижче деталі вашого бронювання.</p>
        <table style="border-collapse:collapse;width:100%;max-width:620px">${htmlRows}</table>
        <p style="margin-top:18px">Якщо потрібно змінити бронювання, відкрийте панель на сайті або зателефонуйте.</p>
      </div>`
  };

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(body)
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const err = new Error(payload.message || 'Не вдалося надіслати копію бронювання');
    err.statusCode = 502;
    throw err;
  }
  return { sent: true, configured: true, id: payload.id };
}

module.exports = {
  emailConfigured,
  sendBookingCopyEmail,
  sendPasswordResetEmail
};
