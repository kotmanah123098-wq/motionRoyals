const assert = require('node:assert/strict');
const { EventEmitter } = require('node:events');
const test = require('node:test');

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

function loadBookingsHandler(fakeSupabase) {
  shared.getSupabaseAdmin = () => fakeSupabase;
  delete require.cache[require.resolve('../lib/server/bookings.js')];
  delete require.cache[require.resolve('../api/bookings/index.js')];
  return require('../api/bookings/index.js');
}

function createServiceNotesSupabase({ bookings = [], notes = [] } = {}) {
  const state = {
    insertedNote: null
  };

  return {
    state,
    from(table) {
      if (table === 'bookings') {
        return {
          select() {
            return this;
          },
          order() {
            return Promise.resolve({ data: bookings, error: null });
          },
          eq(column, value) {
            assert.equal(column, 'guest_token');
            return {
              single() {
                const booking = bookings.find(item => item.guest_token === value);
                return Promise.resolve({ data: booking || null, error: null });
              }
            };
          },
          delete() {
            return {
              eq() {
                return Promise.resolve({ error: null });
              }
            };
          }
        };
      }

      if (table === 'guest_service_notes') {
        return {
          select() {
            return {
              eq(column, value) {
                assert.equal(column, 'normalized_phone');
                return {
                  order() {
                    return Promise.resolve({
                      data: notes.filter(note => note.normalized_phone === value),
                      error: null
                    });
                  }
                };
              }
            };
          },
          insert(payload) {
            const inserted = Object.assign({
              id: 'note-1',
              created_at: '2026-07-06T12:00:00.000Z'
            }, payload);
            notes.unshift(inserted);
            state.insertedNote = inserted;
            return {
              select() {
                return {
                  single() {
                    return Promise.resolve({ data: inserted, error: null });
                  }
                };
              }
            };
          }
        };
      }

      throw new Error(`Unexpected table ${table}`);
    }
  };
}

test('admin can read guest service note history by phone', async () => {
  const handler = loadBookingsHandler(createServiceNotesSupabase({
    notes: [
      {
        id: 'note-2',
        normalized_phone: '+380504829136',
        note: 'Просить тихий столик',
        created_at: '2026-06-01T10:00:00.000Z',
        created_by_label: 'admin'
      }
    ]
  }));

  const result = await invoke(handler, {
    headers: { authorization: `Bearer ${createAdminToken()}` },
    query: { action: 'service-notes', phone: '050 482 91 36' }
  });

  assert.equal(result.statusCode, 200);
  assert.equal(result.body.normalized_phone, '+380504829136');
  assert.equal(result.body.notes.length, 1);
  assert.equal(result.body.notes[0].note, 'Просить тихий столик');
});

test('admin can add a new guest service note by normalized phone', async () => {
  const fakeSupabase = createServiceNotesSupabase();
  const handler = loadBookingsHandler(fakeSupabase);

  const result = await invoke(handler, {
    method: 'POST',
    headers: { authorization: `Bearer ${createAdminToken()}` },
    query: { action: 'service-notes' },
    body: {
      phone: '+38 (050) 482-91-36',
      note: 'Передзвонювати після 18:00'
    }
  });

  assert.equal(result.statusCode, 201);
  assert.equal(fakeSupabase.state.insertedNote.normalized_phone, '+380504829136');
  assert.equal(fakeSupabase.state.insertedNote.note, 'Передзвонювати після 18:00');
  assert.equal(fakeSupabase.state.insertedNote.created_by, 'admin-1');
  assert.equal(result.body.notes.length, 1);
  assert.equal(result.body.notes[0].normalized_phone, '+380504829136');
});

test('admin bookings list marks new bookings from the same phone when service notes already exist', async () => {
  const handler = loadBookingsHandler(createServiceNotesSupabase({
    bookings: [
      { id: 'booking-1', guest_phone: '+380504829136', guest_name: 'Олена', status: 'pending', comment: '' },
      { id: 'booking-2', guest_phone: '+380504829136', guest_name: 'Олена', status: 'pending', comment: '' }
    ],
    notes: [
      {
        id: 'note-1',
        normalized_phone: '+380504829136',
        note: 'Завжди просить стіл біля вікна',
        created_at: '2026-06-01T10:00:00.000Z'
      }
    ]
  }));

  const result = await invoke(handler, {
    headers: { authorization: `Bearer ${createAdminToken()}` }
  });

  assert.equal(result.statusCode, 200);
  assert.equal(result.body.bookings.length, 2);
  assert.equal(result.body.bookings[0].has_guest_service_notes, true);
  assert.equal(result.body.bookings[0].guest_service_notes_count, 1);
  assert.equal(result.body.bookings[1].has_guest_service_notes, true);
  assert.equal(result.body.bookings[1].normalized_phone, '+380504829136');
});

test('guest booking response does not expose guest service note flags', async () => {
  const handler = loadBookingsHandler(createServiceNotesSupabase({
    bookings: [
      {
        id: 'booking-1',
        guest_token: 'guest-token-1',
        guest_phone: '+380504829136',
        guest_name: 'Олена',
        status: 'pending',
        comment: '',
        admin_notes: 'VIP'
      }
    ]
  }));

  const result = await invoke(handler, {
    headers: { 'x-guest-token': 'guest-token-1' },
    query: { guest: '1' }
  });

  assert.equal(result.statusCode, 200);
  assert.equal(result.body.booking.admin_notes, undefined);
  assert.equal(Object.hasOwn(result.body.booking, 'has_guest_service_notes'), false);
  assert.equal(Object.hasOwn(result.body.booking, 'guest_service_notes_count'), false);
  assert.equal(Object.hasOwn(result.body.booking, 'normalized_phone'), false);
});

test('guest service notes API is admin-only', async () => {
  const handler = loadBookingsHandler({
    from() {
      throw new Error('database should not be reached without admin auth');
    }
  });

  const result = await invoke(handler, {
    query: { action: 'service-notes', phone: '+380504829136' }
  });

  assert.equal(result.statusCode, 401);
  assert.equal(result.body.error, 'Потрібно увійти в акаунт');
});

test('guest service notes POST does not misreport permission errors as inactive schema', async () => {
  const handler = loadBookingsHandler({
    from(table) {
      assert.equal(table, 'guest_service_notes');
      return {
        insert() {
          return {
            select() {
              return {
                single() {
                  return Promise.resolve({
                    data: null,
                    error: { message: 'permission denied for table guest_service_notes' }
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
    headers: { authorization: `Bearer ${createAdminToken()}` },
    query: { action: 'service-notes' },
    body: {
      phone: '+38 (050) 482-91-36',
      note: 'Тестова нотатка'
    }
  });

  assert.equal(result.statusCode, 500);
  assert.equal(result.body.error, 'permission denied for table guest_service_notes');
});
