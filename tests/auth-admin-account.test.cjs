const assert = require('node:assert/strict');
const { EventEmitter } = require('node:events');
const test = require('node:test');
const bcrypt = require('bcryptjs');
const crypto = require('node:crypto');

process.env.SESSION_SECRET = process.env.SESSION_SECRET || 'a-long-enough-test-session-secret';

const shared = require('../lib/server/shared.js');

function invoke(handler, { method = 'GET', body, headers = {} } = {}) {
  return new Promise((resolve, reject) => {
    const req = new EventEmitter();
    req.method = method;
    req.headers = headers;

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

function adminToken() {
  return shared.createSessionToken({
    id: 'admin-1',
    email: 'admin@example.com',
    username: 'admin',
    role: 'admin'
  });
}

function loadMeHandler(fakeSupabase) {
  shared.getSupabaseAdmin = () => fakeSupabase;
  delete require.cache[require.resolve('../lib/server/auth-me.js')];
  delete require.cache[require.resolve('../api/auth/me.js')];
  return require('../api/auth/me.js');
}

function createUsersSupabase(adminRow, options = {}) {
  const state = { updatePayload: null };

  function query() {
    const q = {
      filters: [],
      updateValue: null,
      select() {
        return this;
      },
      eq(field, value) {
        this.filters.push({ field, value, op: 'eq' });
        return this;
      },
      neq(field, value) {
        this.filters.push({ field, value, op: 'neq' });
        return this;
      },
      update(payload) {
        this.updateValue = payload;
        state.updatePayload = payload;
        return this;
      },
      maybeSingle() {
        const idFilter = this.filters.find(filter => filter.field === 'id' && filter.op === 'eq');
        const usernameFilter = this.filters.find(filter => filter.field === 'username' && filter.op === 'eq');
        const hasNotCurrentUser = this.filters.some(filter => filter.field === 'id' && filter.op === 'neq');

        if (idFilter) return Promise.resolve({ data: adminRow, error: null });
        if (usernameFilter && hasNotCurrentUser && options.conflictingUsername) {
          return Promise.resolve({ data: { id: 'other-user' }, error: null });
        }
        return Promise.resolve({ data: null, error: null });
      },
      single() {
        const updated = {
          ...adminRow,
          ...this.updateValue,
          password: undefined
        };
        return Promise.resolve({ data: updated, error: null });
      }
    };
    return q;
  }

  return {
    state,
    from(table) {
      assert.equal(table, 'users');
      return query();
    }
  };
}

function sha256(value) {
  return crypto.createHash('sha256').update(value).digest('hex');
}

function restoreEnv(snapshot) {
  for (const [key, value] of Object.entries(snapshot)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
}

function createPasswordResetSupabase({ adminRow, resetTokenRow } = {}) {
  const state = {
    insertedResetToken: null,
    tokenUpdatePayload: null,
    userPasswordUpdatePayload: null
  };

  function query(table) {
    const q = {
      filters: [],
      insertValue: null,
      updateValue: null,
      select() {
        return this;
      },
      eq(field, value) {
        this.filters.push({ field, value, op: 'eq' });
        return this;
      },
      is(field, value) {
        this.filters.push({ field, value, op: 'is' });
        return this;
      },
      insert(payload) {
        this.insertValue = payload;
        if (table === 'password_reset_tokens') state.insertedResetToken = payload;
        return this;
      },
      update(payload) {
        this.updateValue = payload;
        if (table === 'password_reset_tokens') state.tokenUpdatePayload = payload;
        if (table === 'users') state.userPasswordUpdatePayload = payload;
        return this;
      },
      maybeSingle() {
        if (table === 'users') {
          const email = this.filters.find(filter => filter.field === 'email')?.value;
          const username = this.filters.find(filter => filter.field === 'username')?.value;
          if (adminRow && (email === adminRow.email || username === adminRow.username || this.filters.some(filter => filter.field === 'id' && filter.value === adminRow.id))) {
            return Promise.resolve({ data: adminRow, error: null });
          }
          return Promise.resolve({ data: null, error: null });
        }
        if (table === 'password_reset_tokens') {
          const hash = this.filters.find(filter => filter.field === 'token_hash')?.value;
          return Promise.resolve({
            data: resetTokenRow && hash === resetTokenRow.token_hash ? resetTokenRow : null,
            error: null
          });
        }
        return Promise.resolve({ data: null, error: null });
      },
      single() {
        if (table === 'password_reset_tokens') {
          return Promise.resolve({ data: { id: 'reset-1', ...this.insertValue }, error: null });
        }
        if (table === 'users') {
          return Promise.resolve({
            data: { ...adminRow, ...this.updateValue, password: undefined },
            error: null
          });
        }
        return Promise.resolve({ data: this.updateValue || this.insertValue || {}, error: null });
      }
    };
    return q;
  }

  return {
    state,
    from(table) {
      assert.ok(['users', 'password_reset_tokens'].includes(table));
      return query(table);
    }
  };
}

test('admin PATCH /api/auth/me stores a bcrypt hash and never returns the password', async () => {
  const currentPassword = 'CurrentAdmin2026';
  const currentHash = await bcrypt.hash(currentPassword, 12);
  const fakeSupabase = createUsersSupabase({
    id: 'admin-1',
    email: 'admin@example.com',
    username: 'admin',
    password: currentHash,
    role: 'admin',
    phone: '',
    favorites: []
  });
  const handler = loadMeHandler(fakeSupabase);

  const result = await invoke(handler, {
    method: 'PATCH',
    headers: { authorization: `Bearer ${adminToken()}` },
    body: {
      username: 'admin-new',
      currentPassword,
      newPassword: 'Secure2026',
      confirmPassword: 'Secure2026'
    }
  });

  assert.equal(result.statusCode, 200);
  assert.equal(fakeSupabase.state.updatePayload.username, 'admin-new');
  assert.notEqual(fakeSupabase.state.updatePayload.password, 'Secure2026');
  assert.match(fakeSupabase.state.updatePayload.password, /^\$2[aby]\$/);
  assert.equal(await bcrypt.compare('Secure2026', fakeSupabase.state.updatePayload.password), true);
  assert.equal(result.body.user.password, undefined);
  assert.equal(result.body.user.username, 'admin-new');
  assert.ok(result.body.token);
  assert.equal(result.body.token.includes('Secure2026'), false);
});

test('admin PATCH /api/auth/me rejects weak passwords before saving', async () => {
  const currentPassword = 'CurrentAdmin2026';
  const currentHash = await bcrypt.hash(currentPassword, 12);
  const fakeSupabase = createUsersSupabase({
    id: 'admin-1',
    email: 'admin@example.com',
    username: 'admin',
    password: currentHash,
    role: 'admin',
    phone: '',
    favorites: []
  });
  const handler = loadMeHandler(fakeSupabase);

  const result = await invoke(handler, {
    method: 'PATCH',
    headers: { authorization: `Bearer ${adminToken()}` },
    body: {
      username: 'admin',
      currentPassword,
      newPassword: 'short',
      confirmPassword: 'short'
    }
  });

  assert.equal(result.statusCode, 400);
  assert.match(result.body.error, /8 символів/);
  assert.equal(fakeSupabase.state.updatePayload, null);
});

test('admin PATCH /api/auth/me requires the current password', async () => {
  const currentHash = await bcrypt.hash('CurrentAdmin2026', 12);
  const fakeSupabase = createUsersSupabase({
    id: 'admin-1',
    email: 'admin@example.com',
    username: 'admin',
    password: currentHash,
    role: 'admin',
    phone: '',
    favorites: []
  });
  const handler = loadMeHandler(fakeSupabase);

  const result = await invoke(handler, {
    method: 'PATCH',
    headers: { authorization: `Bearer ${adminToken()}` },
    body: {
      username: 'admin',
      currentPassword: 'wrong-password',
      newPassword: 'Secure2026',
      confirmPassword: 'Secure2026'
    }
  });

  assert.equal(result.statusCode, 401);
  assert.match(result.body.error, /Поточний пароль/);
  assert.equal(fakeSupabase.state.updatePayload, null);
});

test('admin password reset request stores only a token hash and sends a reset link', async () => {
  const previousFetch = global.fetch;
  const previousEnv = {
    RESEND_API_KEY: process.env.RESEND_API_KEY,
    EMAIL_FROM: process.env.EMAIL_FROM,
    APP_BASE_URL: process.env.APP_BASE_URL
  };
  let emailRequest;
  global.fetch = async (url, options) => {
    emailRequest = { url, options, body: JSON.parse(options.body) };
    return { ok: true, json: async () => ({ id: 'email-1' }) };
  };
  process.env.RESEND_API_KEY = 're_test';
  process.env.EMAIL_FROM = 'Royals Resto <no-reply@example.com>';
  process.env.APP_BASE_URL = 'https://example.com';

  try {
    const fakeSupabase = createPasswordResetSupabase({
      adminRow: {
        id: 'admin-1',
        email: 'admin@example.com',
        username: 'admin',
        role: 'admin'
      }
    });
    const handler = loadMeHandler(fakeSupabase);

    const result = await invoke(handler, {
      method: 'POST',
      body: { action: 'request-password-reset', identifier: 'admin@example.com' }
    });

    assert.equal(result.statusCode, 200);
    assert.match(result.body.message, /Якщо акаунт існує/);
    assert.equal(fakeSupabase.state.insertedResetToken.user_id, 'admin-1');
    assert.match(fakeSupabase.state.insertedResetToken.token_hash, /^[a-f0-9]{64}$/);
    assert.ok(new Date(fakeSupabase.state.insertedResetToken.expires_at).getTime() > Date.now());
    assert.equal(emailRequest.url, 'https://api.resend.com/emails');
    assert.equal(emailRequest.body.to, 'admin@example.com');
    assert.match(emailRequest.body.html, /https:\/\/example\.com\/admin\/\?reset=/);
    const token = emailRequest.body.html.match(/reset=([^"'<\s]+)/)[1];
    assert.notEqual(fakeSupabase.state.insertedResetToken.token_hash, token);
    assert.equal(sha256(token), fakeSupabase.state.insertedResetToken.token_hash);
  } finally {
    global.fetch = previousFetch;
    restoreEnv(previousEnv);
  }
});

test('admin password reset request is neutral for unknown accounts', async () => {
  const previousFetch = global.fetch;
  let emailCalls = 0;
  global.fetch = async () => {
    emailCalls += 1;
    return { ok: true, json: async () => ({ id: 'email-1' }) };
  };
  const fakeSupabase = createPasswordResetSupabase({ adminRow: null });
  const handler = loadMeHandler(fakeSupabase);

  try {
    const result = await invoke(handler, {
      method: 'POST',
      body: { action: 'request-password-reset', identifier: 'missing@example.com' }
    });

    assert.equal(result.statusCode, 200);
    assert.match(result.body.message, /Якщо акаунт існує/);
    assert.equal(fakeSupabase.state.insertedResetToken, null);
    assert.equal(emailCalls, 0);
  } finally {
    global.fetch = previousFetch;
  }
});

test('admin password reset request does not fail before Resend is configured', async () => {
  const previousEnv = {
    RESEND_API_KEY: process.env.RESEND_API_KEY,
    EMAIL_FROM: process.env.EMAIL_FROM
  };
  delete process.env.RESEND_API_KEY;
  delete process.env.EMAIL_FROM;
  const fakeSupabase = createPasswordResetSupabase({
    adminRow: {
      id: 'admin-1',
      email: 'admin@example.com',
      username: 'admin',
      role: 'admin'
    }
  });
  const handler = loadMeHandler(fakeSupabase);

  try {
    const result = await invoke(handler, {
      method: 'POST',
      body: { action: 'request-password-reset', identifier: 'admin' }
    });

    assert.equal(result.statusCode, 200);
    assert.equal(result.body.emailConfigured, false);
    assert.match(fakeSupabase.state.insertedResetToken.token_hash, /^[a-f0-9]{64}$/);
  } finally {
    restoreEnv(previousEnv);
  }
});

test('admin password reset consumes a valid token and stores a bcrypt hash', async () => {
  const token = 'valid-reset-token';
  const fakeSupabase = createPasswordResetSupabase({
    adminRow: {
      id: 'admin-1',
      email: 'admin@example.com',
      username: 'admin',
      role: 'admin',
      phone: '',
      favorites: []
    },
    resetTokenRow: {
      id: 'reset-1',
      user_id: 'admin-1',
      token_hash: sha256(token),
      expires_at: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
      used_at: null,
      users: {
        id: 'admin-1',
        email: 'admin@example.com',
        username: 'admin',
        role: 'admin'
      }
    }
  });
  const handler = loadMeHandler(fakeSupabase);

  const result = await invoke(handler, {
    method: 'POST',
    body: {
      action: 'reset-password',
      token,
      newPassword: 'Secure2026',
      confirmPassword: 'Secure2026'
    }
  });

  assert.equal(result.statusCode, 200);
  assert.match(fakeSupabase.state.userPasswordUpdatePayload.password, /^\$2[aby]\$/);
  assert.equal(await bcrypt.compare('Secure2026', fakeSupabase.state.userPasswordUpdatePayload.password), true);
  assert.ok(fakeSupabase.state.tokenUpdatePayload.used_at);
  assert.equal(result.body.user.password, undefined);
  assert.ok(result.body.token);
});

test('admin password reset rejects expired and reused tokens', async () => {
  const token = 'expired-reset-token';
  const fakeSupabase = createPasswordResetSupabase({
    adminRow: {
      id: 'admin-1',
      email: 'admin@example.com',
      username: 'admin',
      role: 'admin'
    },
    resetTokenRow: {
      id: 'reset-1',
      user_id: 'admin-1',
      token_hash: sha256(token),
      expires_at: new Date(Date.now() - 1000).toISOString(),
      used_at: null,
      users: {
        id: 'admin-1',
        email: 'admin@example.com',
        username: 'admin',
        role: 'admin'
      }
    }
  });
  const handler = loadMeHandler(fakeSupabase);

  const result = await invoke(handler, {
    method: 'POST',
    body: {
      action: 'reset-password',
      token,
      newPassword: 'Secure2026',
      confirmPassword: 'Secure2026'
    }
  });

  assert.equal(result.statusCode, 400);
  assert.match(result.body.error, /недійсне або прострочене/i);
  assert.equal(fakeSupabase.state.userPasswordUpdatePayload, null);
});
