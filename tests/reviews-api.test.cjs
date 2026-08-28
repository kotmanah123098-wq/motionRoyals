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

function loadReviewsHandler(fakeSupabase) {
  shared.getSupabaseAdmin = () => fakeSupabase;
  delete require.cache[require.resolve('../lib/server/reviews.js')];
  delete require.cache[require.resolve('../api/reviews/index.js')];
  return require('../api/reviews/index.js');
}

function createSelectChain(rows, calls) {
  return {
    select(columns) {
      calls.push(['select', columns]);
      return this;
    },
    eq(column, value) {
      calls.push(['eq', column, value]);
      return this;
    },
    order(column, options) {
      calls.push(['order', column, options]);
      return Promise.resolve({ data: rows, error: null });
    }
  };
}

function createEmptyRepliesChain() {
  return {
    select() { return this; },
    in() { return this; },
    eq() { return this; },
    order() {
      return Promise.resolve({ data: [], error: null });
    }
  };
}

test('public reviews GET returns only approved reviews', async () => {
  const calls = [];
  const handler = loadReviewsHandler({
    from(table) {
      if (table === 'review_replies') return createEmptyRepliesChain();
      assert.equal(table, 'reviews');
      return createSelectChain([{ id: 'approved-1', status: 'approved' }], calls);
    }
  });

  const result = await invoke(handler);

  assert.equal(result.statusCode, 200);
  assert.deepEqual(result.body.reviews, [{ id: 'approved-1', status: 'approved', approved_at: null }]);
  assert.deepEqual(calls.slice(0, 2), [
    ['select', 'id,author_name,rating,text,status,approved_at,created_at,review_replies(id,review_id,parent_reply_id,author_type,author_name,text,status,approved_at,created_at)'],
    ['eq', 'status', 'approved']
  ]);
  assert.equal(result.headers['cache-control'], 'public, max-age=60');
  assert.equal(result.headers['vercel-cdn-cache-control'], 'public, max-age=60, stale-while-revalidate=300, stale-if-error=86400');
});

test('admin reviews GET returns all review statuses', async () => {
  const calls = [];
  const handler = loadReviewsHandler({
    from(table) {
      if (table === 'review_replies') return createEmptyRepliesChain();
      assert.equal(table, 'reviews');
      return createSelectChain([
        { id: 'pending-1', status: 'pending' },
        { id: 'approved-1', status: 'approved' }
      ], calls);
    }
  });

  const result = await invoke(handler, {
    query: { admin: '1' },
    headers: { authorization: `Bearer ${createAdminToken()}` }
  });

  assert.equal(result.statusCode, 200);
  assert.equal(result.headers['cache-control'], 'no-store');
  assert.deepEqual(result.body.reviews.map(review => review.status), ['pending', 'approved']);
  assert.equal(calls.some(call => call[0] === 'eq' && call[1] === 'status'), false);
});

test('public reviews GET falls back and hides pending reviews when remote schema has no moderation columns yet', async () => {
  const calls = [];
  const handler = loadReviewsHandler({
    from(table) {
      if (table === 'review_replies') return createEmptyRepliesChain();
      assert.equal(table, 'reviews');
      return {
        select(columns) {
          calls.push(['select', columns]);
          return this;
        },
        eq(column, value) {
          calls.push(['eq', column, value]);
          return this;
        },
        order(column, options) {
          calls.push(['order', column, options]);
          if (column === 'approved_at') {
            return Promise.resolve({ data: null, error: new Error('column reviews.status does not exist') });
          }
          return Promise.resolve({
            data: [
              {
                id: 'legacy-approved',
                author_name: 'Гість',
                rating: 5,
                text: '__RR_REVIEW__{"status":"approved","text":"Схвалений текст","approved_at":"2026-06-15T10:00:00.000Z"}',
                created_at: '2026-06-14T10:00:00.000Z'
              },
              {
                id: 'legacy-pending',
                author_name: 'Гість',
                rating: 5,
                text: '__RR_REVIEW__{"status":"pending","text":"Чернетка","approved_at":null}',
                created_at: '2026-06-15T10:00:00.000Z'
              }
            ],
            error: null
          });
        }
      };
    }
  });

  const result = await invoke(handler);

  assert.equal(result.statusCode, 200);
  assert.equal(result.body.reviews.length, 1);
  assert.equal(result.body.reviews[0].id, 'legacy-approved');
  assert.equal(result.body.reviews[0].status, 'approved');
  assert.equal(result.body.reviews[0].text, 'Схвалений текст');
  assert.equal(result.body.reviews[0].approved_at, '2026-06-15T10:00:00.000Z');
  assert.equal(calls.filter(call => call[0] === 'order').length, 2);
});

test('public reviews GET stays compatible when replies and moderation migrations are both pending', async () => {
  let selectCount = 0;
  const handler = loadReviewsHandler({
    from(table) {
      assert.equal(table, 'reviews');
      return {
        select() {
          selectCount += 1;
          return this;
        },
        eq() {
          return this;
        },
        order(column) {
          if (selectCount === 1) {
            return Promise.resolve({
              data: null,
              error: {
                code: 'PGRST200',
                message: "Could not find a relationship between 'reviews' and 'review_replies' in the schema cache"
              }
            });
          }
          if (selectCount === 2) {
            return Promise.resolve({
              data: null,
              error: new Error('column reviews.status does not exist')
            });
          }
          assert.equal(column, 'created_at');
          return Promise.resolve({
            data: [
              {
                id: 'legacy-approved',
                text: '__RR_REVIEW__{"status":"approved","text":"Опубліковано","approved_at":"2026-06-15T10:00:00.000Z"}',
                created_at: '2026-06-14T10:00:00.000Z'
              },
              {
                id: 'legacy-pending',
                text: '__RR_REVIEW__{"status":"pending","text":"Чернетка","approved_at":null}',
                created_at: '2026-06-15T10:00:00.000Z'
              }
            ],
            error: null
          });
        }
      };
    }
  });

  const result = await invoke(handler);

  assert.equal(result.statusCode, 200);
  assert.equal(selectCount, 3);
  assert.deepEqual(result.body.reviews.map(review => review.id), ['legacy-approved']);
});

test('guest review POST creates a pending review without requiring login', async () => {
  let insertedPayload;
  const handler = loadReviewsHandler({
    from(table) {
      assert.equal(table, 'reviews');
      return {
        insert(payload) {
          insertedPayload = payload;
          return {
            select() {
              return {
                single() {
                  return Promise.resolve({ data: Object.assign({ id: 'review-1' }, payload), error: null });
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
    body: { author_name: 'Олена Іванівна', rating: 4, text: 'Дуже смачно і затишно.' }
  });

  assert.equal(result.statusCode, 201);
  assert.equal(insertedPayload.author_name, 'Олена Іванівна');
  assert.equal(insertedPayload.rating, 4);
  assert.equal(insertedPayload.text, 'Дуже смачно і затишно.');
  assert.equal(insertedPayload.status, 'pending');
  assert.equal(insertedPayload.approved_at, null);
});

test('guest review POST stores pending review in legacy schema when moderation columns are missing', async () => {
  const insertedPayloads = [];
  const handler = loadReviewsHandler({
    from(table) {
      assert.equal(table, 'reviews');
      return {
        insert(payload) {
          insertedPayloads.push(payload);
          return {
            select() {
              return {
                single() {
                  if (Object.hasOwn(payload, 'status')) {
                    return Promise.resolve({ data: null, error: new Error("Could not find the 'approved_at' column of 'reviews' in the schema cache") });
                  }
                  return Promise.resolve({ data: Object.assign({ id: 'review-legacy' }, payload), error: null });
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
    body: { author_name: 'Олена Іванівна', rating: 4, text: 'Дуже смачно і затишно.' }
  });

  assert.equal(result.statusCode, 201);
  assert.equal(insertedPayloads.length, 2);
  assert.equal(Object.hasOwn(insertedPayloads[1], 'status'), false);
  assert.equal(Object.hasOwn(insertedPayloads[1], 'approved_at'), false);
  assert.match(insertedPayloads[1].text, /^__RR_REVIEW__/);
  assert.equal(result.body.review.status, 'pending');
  assert.equal(result.body.review.text, 'Дуже смачно і затишно.');
});

test('admin PATCH can only approve a review and sets approved_at', async () => {
  let updatePayload;
  const handler = loadReviewsHandler({
    from(table) {
      assert.equal(table, 'reviews');
      return {
        update(payload) {
          updatePayload = payload;
          return {
            eq(column, value) {
              assert.equal(column, 'id');
              assert.equal(value, 'review-1');
              return {
                select() {
                  return {
                    single() {
                      return Promise.resolve({ data: Object.assign({ id: 'review-1' }, payload), error: null });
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
    body: {
      id: 'review-1',
      status: 'approved',
      author_name: 'Не можна міняти',
      text: 'Не можна міняти',
      rating: 1
    }
  });

  assert.equal(result.statusCode, 200);
  assert.equal(updatePayload.status, 'approved');
  assert.match(updatePayload.approved_at, /^\d{4}-\d{2}-\d{2}T/);
  assert.equal(Object.hasOwn(updatePayload, 'author_name'), false);
  assert.equal(Object.hasOwn(updatePayload, 'text'), false);
  assert.equal(Object.hasOwn(updatePayload, 'rating'), false);
});

test('admin PATCH approves legacy-schema pending review without editing author text or rating', async () => {
  const updates = [];
  const handler = loadReviewsHandler({
    from(table) {
      assert.equal(table, 'reviews');
      return {
        update(payload) {
          updates.push(payload);
          return {
            eq(column, value) {
              assert.equal(column, 'id');
              assert.equal(value, 'review-legacy');
              return {
                select() {
                  return {
                    single() {
                      if (Object.hasOwn(payload, 'status')) {
                        return Promise.resolve({ data: null, error: new Error('column reviews.status does not exist') });
                      }
                      return Promise.resolve({
                        data: {
                          id: 'review-legacy',
                          author_name: 'Олена Іванівна',
                          rating: 4,
                          text: payload.text,
                          created_at: '2026-06-15T10:00:00.000Z'
                        },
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
            eq(column, value) {
              assert.equal(column, 'id');
              assert.equal(value, 'review-legacy');
              return {
                single() {
                  return Promise.resolve({
                    data: {
                      id: 'review-legacy',
                      author_name: 'Олена Іванівна',
                      rating: 4,
                      text: '__RR_REVIEW__{"status":"pending","text":"Оригінальний текст","approved_at":null}',
                      created_at: '2026-06-15T10:00:00.000Z'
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
    headers: { authorization: `Bearer ${createAdminToken()}` },
    body: { id: 'review-legacy', status: 'approved', author_name: 'Хтось', text: 'Зміна', rating: 1 }
  });

  assert.equal(result.statusCode, 200);
  assert.equal(updates.length, 2);
  assert.equal(Object.hasOwn(updates[1], 'author_name'), false);
  assert.equal(Object.hasOwn(updates[1], 'rating'), false);
  assert.match(updates[1].text, /^__RR_REVIEW__/);
  assert.equal(result.body.review.status, 'approved');
  assert.equal(result.body.review.text, 'Оригінальний текст');
});

test('admin PATCH stores restaurant reply in legacy review when replies table is missing', async () => {
  const reviewUpdates = [];
  const replyInserts = [];
  const handler = loadReviewsHandler({
    from(table) {
      if (table === 'reviews') {
        return {
          update(payload) {
            reviewUpdates.push(payload);
            return {
              eq(column, value) {
                assert.equal(column, 'id');
                assert.equal(value, 'review-legacy');
                return {
                  select() {
                    return {
                      single() {
                        if (Object.hasOwn(payload, 'status')) {
                          return Promise.resolve({ data: null, error: new Error('column reviews.status does not exist') });
                        }
                        return Promise.resolve({
                          data: {
                            id: 'review-legacy',
                            author_name: 'Олена Іванівна',
                            rating: 4,
                            text: payload.text,
                            created_at: '2026-06-15T10:00:00.000Z'
                          },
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
              eq(column, value) {
                assert.equal(column, 'id');
                assert.equal(value, 'review-legacy');
                return {
                  single() {
                    return Promise.resolve({
                      data: {
                        id: 'review-legacy',
                        author_name: 'Олена Іванівна',
                        rating: 4,
                        text: '__RR_REVIEW__{"status":"pending","text":"Оригінальний текст","approved_at":null}',
                        created_at: '2026-06-15T10:00:00.000Z'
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
      if (table === 'review_replies') {
        return {
          insert(payload) {
            replyInserts.push(payload);
            return {
              select() {
                return {
                  single() {
                    return Promise.resolve({
                      data: null,
                      error: {
                        code: 'PGRST205',
                        message: "Could not find the table 'public.review_replies' in the schema cache"
                      }
                    });
                  }
                };
              }
            };
          }
        };
      }
      throw new Error(`Unexpected table ${table}`);
    }
  });

  const result = await invoke(handler, {
    method: 'PATCH',
    headers: { authorization: `Bearer ${createAdminToken()}` },
    body: { id: 'review-legacy', status: 'approved', admin_reply_text: 'Дякуємо за теплий відгук.' }
  });

  assert.equal(result.statusCode, 200);
  assert.equal(replyInserts.length, 1);
  assert.match(reviewUpdates[1].text, /^__RR_REVIEW__/);
  assert.equal(result.body.review.status, 'approved');
  assert.equal(result.body.review.text, 'Оригінальний текст');
  assert.equal(result.body.review.replies.length, 1);
  assert.equal(result.body.review.replies[0].author_type, 'admin');
  assert.equal(result.body.review.replies[0].text, 'Дякуємо за теплий відгук.');
  assert.equal(result.body.reply.text, 'Дякуємо за теплий відгук.');
});

test('public reviews GET includes only approved restaurant replies', async () => {
  const replyFilters = [];
  const handler = loadReviewsHandler({
    from(table) {
      if (table === 'reviews') {
        return {
          select() { return this; },
          eq(column, value) {
            if (column.startsWith('review_replies.')) replyFilters.push([column.replace('review_replies.', ''), value]);
            return this;
          },
          order() {
            return Promise.resolve({
              data: [{
                id: 'review-1',
                status: 'approved',
                text: 'Основний відгук',
                approved_at: '2026-06-20T10:00:00.000Z',
                review_replies: [
                  { id: 'reply-admin', review_id: 'review-1', author_type: 'admin', text: 'Дякуємо за відгук', status: 'approved' },
                  { id: 'reply-guest-approved', review_id: 'review-1', author_type: 'guest', text: 'Гостьову переписку не показуємо', status: 'approved' },
                  { id: 'reply-pending', review_id: 'review-1', author_type: 'admin', text: 'Ще чекає', status: 'pending' }
                ]
              }],
              error: null
            });
          }
        };
      }
      throw new Error(`Unexpected table ${table}`);
    }
  });

  const result = await invoke(handler);

  assert.equal(result.statusCode, 200);
  assert.deepEqual(replyFilters, [['status', 'approved'], ['author_type', 'admin']]);
  assert.equal(result.body.reviews[0].replies.length, 1);
  assert.equal(result.body.reviews[0].replies[0].id, 'reply-admin');
});

test('admin reviews GET still works when review replies table is not migrated yet', async () => {
  const handler = loadReviewsHandler({
    from(table) {
      if (table === 'reviews') {
        return createSelectChain([
          { id: 'pending-1', status: 'pending', text: 'Очікує модерації' }
        ], []);
      }
      if (table === 'review_replies') {
        return {
          select() { return this; },
          in() { return this; },
          order() {
            return Promise.resolve({
              data: null,
              error: {
                code: 'PGRST205',
                message: "Could not find the table 'public.review_replies' in the schema cache"
              }
            });
          }
        };
      }
      throw new Error(`Unexpected table ${table}`);
    }
  });

  const result = await invoke(handler, {
    query: { admin: '1' },
    headers: { authorization: `Bearer ${createAdminToken()}` }
  });

  assert.equal(result.statusCode, 200);
  assert.deepEqual(result.body.reviews, [
    { id: 'pending-1', status: 'pending', text: 'Очікує модерації', approved_at: null }
  ]);
});

test('guest reply POST is blocked and does not write a reply', async () => {
  const handler = loadReviewsHandler({
    from(table) {
      throw new Error(`Guest reply POST should not touch ${table}`);
    }
  });

  const result = await invoke(handler, {
    method: 'POST',
    body: { review_id: 'review-1', parent_reply_id: 'reply-admin', text: 'Дякуємо, повернемося ще.' }
  });

  assert.equal(result.statusCode, 403);
  assert.equal(result.body.error, 'Гостьові відповіді на відгуки вимкнено');
});

test('admin PATCH approves legacy guest reply and can append restaurant response', async () => {
  const reviewUpdates = [];
  const handler = loadReviewsHandler({
    from(table) {
      if (table === 'review_replies') {
        return {
          update() {
            return {
              eq() {
                return {
                  select() {
                    return {
                      single() {
                        return Promise.resolve({
                          data: null,
                          error: {
                            code: 'PGRST205',
                            message: "Could not find the table 'public.review_replies' in the schema cache"
                          }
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
      if (table === 'reviews') {
        return {
          select(columns) {
            assert.equal(columns, '*');
            return {
              order() {
                return Promise.resolve({
                  data: [{
                    id: 'review-legacy',
                    author_name: 'Олена Іванівна',
                    rating: 5,
                    text: '__RR_REVIEW__{"status":"approved","text":"Основний текст","approved_at":"2026-06-20T10:00:00.000Z","replies":[{"id":"reply-admin","review_id":"review-legacy","author_type":"admin","author_name":"Ресторан","text":"Дякуємо","status":"approved","approved_at":"2026-06-20T10:00:00.000Z","created_at":"2026-06-20T10:00:00.000Z"},{"id":"reply-guest","review_id":"review-legacy","parent_reply_id":"reply-admin","author_type":"guest","author_name":"Гість","text":"Ми повернемось","status":"pending","approved_at":null,"created_at":"2026-06-20T11:00:00.000Z"}]}',
                    created_at: '2026-06-20T09:00:00.000Z'
                  }],
                  error: null
                });
              }
            };
          },
          update(payload) {
            reviewUpdates.push(payload);
            return {
              eq(column, value) {
                assert.equal(column, 'id');
                assert.equal(value, 'review-legacy');
                return {
                  select() {
                    return {
                      single() {
                        return Promise.resolve({
                          data: {
                            id: 'review-legacy',
                            author_name: 'Олена Іванівна',
                            rating: 5,
                            text: payload.text,
                            created_at: '2026-06-20T09:00:00.000Z'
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
        };
      }
      throw new Error(`Unexpected table ${table}`);
    }
  });

  const result = await invoke(handler, {
    method: 'PATCH',
    headers: { authorization: `Bearer ${createAdminToken()}` },
    body: { reply_id: 'reply-guest', status: 'approved', admin_reply_text: 'Будемо чекати вас знову.' }
  });

  assert.equal(result.statusCode, 200);
  assert.equal(reviewUpdates.length, 1);
  assert.equal(result.body.reply.id, 'reply-guest');
  assert.equal(result.body.reply.status, 'approved');
  assert.equal(result.body.admin_reply.author_type, 'admin');
  assert.equal(result.body.admin_reply.parent_reply_id, 'reply-guest');
  assert.equal(result.body.admin_reply.text, 'Будемо чекати вас знову.');
});

test('admin PATCH approves a review and publishes a restaurant reply', async () => {
  const updates = [];
  const inserts = [];
  const handler = loadReviewsHandler({
    from(table) {
      if (table === 'reviews') {
        return {
          update(payload) {
            updates.push(payload);
            return {
              eq(column, value) {
                assert.equal(column, 'id');
                assert.equal(value, 'review-1');
                return {
                  select() {
                    return {
                      single() {
                        return Promise.resolve({ data: Object.assign({ id: 'review-1' }, payload), error: null });
                      }
                    };
                  }
                };
              }
            };
          }
        };
      }
      if (table === 'review_replies') {
        return {
          insert(payload) {
            inserts.push(payload);
            return {
              select() {
                return {
                  single() {
                    return Promise.resolve({ data: Object.assign({ id: 'reply-admin' }, payload), error: null });
                  }
                };
              }
            };
          }
        };
      }
      throw new Error(`Unexpected table ${table}`);
    }
  });

  const result = await invoke(handler, {
    method: 'PATCH',
    headers: { authorization: `Bearer ${createAdminToken()}` },
    body: { id: 'review-1', status: 'approved', admin_reply_text: 'Дякуємо, будемо раді бачити вас знову.' }
  });

  assert.equal(result.statusCode, 200);
  assert.equal(updates[0].status, 'approved');
  assert.equal(inserts.length, 1);
  assert.equal(inserts[0].review_id, 'review-1');
  assert.equal(inserts[0].author_type, 'admin');
  assert.equal(inserts[0].author_name, 'Ресторан');
  assert.equal(inserts[0].text, 'Дякуємо, будемо раді бачити вас знову.');
  assert.equal(inserts[0].status, 'approved');
  assert.equal(result.body.reply.id, 'reply-admin');
});
