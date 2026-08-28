const assert = require('node:assert/strict');
const { EventEmitter } = require('node:events');
const test = require('node:test');
const { resetRateLimitForTests } = require('../lib/server/rate-limit.js');

process.env.SESSION_SECRET = process.env.SESSION_SECRET || 'a-long-enough-test-session-secret';

const shared = require('../lib/server/shared.js');

function invoke(handler, { method = 'GET', body, headers = {}, query = {} } = {}) {
  return new Promise((resolve, reject) => {
    const req = new EventEmitter();
    req.method = method;
    req.headers = headers;
    req.query = query;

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
          headers: this.headers,
          body: text ? JSON.parse(text) : {}
        });
      }
    };

    Promise.resolve(handler(req, res)).catch(reject);
    process.nextTick(() => {
      if (body !== undefined) req.emit('data', Buffer.from(JSON.stringify(body)));
      req.emit('end');
    });
  });
}

function createAdminToken() {
  return shared.createSessionToken({
    id: 'admin-1',
    email: 'admin@example.com',
    username: 'admin',
    role: 'admin'
  });
}

function bookingPartsFromDate(date) {
  return {
    date: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`,
    time: `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
  };
}

function loadBookingsHandler(fakeSupabase) {
  shared.getSupabaseAdmin = () => fakeSupabase;
  delete require.cache[require.resolve('../lib/server/bookings.js')];
  delete require.cache[require.resolve('../api/bookings/index.js')];
  return require('../api/bookings/index.js');
}

function loadBookingsCleanupHandler(fakeSupabase) {
  shared.getSupabaseAdmin = () => fakeSupabase;
  delete require.cache[require.resolve('../lib/server/bookings.js')];
  delete require.cache[require.resolve('../api/bookings/index.js')];
  return require('../api/bookings/index.js');
}

test.beforeEach(() => {
  resetRateLimitForTests();
});

function createSelectChain(rows) {
  return {
    select() {
      return this;
    },
    order() {
      return Promise.resolve({ data: rows, error: null });
    }
  };
}

function createBookingCreateSupabase({ existingBookings = [], onInsert } = {}) {
  return {
    from(table) {
      assert.equal(table, 'bookings');
      return {
        select() {
          return {
            eq(column, value) {
              return {
                order() {
                  if (column === 'guest_phone') {
                    return Promise.resolve({ data: existingBookings.filter(booking => booking.guest_phone === value), error: null });
                  }
                  if (column === 'guest_name') {
                    return Promise.resolve({ data: existingBookings.filter(booking => booking.guest_name === value), error: null });
                  }
                  throw new Error(`unexpected booking field query: ${column}`);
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
                  if (typeof onInsert === 'function') onInsert(payload);
                  return Promise.resolve({
                    data: Object.assign({ id: 'booking-1', created_at: '2026-06-16T10:00:00.000Z' }, payload),
                    error: null
                  });
                }
              };
            }
          };
        }
      };
    }
  };
}

test('admin bookings request without token returns 401 before reading bookings', async () => {
  const handler = loadBookingsHandler({
    from() {
      throw new Error('database should not be queried without an admin token');
    }
  });

  const result = await invoke(handler);

  assert.equal(result.statusCode, 401);
  assert.equal(result.body.error, 'Потрібно увійти в акаунт');
});

test('admin GET cleans expired confirmed bookings before returning list', async () => {
  const deletedIds = [];
  const oldDate = new Date(Date.now() - 8 * 86400000).toISOString();
  const rows = [
    { id: 'old-confirmed', status: 'confirmed', confirmed_at: oldDate, comment: 'old' },
    { id: 'new-confirmed', status: 'confirmed', confirmed_at: new Date().toISOString(), comment: 'new' },
    { id: 'pending-1', status: 'pending', confirmed_at: null, comment: 'pending' }
  ];
  const handler = loadBookingsHandler({
    from(table) {
      assert.equal(table, 'bookings');
      return {
        select() {
          return this;
        },
        order() {
          return Promise.resolve({ data: rows, error: null });
        },
        delete() {
          return {
            eq(column, value) {
              assert.equal(column, 'id');
              deletedIds.push(value);
              return Promise.resolve({ error: null });
            }
          };
        }
      };
    }
  });

  const result = await invoke(handler, {
    headers: { authorization: `Bearer ${createAdminToken()}` }
  });

  assert.equal(result.statusCode, 200);
  assert.deepEqual(deletedIds, ['old-confirmed']);
  assert.deepEqual(result.body.bookings.map(b => b.id), ['new-confirmed', 'pending-1']);
});

test('admin PATCH only confirms a booking and records confirmed_at', async () => {
  let updatePayload;
  const handler = loadBookingsHandler({
    from(table) {
      assert.equal(table, 'bookings');
      return {
        update(payload) {
          updatePayload = payload;
          return {
            eq(column, value) {
              assert.equal(column, 'id');
              assert.equal(value, 'booking-1');
              return {
                select() {
                  return {
                    single() {
                      return Promise.resolve({ data: Object.assign({ id: 'booking-1' }, payload), error: null });
                    }
                  };
                }
              };
            }
          };
        }
      };
    }
  });

  const result = await invoke(handler, {
    method: 'PATCH',
    headers: { authorization: `Bearer ${createAdminToken()}` },
    body: { id: 'booking-1', status: 'confirmed' }
  });

  assert.equal(result.statusCode, 200);
  assert.equal(updatePayload.status, 'confirmed');
  assert.match(updatePayload.confirmed_at, /^\d{4}-\d{2}-\d{2}T/);
});

test('admin PATCH can reschedule booking date and time without changing guest details', async () => {
  let updatePayload;
  const handler = loadBookingsHandler({
    from(table) {
      assert.equal(table, 'bookings');
      return {
        update(payload) {
          updatePayload = payload;
          return {
            eq(column, value) {
              assert.equal(column, 'id');
              assert.equal(value, 'booking-1');
              return {
                select() {
                  return {
                    single() {
                      return Promise.resolve({
                        data: Object.assign({
                          id: 'booking-1',
                          guest_name: 'Олена',
                          guest_phone: '+380504829136',
                          guests_count: 2,
                          status: 'confirmed'
                        }, payload),
                        error: null
                      });
                    }
                  };
                }
              };
            }
          };
        }
      };
    }
  });

  const result = await invoke(handler, {
    method: 'PATCH',
    headers: { authorization: `Bearer ${createAdminToken()}` },
    body: { id: 'booking-1', date: '2099-06-18', time: '19:30' }
  });

  assert.equal(result.statusCode, 200);
  assert.deepEqual(Object.keys(updatePayload).sort(), ['date', 'time', 'updated_at']);
  assert.equal(updatePayload.date, '2099-06-18');
  assert.equal(updatePayload.time, '19:30');
  assert.match(updatePayload.updated_at, /^\d{4}-\d{2}-\d{2}T/);
  assert.equal(result.body.booking.date, '2099-06-18');
  assert.equal(result.body.booking.time, '19:30');
});

test('admin PATCH can save internal admin notes for a booking', async () => {
  let updatePayload;
  const handler = loadBookingsHandler({
    from(table) {
      assert.equal(table, 'bookings');
      return {
        update(payload) {
          updatePayload = payload;
          return {
            eq(column, value) {
              assert.equal(column, 'id');
              assert.equal(value, 'booking-1');
              return {
                select() {
                  return {
                    single() {
                      return Promise.resolve({
                        data: Object.assign({ id: 'booking-1', status: 'pending' }, payload),
                        error: null
                      });
                    }
                  };
                }
              };
            }
          };
        }
      };
    }
  });

  const result = await invoke(handler, {
    method: 'PATCH',
    headers: { authorization: `Bearer ${createAdminToken()}` },
    body: { id: 'booking-1', admin_notes: 'Передзвонити після 18:00' }
  });

  assert.equal(result.statusCode, 200);
  assert.equal(updatePayload.admin_notes, 'Передзвонити після 18:00');
  assert.match(updatePayload.updated_at, /^\d{4}-\d{2}-\d{2}T/);
  assert.equal(result.body.booking.admin_notes, 'Передзвонити після 18:00');
});

test('public POST rejects bookings outside restaurant working hours', async () => {
  const handler = loadBookingsHandler({
    from() {
      throw new Error('database should not be called for invalid booking time');
    }
  });

  const result = await invoke(handler, {
    method: 'POST',
    body: {
      guest_name: 'Олена',
      guest_phone: '+380504829136',
      date: '2099-06-17',
      time: '10:30',
      guests_count: 2,
      occasion: 'romantic'
    }
  });

  assert.equal(result.statusCode, 400);
  assert.match(result.body.error, /робочі години/i);
});

test('public POST validates booking time against saved restaurant settings', async () => {
  let insertedPayload;
  const monday = '2099-06-22';
  const handler = loadBookingsHandler({
    from(table) {
      if (table === 'app_settings') {
        return {
          select() {
            return {
              eq() {
                return {
                  maybeSingle() {
                    return Promise.resolve({
                      data: {
                        key: 'restaurant',
                        value: {
                          workingHours: {
                            monday: { enabled: true, open: '10:00', close: '22:00' }
                          },
                          bookingRules: { maxGuests: 12, slotMinutes: 30 }
                        }
                      },
                      error: null
                    });
                  }
                };
              }
            };
          }
        };
      }
      assert.equal(table, 'bookings');
      return {
        insert(payload) {
          insertedPayload = payload;
          return {
            select() {
              return {
                single() {
                  return Promise.resolve({
                    data: Object.assign({ id: 'booking-1', created_at: '2099-06-01T10:00:00.000Z' }, payload),
                    error: null
                  });
                }
              };
            }
          };
        }
      };
    }
  });

  const result = await invoke(handler, {
    method: 'POST',
    body: {
      guest_name: 'Олена',
      guest_phone: '+380504829136',
      date: monday,
      time: '10:30',
      guests_count: 10,
      occasion: 'dinner'
    }
  });

  assert.equal(result.statusCode, 201);
  assert.equal(insertedPayload.time, '10:30');
});

test('public POST normalizes phone and creates guest booking code and token', async () => {
  let insertedPayload;
  const handler = loadBookingsHandler({
    from(table) {
      assert.equal(table, 'bookings');
      return {
        insert(payload) {
          insertedPayload = payload;
          return {
            select() {
              return {
                single() {
                  return Promise.resolve({
                    data: Object.assign({ id: 'booking-1', created_at: '2026-06-16T10:00:00.000Z' }, payload),
                    error: null
                  });
                }
              };
            }
          };
        }
      };
    }
  });

  const result = await invoke(handler, {
    method: 'POST',
    body: {
      guest_name: 'Олена',
      guest_phone: '050 482-91-36',
      date: '2099-06-17',
      time: '12:30',
      guests_count: 2,
      occasion: 'romantic',
      comment: 'біля вікна'
    }
  });

  assert.equal(result.statusCode, 201);
  assert.equal(insertedPayload.guest_phone, '+380504829136');
  assert.equal(insertedPayload.occasion, 'romantic');
  assert.match(insertedPayload.booking_code, /^RR-2099-\d{4}$/);
  assert.match(insertedPayload.guest_token, /^[a-f0-9]{48,}$/);
  assert.equal(result.body.booking.guest_phone, '+380504829136');
  assert.equal(result.body.guest_token, insertedPayload.guest_token);
});

test('public POST rejects obviously fake guest names', async () => {
  const handler = loadBookingsHandler({
    from() {
      throw new Error('database should not be called for fake booking names');
    }
  });

  const fakeNames = ['АЛЛАЛА', 'АААААА', 'TEST', 'QWERTY', '12345', '@@@@'];
  for (const [index, guest_name] of fakeNames.entries()) {
    const result = await invoke(handler, {
      method: 'POST',
      headers: { 'x-forwarded-for': `203.0.113.${20 + index}` },
      body: {
        guest_name,
        guest_phone: `+38066482913${index}`,
        date: '2099-06-17',
        time: '12:30',
        guests_count: 2
      }
    });

    assert.equal(result.statusCode, 400, guest_name);
    assert.equal(result.body.error, 'Вкажіть справжнє імʼя для бронювання.');
  }
});

test('public POST normalizes guest name spacing and case for valid Ukrainian names', async () => {
  let insertedPayload;
  const handler = loadBookingsHandler(createBookingCreateSupabase({
    onInsert(payload) {
      insertedPayload = payload;
    }
  }));

  const result = await invoke(handler, {
    method: 'POST',
    body: {
      guest_name: '  оЛЕНа   іВАНЕНКО  ',
      guest_phone: '+380674829136',
      date: '2099-06-17',
      time: '12:30',
      guests_count: 2
    }
  });

  assert.equal(result.statusCode, 201);
  assert.equal(insertedPayload.guest_name, 'Олена Іваненко');
});

test('public POST accepts normalized Ukrainian full names', async () => {
  const acceptedNames = ['Іван Петренко', 'Марія Іваненко'];
  for (const [index, guest_name] of acceptedNames.entries()) {
    let insertedPayload;
    const handler = loadBookingsHandler(createBookingCreateSupabase({
      onInsert(payload) {
        insertedPayload = payload;
      }
    }));

    const result = await invoke(handler, {
      method: 'POST',
      headers: { 'x-forwarded-for': `203.0.113.${40 + index}` },
      body: {
        guest_name,
        guest_phone: `+38067482914${index}`,
        date: '2099-06-17',
        time: '12:30',
        guests_count: 2
      }
    });

    assert.equal(result.statusCode, 201, guest_name);
    assert.equal(insertedPayload.guest_name, guest_name);
  }
});

test('public POST allows a second future active booking for the same phone', async () => {
  let insertedPayload;
  const handler = loadBookingsHandler(createBookingCreateSupabase({
    existingBookings: [
      { id: 'booking-existing', guest_phone: '+380684829136', guest_name: 'Олена', date: '2099-06-18', time: '18:00', status: 'pending', created_at: '2026-06-01T10:00:00.000Z' }
    ],
    onInsert(payload) {
      insertedPayload = payload;
    }
  }));

  const result = await invoke(handler, {
    method: 'POST',
    body: {
      guest_name: 'Марія Коваль',
      guest_phone: '+380684829136',
      date: '2099-06-19',
      time: '20:00',
      guests_count: 2
    }
  });

  assert.equal(result.statusCode, 201);
  assert.equal(insertedPayload.guest_phone, '+380684829136');
});

test('public POST rejects a third future active booking for the same phone even with another name', async () => {
  const handler = loadBookingsHandler(createBookingCreateSupabase({
    existingBookings: [
      { id: 'booking-1', guest_phone: '+380694829136', guest_name: 'Олена', date: '2099-06-18', time: '18:00', status: 'pending', created_at: '2026-06-01T10:00:00.000Z' },
      { id: 'booking-2', guest_phone: '+380694829136', guest_name: 'Іван', date: '2099-06-19', time: '19:00', status: 'confirmed', created_at: '2026-06-02T10:00:00.000Z' }
    ],
    onInsert() {
      throw new Error('third future booking should not be inserted');
    }
  }));

  const result = await invoke(handler, {
    method: 'POST',
    body: {
      guest_name: 'Петро Сидоренко',
      guest_phone: '+380694829136',
      date: '2099-06-20',
      time: '20:30',
      guests_count: 2
    }
  });

  assert.equal(result.statusCode, 409);
  assert.equal(result.body.error, 'З цього номера вже створено максимальну кількість активних бронювань.');
});

test('public POST rejects a third future booking when the same normalized name changes only 1-2 phone digits', async () => {
  const handler = loadBookingsHandler(createBookingCreateSupabase({
    existingBookings: [
      { id: 'booking-1', guest_phone: '+380991112233', guest_name: 'Іван Петренко', date: '2099-06-18', time: '18:00', status: 'pending', created_at: '2026-06-01T10:00:00.000Z' },
      { id: 'booking-2', guest_phone: '+380991112234', guest_name: 'Іван Петренко', date: '2099-06-19', time: '19:00', status: 'confirmed', created_at: '2026-06-02T10:00:00.000Z' }
    ],
    onInsert() {
      throw new Error('similar phone name-bypass booking should not be inserted');
    }
  }));

  const result = await invoke(handler, {
    method: 'POST',
    body: {
      guest_name: '  іВАН   пЕТРЕНКО ',
      guest_phone: '+380991112235',
      date: '2099-06-20',
      time: '20:30',
      guests_count: 2
    }
  });

  assert.equal(result.statusCode, 409);
  assert.equal(result.body.error, 'З цього номера вже створено максимальну кількість активних бронювань.');
});

test('public POST ignores past and cancelled bookings when applying the phone limit', async () => {
  let insertedPayload;
  const handler = loadBookingsHandler(createBookingCreateSupabase({
    existingBookings: [
      { id: 'booking-past', guest_phone: '+380664111223', guest_name: 'Олена', date: '2020-06-17', time: '12:30', status: 'confirmed', created_at: '2020-06-16T10:00:00.000Z' },
      { id: 'booking-cancelled', guest_phone: '+380664111223', guest_name: 'Олена', date: '2099-06-18', time: '18:00', status: 'cancelled', created_at: '2026-06-01T10:00:00.000Z' }
    ],
    onInsert(payload) {
      insertedPayload = payload;
    }
  }));

  const result = await invoke(handler, {
    method: 'POST',
    body: {
      guest_name: 'Наталія Мельник',
      guest_phone: '+380664111223',
      date: '2099-06-19',
      time: '19:30',
      guests_count: 2
    }
  });

  assert.equal(result.statusCode, 201);
  assert.equal(insertedPayload.guest_name, 'Наталія Мельник');
});

test('public POST rejects a similar booking for the same phone and nearby time', async () => {
  const handler = loadBookingsHandler(createBookingCreateSupabase({
    existingBookings: [
      { id: 'booking-duplicate', guest_phone: '+380664222334', guest_name: 'Олена', date: '2099-06-17', time: '18:00', status: 'pending', created_at: '2026-06-01T10:00:00.000Z' }
    ],
    onInsert() {
      throw new Error('duplicate booking should not be inserted');
    }
  }));

  const result = await invoke(handler, {
    method: 'POST',
    body: {
      guest_name: 'Олена Коваль',
      guest_phone: '+380664222334',
      date: '2099-06-17',
      time: '18:15',
      guests_count: 2
    }
  });

  assert.equal(result.statusCode, 409);
  assert.equal(result.body.error, 'Схоже бронювання вже існує.');
});

test('public POST blocks the fifth booking attempt from the same IP within 15 minutes', async () => {
  const handler = loadBookingsHandler({
    from() {
      throw new Error('database should not be called for rate-limited IP attempts');
    }
  });
  const ip = '203.0.113.90';
  const attempts = [0, 1, 2, 3].map(index => invoke(handler, {
    method: 'POST',
    headers: { 'x-forwarded-for': ip },
    body: {
      guest_name: 'TEST',
      guest_phone: `+38066455555${index}`,
      date: '2099-06-17',
      time: '12:30',
      guests_count: 2
    }
  }));

  for (const attempt of attempts) {
    const result = await attempt;
    assert.equal(result.statusCode, 400);
  }

  const blocked = await invoke(handler, {
    method: 'POST',
    headers: { 'x-forwarded-for': ip },
    body: {
      guest_name: 'TEST',
      guest_phone: '+380664555559',
      date: '2099-06-17',
      time: '12:30',
      guests_count: 2
    }
  });

  assert.equal(blocked.statusCode, 429);
  assert.equal(blocked.body.error, 'Забагато спроб бронювання. Спробуйте пізніше або звʼяжіться з рестораном.');
});

test('public POST enforces a short cooldown before another booking from the same phone', async () => {
  const recentCreatedAt = new Date(Date.now() - 30 * 1000).toISOString();
  const handler = loadBookingsHandler(createBookingCreateSupabase({
    existingBookings: [
      { id: 'booking-recent', guest_phone: '+380664333445', guest_name: 'Олена', date: '2099-06-18', time: '18:00', status: 'pending', created_at: recentCreatedAt }
    ],
    onInsert() {
      throw new Error('cooldown should block immediate insert');
    }
  }));

  const result = await invoke(handler, {
    method: 'POST',
    body: {
      guest_name: 'Олена Коваль',
      guest_phone: '+380664333445',
      date: '2099-06-19',
      time: '20:00',
      guests_count: 2
    }
  });

  assert.equal(result.statusCode, 429);
  assert.equal(result.body.error, 'Зачекайте трохи перед створенням нового бронювання.');
});

test('public POST falls back to legacy booking schema when guest columns are missing', async () => {
  let attempts = 0;
  let legacyPayload;
  const handler = loadBookingsHandler({
    from() {
      return {
        insert(payload) {
          attempts += 1;
          if (attempts === 2) legacyPayload = payload;
          return {
            select() {
              return {
                single() {
                  if (attempts === 1) {
                    return Promise.resolve({
                      data: null,
                      error: { message: "Could not find the 'booking_code' column of 'bookings' in the schema cache" }
                    });
                  }
                  return Promise.resolve({
                    data: Object.assign({ id: 'booking-legacy', created_at: '2026-06-16T10:00:00.000Z' }, payload),
                    error: null
                  });
                }
              };
            }
          };
        }
      };
    }
  });

  const result = await invoke(handler, {
    method: 'POST',
    body: {
      guest_name: 'Олена',
      guest_phone: '+380504829136',
      date: '2099-06-17',
      time: '12:30',
      guests_count: 2,
      occasion: 'romantic'
    }
  });

  assert.equal(result.statusCode, 201);
  assert.equal(attempts, 2);
  assert.equal(legacyPayload.booking_code, undefined);
  assert.equal(legacyPayload.guest_token, undefined);
  assert.equal(legacyPayload.occasion, undefined);
  assert.equal(result.body.guest_token, null);
  assert.equal(result.body.guest_features_available, false);
});

test('public POST keeps occasion and guest token when only occasion column is missing', async () => {
  let attempts = 0;
  let retryPayload;
  const handler = loadBookingsHandler({
    from() {
      return {
        insert(payload) {
          attempts += 1;
          if (attempts === 2) retryPayload = payload;
          return {
            select() {
              return {
                single() {
                  if (attempts === 1) {
                    return Promise.resolve({
                      data: null,
                      error: { message: "Could not find the 'occasion' column of 'bookings' in the schema cache" }
                    });
                  }
                  return Promise.resolve({
                    data: Object.assign({ id: 'booking-occasion-fallback', created_at: '2026-06-16T10:00:00.000Z' }, payload),
                    error: null
                  });
                }
              };
            }
          };
        }
      };
    }
  });

  const result = await invoke(handler, {
    method: 'POST',
    body: {
      guest_name: 'Олена',
      guest_phone: '+380504829136',
      date: '2099-06-17',
      time: '12:30',
      guests_count: 2,
      occasion: 'romantic',
      comment: 'біля вікна'
    }
  });

  assert.equal(result.statusCode, 201);
  assert.equal(attempts, 2);
  assert.equal(retryPayload.occasion, undefined);
  assert.match(retryPayload.booking_code, /^RR-2099-\d{4}$/);
  assert.match(retryPayload.guest_token, /^[a-f0-9]{48,}$/);
  assert.match(retryPayload.comment, /^__RR_BOOKING__/);
  assert.equal(result.body.booking.occasion, 'romantic');
  assert.equal(result.body.booking.comment, 'біля вікна');
  assert.equal(result.body.guest_token, retryPayload.guest_token);
  assert.equal(result.body.guest_features_available, true);
});

test('public POST rejects invalid phone numbers', async () => {
  const handler = loadBookingsHandler({
    from() {
      throw new Error('database should not be called for invalid phone');
    }
  });

  const result = await invoke(handler, {
    method: 'POST',
    body: {
      guest_name: 'Олена',
      guest_phone: '12345',
      date: '2026-06-17',
      time: '12:30',
      guests_count: 2,
      occasion: 'dinner'
    }
  });

  assert.equal(result.statusCode, 400);
  assert.match(result.body.error, /телефон/i);
});

test('public POST rejects patterned phone numbers with a plain phone error', async () => {
  const invalidPhones = [
    '0501234567',
    '+38 (050) 123-45-67',
    '0507654321',
    '0501111111',
    '0500000000',
    '0501212121'
  ];

  for (const guest_phone of invalidPhones) {
    const handler = loadBookingsHandler({
      from() {
        throw new Error(`database should not be called for patterned phone ${guest_phone}`);
      }
    });

    const result = await invoke(handler, {
      headers: { 'x-forwarded-for': `203.0.113.${120 + invalidPhones.indexOf(guest_phone)}` },
      method: 'POST',
      body: {
        guest_name: 'Олена',
        guest_phone,
        date: '2026-06-17',
        time: '12:30',
        guests_count: 2,
        occasion: 'dinner'
      }
    });

    assert.equal(result.statusCode, 400, guest_phone);
    assert.equal(result.body.error, 'Невірно вказаний номер телефону');
    assert.doesNotMatch(result.body.error, /україн/i);
  }
});

test('guest GET returns booking by guest token without admin session', async () => {
  const handler = loadBookingsHandler({
    from(table) {
      assert.equal(table, 'bookings');
      return {
        select(columns) {
          assert.equal(columns, '*');
          return {
            eq(column, value) {
              assert.equal(column, 'guest_token');
              assert.equal(value, 'guest-token-1');
              return {
                single() {
                  return Promise.resolve({
                    data: { id: 'booking-1', guest_token: 'guest-token-1', status: 'pending', comment: '' },
                    error: null
                  });
                }
              };
            }
          };
        }
      };
    }
  });

  const result = await invoke(handler, {
    query: { guest: '1' },
    headers: { 'x-guest-token': 'guest-token-1' }
  });

  assert.equal(result.statusCode, 200);
  assert.equal(result.body.booking.id, 'booking-1');
  assert.match(result.body.serverNow, /^\d{4}-\d{2}-\d{2}T/);
  assert.equal(result.body.guestPanelVisible, true);
});

test('guest booking access closes edit/email at exactly two hours and panel at exactly twelve hours', () => {
  const { guestBookingAccess } = require('../lib/server/bookings.js');
  const settings = {
    bookingRules: {
      editLockHours: 2,
      changeRequestLimit: 1
    }
  };
  const booking = { date: '2099-06-17', time: '09:00', status: 'confirmed' };
  const bookingAt = new Date('2099-06-17T09:00:00').getTime();

  assert.equal(guestBookingAccess(booking, settings, bookingAt - 2 * 60 * 60 * 1000 - 1).canEditReservation, true);
  assert.equal(guestBookingAccess(booking, settings, bookingAt - 2 * 60 * 60 * 1000).canEditReservation, false);
  assert.equal(guestBookingAccess(booking, settings, bookingAt - 60 * 60 * 1000).canSendEmailCopy, false);
  assert.equal(guestBookingAccess(booking, settings, bookingAt).guestPanelVisible, true);
  assert.equal(guestBookingAccess(booking, settings, bookingAt + 12 * 60 * 60 * 1000 - 1).guestPanelVisible, true);
  assert.equal(guestBookingAccess(booking, settings, bookingAt + 12 * 60 * 60 * 1000).guestPanelVisible, false);
});

test('guest GET returns no booking data after the twelve hour guest panel window', async () => {
  const expired = bookingPartsFromDate(new Date(Date.now() - 13 * 60 * 60 * 1000));
  const handler = loadBookingsHandler({
    from(table) {
      if (table === 'app_settings') throw new Error('settings not configured');
      assert.equal(table, 'bookings');
      return {
        select() {
          return {
            eq() {
              return {
                single() {
                  return Promise.resolve({
                    data: {
                      id: 'booking-expired',
                      guest_token: 'guest-token-1',
                      status: 'confirmed',
                      date: expired.date,
                      time: expired.time,
                      comment: ''
                    },
                    error: null
                  });
                }
              };
            }
          };
        }
      };
    }
  });

  const result = await invoke(handler, {
    query: { guest: '1' },
    headers: { 'x-guest-token': 'guest-token-1' }
  });

  assert.equal(result.statusCode, 200);
  assert.equal(result.body.booking, null);
  assert.equal(result.body.guestPanelVisible, false);
  assert.equal(result.body.canLeaveReview, false);
  assert.equal(result.body.canCopyRequestNumber, false);
  assert.equal(result.body.error, undefined);
});

test('guest GET does not expose internal admin notes', async () => {
  const handler = loadBookingsHandler({
    from(table) {
      assert.equal(table, 'bookings');
      return {
        select() {
          return {
            eq() {
              return {
                single() {
                  return Promise.resolve({
                    data: {
                      id: 'booking-1',
                      guest_token: 'guest-token-1',
                      status: 'pending',
                      comment: '',
                      admin_notes: 'VIP, підготувати тихий столик'
                    },
                    error: null
                  });
                }
              };
            }
          };
        }
      };
    }
  });

  const result = await invoke(handler, {
    query: { guest: '1' },
    headers: { 'x-guest-token': 'guest-token-1' }
  });

  assert.equal(result.statusCode, 200);
  assert.equal(result.body.booking.id, 'booking-1');
  assert.equal(result.body.booking.admin_notes, undefined);
});

test('guest POST emails a booking copy only through a valid guest token', async () => {
  const previousEnv = {
    RESEND_API_KEY: process.env.RESEND_API_KEY,
    EMAIL_FROM: process.env.EMAIL_FROM
  };
  const previousFetch = global.fetch;
  process.env.RESEND_API_KEY = 're_test';
  process.env.EMAIL_FROM = 'Royals Resto <no-reply@example.com>';
  let emailBody;
  let updatePayload;
  global.fetch = async (url, options) => {
    emailBody = JSON.parse(options.body);
    return { ok: true, json: async () => ({ id: 'email-1' }) };
  };

  const booking = {
    id: 'booking-1',
    booking_code: 'RR-2026-1234',
    guest_token: 'guest-token-1',
    guest_name: 'Олена',
    guest_phone: '+380504829136',
    date: '2099-06-17',
    time: '18:30',
    guests_count: 4,
    occasion: 'birthday',
    comment: 'Біля вікна',
    status: 'confirmed',
    admin_notes: 'VIP, підготувати тихий столик',
    pending_changes: { time: '19:00' },
    last_email_sent_at: null
  };
  const handler = loadBookingsHandler({
    from(table) {
      assert.equal(table, 'bookings');
      return {
        select() {
          return {
            eq(column, value) {
              assert.equal(column, 'guest_token');
              assert.equal(value, 'guest-token-1');
              return {
                single() {
                  return Promise.resolve({ data: booking, error: null });
                }
              };
            }
          };
        },
        update(payload) {
          updatePayload = payload;
          return {
            eq(column, value) {
              assert.equal(column, 'id');
              assert.equal(value, 'booking-1');
              return {
                select() {
                  return {
                    single() {
                      return Promise.resolve({ data: Object.assign({}, booking, payload), error: null });
                    }
                  };
                }
              };
            }
          };
        }
      };
    }
  });

  try {
    const result = await invoke(handler, {
      method: 'POST',
      query: { guest: '1' },
      headers: { 'x-guest-token': 'guest-token-1' },
      body: { action: 'email-copy', email: 'guest@example.com' }
    });

    assert.equal(result.statusCode, 200);
    assert.equal(result.body.emailConfigured, true);
    assert.equal(emailBody.to, 'guest@example.com');
    assert.match(emailBody.subject, /RR-2026-1234/);
    assert.match(emailBody.html, /Олена/);
    assert.match(emailBody.html, /\+380\*\*\*\*\*9136/);
    assert.match(emailBody.html, /17\.06\.2099/);
    assert.match(emailBody.html, /18:30/);
    assert.doesNotMatch(emailBody.html, /VIP/);
    assert.doesNotMatch(emailBody.html, /pending_changes|admin_notes|guest-token-1/);
    assert.match(updatePayload.last_email_sent_at, /^\d{4}-\d{2}-\d{2}T/);
  } finally {
    global.fetch = previousFetch;
    for (const [key, value] of Object.entries(previousEnv)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
});

test('guest POST booking email copy requires a guest token', async () => {
  const handler = loadBookingsHandler({
    from() {
      throw new Error('database should not be called without guest token');
    }
  });

  const result = await invoke(handler, {
    method: 'POST',
    query: { guest: '1' },
    body: { action: 'email-copy', email: 'guest@example.com' }
  });

  assert.equal(result.statusCode, 401);
  assert.match(result.body.error, /Гостьовий доступ/);
});

test('guest POST booking email copy does not fail before Resend is configured', async () => {
  const previousEnv = {
    RESEND_API_KEY: process.env.RESEND_API_KEY,
    EMAIL_FROM: process.env.EMAIL_FROM
  };
  delete process.env.RESEND_API_KEY;
  delete process.env.EMAIL_FROM;
  const booking = {
    id: 'booking-1',
    booking_code: 'RR-2026-1234',
    guest_token: 'guest-token-1',
    guest_name: 'Олена',
    guest_phone: '+380504829136',
    date: '2099-06-17',
    time: '18:30',
    guests_count: 4,
    occasion: 'birthday',
    comment: '',
    status: 'pending',
    last_email_sent_at: null
  };
  const handler = loadBookingsHandler({
    from(table) {
      assert.equal(table, 'bookings');
      return {
        select() {
          return {
            eq() {
              return {
                single() {
                  return Promise.resolve({ data: booking, error: null });
                }
              };
            }
          };
        },
        update() {
          throw new Error('database should not update rate limit when email is not configured');
        }
      };
    }
  });

  try {
    const result = await invoke(handler, {
      method: 'POST',
      query: { guest: '1' },
      headers: { 'x-guest-token': 'guest-token-1' },
      body: { action: 'email-copy', email: 'guest@example.com' }
    });

    assert.equal(result.statusCode, 200);
    assert.equal(result.body.emailConfigured, false);
    assert.match(result.body.message, /підключення поштового сервісу/);
  } finally {
    for (const [key, value] of Object.entries(previousEnv)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
});

test('guest POST booking email copy rate limits repeated sends for one booking', async () => {
  const previousEnv = {
    RESEND_API_KEY: process.env.RESEND_API_KEY,
    EMAIL_FROM: process.env.EMAIL_FROM
  };
  process.env.RESEND_API_KEY = 're_test';
  process.env.EMAIL_FROM = 'Royals Resto <no-reply@example.com>';
  const booking = {
    id: 'booking-1',
    booking_code: 'RR-2026-1234',
    guest_token: 'guest-token-1',
    guest_name: 'Олена',
    guest_phone: '+380504829136',
    date: '2099-06-17',
    time: '18:30',
    guests_count: 4,
    occasion: 'birthday',
    comment: '',
    status: 'pending',
    last_email_sent_at: new Date().toISOString()
  };
  const handler = loadBookingsHandler({
    from(table) {
      assert.equal(table, 'bookings');
      return {
        select() {
          return {
            eq() {
              return {
                single() {
                  return Promise.resolve({ data: booking, error: null });
                }
              };
            }
          };
        },
        update() {
          throw new Error('database should not update during rate limit');
        }
      };
    }
  });

  try {
    const result = await invoke(handler, {
      method: 'POST',
      query: { guest: '1' },
      headers: { 'x-guest-token': 'guest-token-1' },
      body: { action: 'email-copy', email: 'guest@example.com' }
    });

    assert.equal(result.statusCode, 429);
    assert.match(result.body.error, /хвилину/);
  } finally {
    for (const [key, value] of Object.entries(previousEnv)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
});

test('guest POST booking email copy is blocked at or after the two hour limit', async () => {
  const soon = bookingPartsFromDate(new Date(Date.now() + 60 * 60 * 1000));
  const booking = {
    id: 'booking-1',
    booking_code: 'RR-2026-1234',
    guest_token: 'guest-token-1',
    guest_name: 'Олена',
    guest_phone: '+380504829136',
    date: soon.date,
    time: soon.time,
    guests_count: 4,
    occasion: 'birthday',
    comment: '',
    status: 'pending',
    last_email_sent_at: null
  };
  const previousFetch = global.fetch;
  global.fetch = async () => {
    throw new Error('email should not be sent after the two hour limit');
  };
  const handler = loadBookingsHandler({
    from(table) {
      if (table === 'app_settings') throw new Error('settings not configured');
      assert.equal(table, 'bookings');
      return {
        select() {
          return {
            eq() {
              return {
                single() {
                  return Promise.resolve({ data: booking, error: null });
                }
              };
            }
          };
        },
        update() {
          throw new Error('database should not update when email copy is blocked');
        }
      };
    }
  });

  try {
    const result = await invoke(handler, {
      method: 'POST',
      query: { guest: '1' },
      headers: { 'x-guest-token': 'guest-token-1' },
      body: { action: 'email-copy', email: 'guest@example.com' }
    });

    assert.equal(result.statusCode, 409);
    assert.match(result.body.error, /Надсилання копії закрито/);
  } finally {
    global.fetch = previousFetch;
  }
});

test('guest PATCH stores one pending change request for an unconfirmed booking', async () => {
  const calls = [];
  const existing = {
    id: 'booking-1',
    guest_token: 'guest-token-1',
    status: 'pending',
    guest_name: 'Олена',
    guest_phone: '+380504829136',
    date: '2099-06-17',
    time: '18:00',
    guests_count: 2,
    occasion: 'romantic',
    comment: ''
  };
  const handler = loadBookingsHandler({
    from(table) {
      assert.equal(table, 'bookings');
      return {
        select() {
          return {
            eq(column, value) {
              calls.push(['select-eq', column, value]);
              return {
                single() {
                  return Promise.resolve({ data: existing, error: null });
                }
              };
            }
          };
        },
        update(payload) {
          calls.push(['update', payload]);
          return {
            eq(column, value) {
              assert.equal(column, 'id');
              assert.equal(value, 'booking-1');
              return {
                select() {
                  return {
                    single() {
                      return Promise.resolve({ data: Object.assign({}, existing, payload), error: null });
                    }
                  };
                }
              };
            }
          };
        }
      };
    }
  });

  const result = await invoke(handler, {
    method: 'PATCH',
    query: { guest: '1' },
    headers: { 'x-guest-token': 'guest-token-1' },
    body: {
      guest_name: 'Олена',
      guest_phone: '0504829136',
      date: '2099-06-17',
      time: '19:00',
      guests_count: 4,
      occasion: 'birthday',
      comment: 'дитячий стілець'
    }
  });

  assert.equal(result.statusCode, 200);
  const updateCall = calls.find(call => call[0] === 'update')[1];
  assert.equal(updateCall.status, 'changes_pending');
  assert.equal(updateCall.pending_changes.time, '19:00');
  assert.equal(updateCall.pending_changes.guest_phone, '+380504829136');
  assert.equal(updateCall.pending_changes.guests_count, 4);
  assert.match(updateCall.changes_requested_at, /^\d{4}-\d{2}-\d{2}T/);
  assert.equal(result.body.booking.status, 'changes_pending');
});

test('guest PATCH rejects a second booking change request', async () => {
  const existing = {
    id: 'booking-1',
    guest_token: 'guest-token-1',
    status: 'confirmed',
    guest_name: 'Олена',
    guest_phone: '+380504829136',
    date: '2099-06-17',
    time: '18:00',
    guests_count: 2,
    occasion: 'romantic',
    comment: '',
    changes_requested_at: '2026-06-16T10:00:00.000Z'
  };
  const handler = loadBookingsHandler({
    from(table) {
      assert.equal(table, 'bookings');
      return {
        select() {
          return {
            eq(column, value) {
              assert.equal(column, 'guest_token');
              assert.equal(value, 'guest-token-1');
              return {
                single() {
                  return Promise.resolve({ data: existing, error: null });
                }
              };
            }
          };
        },
        update() {
          throw new Error('database should not update a second guest change');
        }
      };
    }
  });

  const result = await invoke(handler, {
    method: 'PATCH',
    query: { guest: '1' },
    headers: { 'x-guest-token': 'guest-token-1' },
    body: {
      guest_name: 'Олена',
      guest_phone: '0504829136',
      date: '2099-06-17',
      time: '19:00',
      guests_count: 4,
      occasion: 'birthday',
      comment: 'дитячий стілець'
    }
  });

  assert.equal(result.statusCode, 409);
  assert.match(result.body.error, /лише один раз/);
});

test('guest PATCH stores pending changes for confirmed booking instead of overwriting it', async () => {
  let updatePayload;
  const existing = {
    id: 'booking-1',
    guest_token: 'guest-token-1',
    status: 'confirmed',
    guest_name: 'Олена',
    guest_phone: '+380504829136',
    date: '2099-06-17',
    time: '18:00',
    guests_count: 2,
    occasion: 'romantic',
    comment: '',
    confirmed_at: '2026-06-16T10:00:00.000Z'
  };
  const handler = loadBookingsHandler({
    from(table) {
      assert.equal(table, 'bookings');
      return {
        select() {
          return {
            eq() {
              return {
                single() {
                  return Promise.resolve({ data: existing, error: null });
                }
              };
            }
          };
        },
        update(payload) {
          updatePayload = payload;
          return {
            eq(column, value) {
              assert.equal(column, 'id');
              assert.equal(value, 'booking-1');
              return {
                select() {
                  return {
                    single() {
                      return Promise.resolve({ data: Object.assign({}, existing, payload), error: null });
                    }
                  };
                }
              };
            }
          };
        }
      };
    }
  });

  const result = await invoke(handler, {
    method: 'PATCH',
    query: { guest: '1' },
    headers: { 'x-guest-token': 'guest-token-1' },
    body: {
      guest_name: 'Олена',
      guest_phone: '+380504829136',
      date: '2099-06-17',
      time: '19:30',
      guests_count: 6,
      occasion: 'birthday',
      comment: 'потрібен дитячий стілець'
    }
  });

  assert.equal(result.statusCode, 200);
  assert.equal(updatePayload.status, 'changes_pending');
  assert.equal(updatePayload.time, undefined);
  assert.equal(updatePayload.pending_changes.time, '19:30');
  assert.equal(updatePayload.pending_changes.guests_count, 6);
  assert.match(updatePayload.changes_requested_at, /^\d{4}-\d{2}-\d{2}T/);
  assert.equal(result.body.booking.status, 'changes_pending');
});

test('guest PATCH rejects edits less than two hours before booking', async () => {
  const soon = new Date(Date.now() + 60 * 60 * 1000);
  const date = soon.toISOString().slice(0, 10);
  const time = soon.toISOString().slice(11, 16);
  const handler = loadBookingsHandler({
    from(table) {
      assert.equal(table, 'bookings');
      return {
        select() {
          return {
            eq() {
              return {
                single() {
                  return Promise.resolve({
                    data: {
                      id: 'booking-1',
                      guest_token: 'guest-token-1',
                      status: 'pending',
                      date,
                      time,
                      comment: ''
                    },
                    error: null
                  });
                }
              };
            }
          };
        }
      };
    }
  });

  const result = await invoke(handler, {
    method: 'PATCH',
    query: { guest: '1' },
    headers: { 'x-guest-token': 'guest-token-1' },
    body: {
      guest_name: 'Олена',
      guest_phone: '+380504829136',
      date,
      time,
      guests_count: 2,
      occasion: 'dinner',
      comment: ''
    }
  });

  assert.equal(result.statusCode, 409);
  assert.match(result.body.error, /2 години/);
});

test('admin PATCH can approve pending changes into the confirmed booking', async () => {
  const existing = {
    id: 'booking-1',
    status: 'changes_pending',
    guest_name: 'Олена',
    guest_phone: '+380504829136',
    date: '2099-06-17',
    time: '18:00',
    guests_count: 2,
    occasion: 'romantic',
    comment: '',
    changes_requested_at: '2026-06-16T10:00:00.000Z',
    pending_changes: {
      guest_name: 'Олена',
      guest_phone: '+380504829136',
      date: '2099-06-17',
      time: '19:30',
      guests_count: 6,
      occasion: 'birthday',
      comment: 'дитячий стілець'
    }
  };
  let updatePayload;
  const handler = loadBookingsHandler({
    from(table) {
      assert.equal(table, 'bookings');
      return {
        select() {
          return {
            eq() {
              return {
                single() {
                  return Promise.resolve({ data: existing, error: null });
                }
              };
            }
          };
        },
        update(payload) {
          updatePayload = payload;
          return {
            eq() {
              return {
                select() {
                  return {
                    single() {
                      return Promise.resolve({ data: Object.assign({}, existing, payload), error: null });
                    }
                  };
                }
              };
            }
          };
        }
      };
    }
  });

  const result = await invoke(handler, {
    method: 'PATCH',
    headers: { authorization: `Bearer ${createAdminToken()}` },
    body: { id: 'booking-1', action: 'approve_changes' }
  });

  assert.equal(result.statusCode, 200);
  assert.equal(updatePayload.status, 'confirmed');
  assert.equal(updatePayload.time, '19:30');
  assert.equal(updatePayload.guests_count, 6);
  assert.equal(updatePayload.pending_changes, null);
  assert.equal(updatePayload.changes_requested_at, '2026-06-16T10:00:00.000Z');
});

test('admin PATCH rejects obsolete reject_changes action', async () => {
  const handler = loadBookingsHandler({
    from(table) {
      assert.equal(table, 'bookings');
      return {
        update() {
          throw new Error('database should not update rejected guest changes');
        }
      };
    }
  });

  const result = await invoke(handler, {
    method: 'PATCH',
    headers: { authorization: `Bearer ${createAdminToken()}` },
    body: { id: 'booking-1', action: 'reject_changes' }
  });

  assert.equal(result.statusCode, 400);
  assert.match(result.body.error, /Невідома дія/i);
});

test('admin PATCH rejects non-confirmation status changes', async () => {
  const handler = loadBookingsHandler({
    from() {
      throw new Error('database should not be called');
    }
  });

  const result = await invoke(handler, {
    method: 'PATCH',
    headers: { authorization: `Bearer ${createAdminToken()}` },
    body: { id: 'booking-1', status: 'cancelled' }
  });

  assert.equal(result.statusCode, 400);
});

test('admin DELETE removes pending booking by id', async () => {
  const calls = [];
  const handler = loadBookingsHandler({
    from(table) {
      assert.equal(table, 'bookings');
      return {
        select() {
          return {
            eq(column, value) {
              calls.push(['select-eq', column, value]);
              return {
                single() {
                  return Promise.resolve({ data: { id: 'booking-1', status: 'pending' }, error: null });
                }
              };
            }
          };
        },
        delete() {
          return {
            eq(column, value) {
              calls.push(['delete-eq', column, value]);
              return Promise.resolve({ error: null });
            }
          };
        }
      };
    }
  });

  const result = await invoke(handler, {
    method: 'DELETE',
    headers: { authorization: `Bearer ${createAdminToken()}` },
    body: { id: 'booking-1' }
  });

  assert.equal(result.statusCode, 200);
  assert.deepEqual(calls, [
    ['select-eq', 'id', 'booking-1'],
    ['delete-eq', 'id', 'booking-1']
  ]);
});

test('admin DELETE rejects confirmed booking before retention expiry', async () => {
  const handler = loadBookingsHandler({
    from(table) {
      assert.equal(table, 'bookings');
      return {
        select() {
          return {
            eq() {
              return {
                single() {
                  return Promise.resolve({
                    data: { id: 'booking-1', status: 'confirmed', confirmed_at: new Date().toISOString() },
                    error: null
                  });
                }
              };
            }
          };
        }
      };
    }
  });

  const result = await invoke(handler, {
    method: 'DELETE',
    headers: { authorization: `Bearer ${createAdminToken()}` },
    body: { id: 'booking-1' }
  });

  assert.equal(result.statusCode, 409);
});

test('legacy schema stores confirmed_at in comment when column is missing', async () => {
  const updates = [];
  const handler = loadBookingsHandler({
    from(table) {
      assert.equal(table, 'bookings');
      return {
        update(payload) {
          updates.push(payload);
          return {
            eq() {
              return {
                select() {
                  return {
                    single() {
                      if (Object.hasOwn(payload, 'confirmed_at')) {
                        return Promise.resolve({ data: null, error: new Error("Could not find the 'confirmed_at' column of 'bookings' in the schema cache") });
                      }
                      return Promise.resolve({
                        data: { id: 'booking-1', status: 'confirmed', comment: payload.comment },
                        error: null
                      });
                    }
                  };
                }
              };
            }
          };
        },
        select(columns) {
          assert.equal(columns, '*');
          return {
            eq() {
              return {
                single() {
                  return Promise.resolve({
                    data: { id: 'booking-1', status: 'pending', comment: 'Будь ласка, біля вікна' },
                    error: null
                  });
                }
              };
            }
          };
        }
      };
    }
  });

  const result = await invoke(handler, {
    method: 'PATCH',
    headers: { authorization: `Bearer ${createAdminToken()}` },
    body: { id: 'booking-1', status: 'confirmed' }
  });

  assert.equal(result.statusCode, 200);
  assert.equal(updates.length, 2);
  assert.equal(Object.hasOwn(updates[1], 'confirmed_at'), false);
  assert.match(updates[1].comment, /^__RR_BOOKING__/);
  assert.equal(result.body.booking.status, 'confirmed');
  assert.equal(result.body.booking.comment, 'Будь ласка, біля вікна');
  assert.match(result.body.booking.confirmed_at, /^\d{4}-\d{2}-\d{2}T/);
});

test('legacy schema stores internal admin notes in comment when column is missing', async () => {
  const updates = [];
  const handler = loadBookingsHandler({
    from(table) {
      assert.equal(table, 'bookings');
      return {
        update(payload) {
          updates.push(payload);
          return {
            eq() {
              return {
                select() {
                  return {
                    single() {
                      if (Object.hasOwn(payload, 'admin_notes')) {
                        return Promise.resolve({ data: null, error: new Error("Could not find the 'admin_notes' column of 'bookings' in the schema cache") });
                      }
                      return Promise.resolve({
                        data: { id: 'booking-1', status: 'pending', comment: payload.comment },
                        error: null
                      });
                    }
                  };
                }
              };
            }
          };
        },
        select(columns) {
          assert.equal(columns, '*');
          return {
            eq() {
              return {
                single() {
                  return Promise.resolve({
                    data: { id: 'booking-1', status: 'pending', comment: 'Гість просить біля вікна' },
                    error: null
                  });
                }
              };
            }
          };
        }
      };
    }
  });

  const result = await invoke(handler, {
    method: 'PATCH',
    headers: { authorization: `Bearer ${createAdminToken()}` },
    body: { id: 'booking-1', admin_notes: 'Передзвонити після 18:00' }
  });

  assert.equal(result.statusCode, 200);
  assert.equal(updates.length, 2);
  assert.equal(Object.hasOwn(updates[1], 'admin_notes'), false);
  assert.match(updates[1].comment, /^__RR_BOOKING__/);
  assert.equal(result.body.booking.comment, 'Гість просить біля вікна');
  assert.equal(result.body.booking.admin_notes, 'Передзвонити після 18:00');
});

test('cron cleanup requires CRON_SECRET when configured', async () => {
  const previous = process.env.CRON_SECRET;
  process.env.CRON_SECRET = 'secret-cron-token';
  const handler = loadBookingsCleanupHandler({
    from() {
      throw new Error('database should not be called without the cron secret');
    }
  });

  const result = await invoke(handler, {
    headers: { 'user-agent': 'vercel-cron/1.0' }
  });

  assert.equal(result.statusCode, 401);
  if (previous === undefined) delete process.env.CRON_SECRET;
  else process.env.CRON_SECRET = previous;
});

test('cron cleanup deletes expired confirmed bookings', async () => {
  const previous = process.env.CRON_SECRET;
  process.env.CRON_SECRET = 'secret-cron-token';
  const deletedIds = [];
  const handler = loadBookingsCleanupHandler({
    from(table) {
      assert.equal(table, 'bookings');
      return {
        select() {
          return this;
        },
        order() {
          return Promise.resolve({
            data: [
              {
                id: 'expired-confirmed',
                status: 'confirmed',
                confirmed_at: new Date(Date.now() - 8 * 86400000).toISOString()
              },
              {
                id: 'pending',
                status: 'pending',
                confirmed_at: null
              }
            ],
            error: null
          });
        },
        delete() {
          return {
            eq(column, value) {
              assert.equal(column, 'id');
              deletedIds.push(value);
              return Promise.resolve({ error: null });
            }
          };
        }
      };
    }
  });

  const result = await invoke(handler, {
    headers: { authorization: 'Bearer secret-cron-token' }
  });

  assert.equal(result.statusCode, 200);
  assert.deepEqual(deletedIds, ['expired-confirmed']);
  assert.deepEqual(result.body, { ok: true, activeBookings: 1 });
  if (previous === undefined) delete process.env.CRON_SECRET;
  else process.env.CRON_SECRET = previous;
});
