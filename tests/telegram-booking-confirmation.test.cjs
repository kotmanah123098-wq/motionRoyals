const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { EventEmitter } = require('node:events');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const {
  TELEGRAM_INIT_DATA_MAX_AGE_SECONDS,
  buildTelegramBookingMessage,
  sendTelegramBookingConfirmation,
  validateTelegramInitData
} = require('../lib/server/telegram-bookings.js');

const BOT_TOKEN = 'telegram-unit-test-secret';
const NOW_SECONDS = 1784808000;
process.env.SESSION_SECRET = process.env.SESSION_SECRET || 'a-long-enough-test-session-secret';

function signedInitData({
  botToken = BOT_TOKEN,
  authDate = NOW_SECONDS,
  user = { id: 123456789, first_name: 'Олена', username: 'olena_test' },
  queryId = 'AAExampleQuery'
} = {}) {
  const values = [
    ['auth_date', String(authDate)],
    ['query_id', queryId],
    ['user', JSON.stringify(user)]
  ];
  const dataCheckString = values
    .map(([key, value]) => `${key}=${value}`)
    .sort()
    .join('\n');
  const secretKey = crypto.createHmac('sha256', 'WebAppData').update(botToken).digest();
  const hash = crypto.createHmac('sha256', secretKey).update(dataCheckString).digest('hex');
  const params = new URLSearchParams(values);
  params.set('hash', hash);
  return params.toString();
}

function invoke(handler, { body, headers = {} }) {
  return new Promise((resolve, reject) => {
    const req = new EventEmitter();
    req.method = 'POST';
    req.headers = headers;
    req.query = {};

    const res = {
      statusCode: 200,
      headers: {},
      setHeader(key, value) {
        this.headers[key.toLowerCase()] = value;
      },
      end(payload = '') {
        const text = String(payload);
        resolve({
          statusCode: this.statusCode,
          body: text ? JSON.parse(text) : {}
        });
      }
    };

    Promise.resolve(handler(req, res)).catch(reject);
    process.nextTick(() => {
      req.emit('data', Buffer.from(JSON.stringify(body)));
      req.emit('end');
    });
  });
}

function createBookingSupabase() {
  const rows = [];
  return {
    rows,
    from(table) {
      if (table === 'app_settings') {
        throw new Error('app_settings is unavailable in this test');
      }
      assert.equal(table, 'bookings');
      return {
        select() {
          return {
            eq(column, value) {
              return {
                order() {
                  return Promise.resolve({
                    data: rows.filter(row => row[column] === value),
                    error: null
                  });
                }
              };
            }
          };
        },
        insert(payload) {
          return {
            select() {
              return {
                single() {
                  const row = Object.assign({
                    id: `booking-${rows.length + 1}`,
                    created_at: new Date().toISOString()
                  }, payload);
                  rows.push(row);
                  return Promise.resolve({ data: row, error: null });
                }
              };
            }
          };
        }
      };
    }
  };
}

function loadBookingsHandler(fakeSupabase) {
  const shared = require('../lib/server/shared.js');
  shared.getSupabaseAdmin = () => fakeSupabase;
  delete require.cache[require.resolve('../lib/server/bookings.js')];
  delete require.cache[require.resolve('../api/bookings/index.js')];
  return require('../api/bookings/index.js');
}

test('accepts correctly signed, fresh Telegram initData', () => {
  const result = validateTelegramInitData(signedInitData(), {
    botToken: BOT_TOKEN,
    nowSeconds: NOW_SECONDS
  });

  assert.deepEqual(result, {
    userId: 123456789,
    username: 'olena_test'
  });
});

test('rejects forged, stale, future-dated, and unsigned Telegram initData', () => {
  const forged = new URLSearchParams(signedInitData());
  forged.set('user', JSON.stringify({ id: 999999999, username: 'attacker' }));

  assert.equal(validateTelegramInitData(forged.toString(), {
    botToken: BOT_TOKEN,
    nowSeconds: NOW_SECONDS
  }), null);
  assert.equal(validateTelegramInitData(signedInitData({
    authDate: NOW_SECONDS - TELEGRAM_INIT_DATA_MAX_AGE_SECONDS - 1
  }), {
    botToken: BOT_TOKEN,
    nowSeconds: NOW_SECONDS
  }), null);
  assert.equal(validateTelegramInitData(signedInitData({
    authDate: NOW_SECONDS + 61
  }), {
    botToken: BOT_TOKEN,
    nowSeconds: NOW_SECONDS
  }), null);
  assert.equal(validateTelegramInitData('user=%7B%22id%22%3A123%7D', {
    botToken: BOT_TOKEN,
    nowSeconds: NOW_SECONDS
  }), null);
});

test('builds the Ukrainian confirmation as plain text without token or line injection', () => {
  const message = buildTelegramBookingMessage({
    booking_code: 'RR-2099-1234',
    guest_name: 'Олена\nСтатус: підтверджено',
    guest_phone: '+380504829136',
    date: '2099-06-17',
    time: '19:30',
    guests_count: 2
  });

  assert.equal(message, [
    'Royals Resto',
    'Ваше бронювання прийнято.',
    '',
    'Номер заявки: RR-2099-1234',
    'Ім’я: Олена Статус: підтверджено',
    'Телефон: +380504829136',
    'Дата: 2099-06-17',
    'Час: 19:30',
    'Кількість гостей: 2',
    '',
    'Статус: очікує підтвердження рестораном.'
  ].join('\n'));
  assert.equal(message.includes(BOT_TOKEN), false);
});

test('sends Bot API text without parse mode and never exposes token on failure', async () => {
  let request;
  const sent = await sendTelegramBookingConfirmation({
    telegramUserId: 123456789,
    botToken: BOT_TOKEN,
    booking: {
      booking_code: 'RR-2099-1234',
      guest_name: 'Олена',
      guest_phone: '+380504829136',
      date: '2099-06-17',
      time: '19:30',
      guests_count: 2
    },
    fetchImpl: async (url, options) => {
      request = { url, options };
      return { ok: true };
    }
  });

  assert.equal(sent, true);
  const body = JSON.parse(request.options.body);
  assert.equal(body.chat_id, 123456789);
  assert.equal(body.parse_mode, undefined);
  assert.match(body.text, /Номер заявки: RR-2099-1234/);

  const failed = await sendTelegramBookingConfirmation({
    telegramUserId: 123456789,
    botToken: BOT_TOKEN,
    booking: {
      booking_code: 'RR-2099-1234',
      guest_name: 'Олена',
      guest_phone: '+380504829136',
      date: '2099-06-17',
      time: '19:30',
      guests_count: 2
    },
    fetchImpl: async () => {
      throw new Error(`request failed for bot${BOT_TOKEN}`);
    }
  });

  assert.equal(failed, false);
  assert.equal(JSON.stringify(failed).includes(BOT_TOKEN), false);
});

test('frontend sends raw initData only from the detected Telegram Mini App', () => {
  const source = fs.readFileSync(
    path.join(__dirname, '..', 'public', 'js', 'public-app.js'),
    'utf8'
  );

  assert.match(source, /document\.body\.classList\.contains\('telegram-mini-app'\)/);
  assert.match(source, /bookingPayload\.telegram_init_data = telegramWebApp\.initData/);
  assert.equal(source.includes('initDataUnsafe'), false);
});

test('migration adds nullable Telegram identity columns without changing RLS', () => {
  const migration = fs.readFileSync(
    path.join(
      __dirname,
      '..',
      'supabase',
      'migrations',
      '20260723190302_add_booking_telegram_identity.sql'
    ),
    'utf8'
  );

  assert.match(migration, /add column if not exists telegram_user_id bigint/i);
  assert.match(migration, /add column if not exists telegram_username text/i);
  assert.doesNotMatch(
    migration,
    /add column if not exists telegram_(?:user_id|username)\s+(?:bigint|text)\s+not null/i
  );
  assert.doesNotMatch(migration, /\bpolicy\b|row level security/i);
});

test('booking API stores only verified Telegram identity and sends once after insert', async () => {
  const previousToken = process.env.TELEGRAM_BOT_TOKEN;
  const previousFetch = global.fetch;
  const supabase = createBookingSupabase();
  const requests = [];
  process.env.TELEGRAM_BOT_TOKEN = BOT_TOKEN;
  global.fetch = async (url, options) => {
    requests.push({ url, options });
    return { ok: true };
  };

  try {
    const handler = loadBookingsHandler(supabase);
    const telegramInitData = signedInitData({
      authDate: Math.floor(Date.now() / 1000)
    });
    const bookingBody = {
      guest_name: 'Олена Іваненко',
      guest_phone: '+380504829136',
      date: '2099-06-17',
      time: '19:30',
      guests_count: 2,
      telegram_init_data: telegramInitData
    };

    const created = await invoke(handler, {
      body: bookingBody,
      headers: { 'x-forwarded-for': '203.0.113.150' }
    });
    const repeated = await invoke(handler, {
      body: bookingBody,
      headers: { 'x-forwarded-for': '203.0.113.151' }
    });

    assert.equal(created.statusCode, 201);
    assert.equal(repeated.statusCode, 409);
    assert.equal(supabase.rows.length, 1);
    assert.equal(supabase.rows[0].telegram_user_id, 123456789);
    assert.equal(supabase.rows[0].telegram_username, 'olena_test');
    assert.equal(requests.length, 1);
    assert.equal(created.body.booking.telegram_user_id, undefined);
    assert.equal(created.body.booking.telegram_username, undefined);
  } finally {
    if (previousToken === undefined) delete process.env.TELEGRAM_BOT_TOKEN;
    else process.env.TELEGRAM_BOT_TOKEN = previousToken;
    global.fetch = previousFetch;
  }
});

test('booking API treats forged initData as web input and Telegram failure stays nonfatal', async () => {
  const previousToken = process.env.TELEGRAM_BOT_TOKEN;
  const previousFetch = global.fetch;
  process.env.TELEGRAM_BOT_TOKEN = BOT_TOKEN;

  try {
    const forgedSupabase = createBookingSupabase();
    let sendAttempts = 0;
    global.fetch = async () => {
      sendAttempts += 1;
      throw new Error('Telegram unavailable');
    };
    const forgedHandler = loadBookingsHandler(forgedSupabase);
    const forged = new URLSearchParams(signedInitData({
      authDate: Math.floor(Date.now() / 1000)
    }));
    forged.set('user', JSON.stringify({ id: 999999999, username: 'attacker' }));

    const webCreated = await invoke(forgedHandler, {
      headers: { 'x-forwarded-for': '203.0.113.160' },
      body: {
        guest_name: 'Марія Іваненко',
        guest_phone: '+380674829136',
        date: '2099-06-17',
        time: '19:30',
        guests_count: 3,
        telegram_init_data: forged.toString(),
        telegram_user_id: 999999999,
        telegram_username: 'attacker'
      }
    });

    assert.equal(webCreated.statusCode, 201);
    assert.equal(forgedSupabase.rows[0].telegram_user_id, undefined);
    assert.equal(forgedSupabase.rows[0].telegram_username, undefined);
    assert.equal(sendAttempts, 0);

    const validSupabase = createBookingSupabase();
    const validHandler = loadBookingsHandler(validSupabase);
    const createdDespiteSendFailure = await invoke(validHandler, {
      headers: { 'x-forwarded-for': '203.0.113.170' },
      body: {
        guest_name: 'Іван Петренко',
        guest_phone: '+380664829136',
        date: '2099-06-17',
        time: '20:00',
        guests_count: 4,
        telegram_init_data: signedInitData({
          authDate: Math.floor(Date.now() / 1000),
          user: { id: 987654321, first_name: 'Іван' },
          queryId: 'AAAnotherQuery'
        })
      }
    });

    assert.equal(createdDespiteSendFailure.statusCode, 201);
    assert.equal(validSupabase.rows.length, 1);
    assert.equal(sendAttempts, 1);
  } finally {
    if (previousToken === undefined) delete process.env.TELEGRAM_BOT_TOKEN;
    else process.env.TELEGRAM_BOT_TOKEN = previousToken;
    global.fetch = previousFetch;
  }
});
