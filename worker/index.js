/**
 * Qawam (قَوَام) — Cloudflare Worker Backend
 * Invite-Only PBKDF2 Authentication + HttpOnly Sessions + D1 Cloud Sync + Admin User Management
 */

const SESSION_COOKIE = 'qawam_session';
const SESSION_DAYS = 30;
const ALLOWED_PLANS = new Set(['male_main', 'doha_postpartum']);

let schemaReady = false;

function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...extraHeaders,
    },
  });
}

function bytesToHex(bytes) {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function hexToBytes(hex) {
  const arr = new Uint8Array(hex.length / 2);
  for (let i = 0; i < arr.length; i++) {
    arr[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return arr;
}

function timingSafeEqual(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function sha256Hex(text) {
  const data = new TextEncoder().encode(text);
  const hash = await crypto.subtle.digest('SHA-256', data);
  return bytesToHex(new Uint8Array(hash));
}

async function hashPassword(password) {
  const salt = new Uint8Array(16);
  crypto.getRandomValues(salt);
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const derived = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations: 100000, hash: 'SHA-256' },
    keyMaterial,
    256
  );
  return `pbkdf2$100000$${bytesToHex(salt)}$${bytesToHex(new Uint8Array(derived))}`;
}

async function verifyPassword(password, storedHash) {
  const parts = String(storedHash || '').split('$');
  if (parts.length !== 4 || parts[0] !== 'pbkdf2') return false;
  const iterations = Number(parts[1]);
  const salt = hexToBytes(parts[2]);
  const expectedHex = parts[3];
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const derived = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations, hash: 'SHA-256' },
    keyMaterial,
    256
  );
  return timingSafeEqual(bytesToHex(new Uint8Array(derived)), expectedHex);
}

function generateToken() {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return bytesToHex(bytes);
}

function parseCookies(request) {
  const header = request.headers.get('Cookie') || '';
  const map = {};
  header.split(';').forEach((pair) => {
    const idx = pair.indexOf('=');
    if (idx === -1) return;
    const key = pair.slice(0, idx).trim();
    const val = pair.slice(idx + 1).trim();
    if (key) map[key] = decodeURIComponent(val);
  });
  return map;
}

function buildSessionCookie(token, isHttps, maxAgeSeconds) {
  const parts = [
    `${SESSION_COOKIE}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAgeSeconds}`,
  ];
  if (isHttps) parts.push('Secure');
  return parts.join('; ');
}

async function ensureSchema(env) {
  if (schemaReady) return;
  await env.DB.batch([
    env.DB.prepare(
      `CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        email TEXT UNIQUE NOT NULL,
        name TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT 'user',
        plan_id TEXT NOT NULL DEFAULT 'male_main',
        password_hash TEXT NOT NULL,
        created_at TEXT NOT NULL
      )`
    ),
    env.DB.prepare(
      `CREATE TABLE IF NOT EXISTS sessions (
        token_hash TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        expires_at INTEGER NOT NULL,
        created_at TEXT NOT NULL
      )`
    ),
    env.DB.prepare(`CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id)`),
    env.DB.prepare(
      `CREATE TABLE IF NOT EXISTS user_states (
        user_id TEXT PRIMARY KEY,
        state_json TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )`
    ),
  ]);

  // Optional auto-seed of first Admin via Cloudflare Environment Secrets
  const countRow = await env.DB.prepare('SELECT COUNT(*) as cnt FROM users').first();
  if ((countRow?.cnt || 0) === 0 && env.ADMIN_EMAIL && env.ADMIN_PASSWORD) {
    const email = String(env.ADMIN_EMAIL).trim().toLowerCase();
    const name = String(env.ADMIN_NAME || 'المدير').trim();
    const pwHash = await hashPassword(String(env.ADMIN_PASSWORD));
    await env.DB.prepare(
      'INSERT OR IGNORE INTO users (id, email, name, role, plan_id, password_hash, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
    )
      .bind('admin', email, name, 'admin', 'male_main', pwHash, new Date().toISOString())
      .run();
  }

  schemaReady = true;
}

async function getAuthenticatedUser(request, env) {
  const cookies = parseCookies(request);
  const rawToken = cookies[SESSION_COOKIE];
  if (!rawToken) return null;

  const tokenHash = await sha256Hex(rawToken);
  const now = Math.floor(Date.now() / 1000);
  const row = await env.DB.prepare(
    `SELECT u.id, u.email, u.name, u.role, u.plan_id, s.expires_at
     FROM sessions s
     JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = ?`
  )
    .bind(tokenHash)
    .first();

  if (!row) return null;
  if (row.expires_at < now) {
    await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(tokenHash).run();
    return null;
  }

  return {
    id: row.id,
    email: row.email,
    name: row.name,
    role: row.role,
    planId: row.plan_id,
    tokenHash,
  };
}

async function createSessionForUser(userId, env, isHttps) {
  const rawToken = generateToken();
  const tokenHash = await sha256Hex(rawToken);
  const maxAge = SESSION_DAYS * 24 * 60 * 60;
  const expiresAt = Math.floor(Date.now() / 1000) + maxAge;

  await env.DB.prepare(
    'INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)'
  )
    .bind(tokenHash, userId, expiresAt, new Date().toISOString())
    .run();

  return buildSessionCookie(rawToken, isHttps, maxAge);
}

async function readJsonBody(request) {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

async function handleApi(request, env) {
  const url = new URL(request.url);
  const path = url.pathname;
  const method = request.method.toUpperCase();
  const isHttps = url.protocol === 'https:';

  if (!env.DB) {
    return json(
      {
        configured: false,
        error: 'db_not_bound',
        message: 'قاعدة بيانات Cloudflare D1 (المتغير DB) لسه مش مربوطة بالـ Worker.',
      },
      503
    );
  }

  await ensureSchema(env);

  // 1. GET /api/auth/me — Check current session or first-time setup state
  if (path === '/api/auth/me' && method === 'GET') {
    const user = await getAuthenticatedUser(request, env);
    if (user) {
      return json({
        configured: true,
        authenticated: true,
        needsSetup: false,
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          planId: user.planId,
        },
      });
    }
    const countRow = await env.DB.prepare('SELECT COUNT(*) as cnt FROM users').first();
    return json({
      configured: true,
      authenticated: false,
      needsSetup: (countRow?.cnt || 0) === 0,
      user: null,
    });
  }

  // 2. POST /api/auth/setup — One-time creation of first Admin account (locked forever once 1 user exists)
  if (path === '/api/auth/setup' && method === 'POST') {
    const countRow = await env.DB.prepare('SELECT COUNT(*) as cnt FROM users').first();
    if ((countRow?.cnt || 0) > 0) {
      return json({ error: 'تم إعداد حساب المدير بالفعل — الدخول بالدعوة فقط.' }, 403);
    }
    const body = await readJsonBody(request);
    const email = String(body?.email || '').trim().toLowerCase();
    const password = String(body?.password || '');
    const name = String(body?.name || 'المدير').trim() || 'المدير';

    if (!email || !email.includes('@')) {
      return json({ error: 'اكتب إيميل صحيح.' }, 400);
    }
    if (password.length < 6) {
      return json({ error: 'كلمة السر لازم تكون ٦ حروف على الأقل.' }, 400);
    }

    const pwHash = await hashPassword(password);
    const userId = 'admin';
    await env.DB.prepare(
      'INSERT INTO users (id, email, name, role, plan_id, password_hash, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
    )
      .bind(userId, email, name, 'admin', 'male_main', pwHash, new Date().toISOString())
      .run();

    const setCookie = await createSessionForUser(userId, env, isHttps);
    return json(
      {
        authenticated: true,
        user: { id: userId, email, name, role: 'admin', planId: 'male_main' },
      },
      201,
      { 'Set-Cookie': setCookie }
    );
  }

  // 3. POST /api/auth/login — Invite-Only Sign In
  if (path === '/api/auth/login' && method === 'POST') {
    const body = await readJsonBody(request);
    const email = String(body?.email || '').trim().toLowerCase();
    const password = String(body?.password || '');

    if (!email || !password) {
      return json({ error: 'اكتب الإيميل وكلمة السر.' }, 400);
    }

    const row = await env.DB.prepare(
      'SELECT id, email, name, role, plan_id, password_hash FROM users WHERE email = ?'
    )
      .bind(email)
      .first();

    if (!row || !(await verifyPassword(password, row.password_hash))) {
      return json({ error: 'الإيميل أو كلمة السر غير صحيحة.' }, 401);
    }

    const setCookie = await createSessionForUser(row.id, env, isHttps);
    return json(
      {
        authenticated: true,
        user: {
          id: row.id,
          email: row.email,
          name: row.name,
          role: row.role,
          planId: row.plan_id,
        },
      },
      200,
      { 'Set-Cookie': setCookie }
    );
  }

  // 4. POST /api/auth/logout — Clear current session
  if (path === '/api/auth/logout' && method === 'POST') {
    const user = await getAuthenticatedUser(request, env);
    if (user?.tokenHash) {
      await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?')
        .bind(user.tokenHash)
        .run();
    }
    return json(
      { ok: true },
      200,
      { 'Set-Cookie': buildSessionCookie('', isHttps, 0) }
    );
  }

  // --- All routes below require an authenticated session ---
  const user = await getAuthenticatedUser(request, env);
  if (!user) {
    return json({ error: 'غير مصرح — سجل دخولك أولاً.' }, 401);
  }

  // 5. GET /api/state — Fetch user's synced cloud state
  if (path === '/api/state' && method === 'GET') {
    const row = await env.DB.prepare(
      'SELECT state_json, updated_at FROM user_states WHERE user_id = ?'
    )
      .bind(user.id)
      .first();

    if (!row) {
      return json({ state: null, updatedAt: null });
    }
    try {
      return json({ state: JSON.parse(row.state_json), updatedAt: row.updated_at });
    } catch {
      return json({ state: null, updatedAt: row.updated_at });
    }
  }

  // 6. PUT /api/state — Save user's synced cloud state
  if (path === '/api/state' && method === 'PUT') {
    const body = await readJsonBody(request);
    if (!body || typeof body.state !== 'object' || body.state === null) {
      return json({ error: 'بيانات غير صالحة.' }, 400);
    }
    const serialized = JSON.stringify(body.state);
    if (serialized.length > 512000) {
      return json({ error: 'حجم البيانات أكبر من الحد المسموح.' }, 413);
    }
    const now = new Date().toISOString();
    await env.DB.prepare(
      `INSERT INTO user_states (user_id, state_json, updated_at)
       VALUES (?, ?, ?)
       ON CONFLICT(user_id) DO UPDATE SET state_json = excluded.state_json, updated_at = excluded.updated_at`
    )
      .bind(user.id, serialized, now)
      .run();

    return json({ ok: true, updatedAt: now });
  }

  // 7. POST /api/auth/password — Change own password
  if (path === '/api/auth/password' && method === 'POST') {
    const body = await readJsonBody(request);
    const currentPassword = String(body?.currentPassword || '');
    const newPassword = String(body?.newPassword || '');
    if (newPassword.length < 6) {
      return json({ error: 'كلمة السر الجديدة لازم تكون ٦ حروف على الأقل.' }, 400);
    }
    const row = await env.DB.prepare('SELECT password_hash FROM users WHERE id = ?')
      .bind(user.id)
      .first();
    if (!row || !(await verifyPassword(currentPassword, row.password_hash))) {
      return json({ error: 'كلمة السر الحالية غير صحيحة.' }, 401);
    }
    const newHash = await hashPassword(newPassword);
    await env.DB.prepare('UPDATE users SET password_hash = ? WHERE id = ?')
      .bind(newHash, user.id)
      .run();
    return json({ ok: true });
  }

  // --- Admin-only Invite Management ---
  if (path.startsWith('/api/admin/')) {
    if (user.role !== 'admin') {
      return json({ error: 'صلاحية المدير مطلوبة.' }, 403);
    }

    // GET /api/admin/users
    if (path === '/api/admin/users' && method === 'GET') {
      const { results } = await env.DB.prepare(
        'SELECT id, email, name, role, plan_id as planId, created_at as createdAt FROM users ORDER BY created_at ASC'
      ).all();
      return json({ users: results || [] });
    }

    // POST /api/admin/users — Invite/Create a new user with assigned plan
    if (path === '/api/admin/users' && method === 'POST') {
      const body = await readJsonBody(request);
      const email = String(body?.email || '').trim().toLowerCase();
      const name = String(body?.name || '').trim();
      const password = String(body?.password || '');
      const planId = ALLOWED_PLANS.has(body?.planId) ? body.planId : 'male_main';
      const role = body?.role === 'admin' ? 'admin' : 'user';

      if (!email || !email.includes('@')) {
        return json({ error: 'اكتب إيميل صحيح.' }, 400);
      }
      if (!name) {
        return json({ error: 'اكتب اسم الشخص.' }, 400);
      }
      if (password.length < 6) {
        return json({ error: 'كلمة السر لازم تكون ٦ حروف على الأقل.' }, 400);
      }

      const existing = await env.DB.prepare('SELECT id FROM users WHERE email = ?')
        .bind(email)
        .first();
      if (existing) {
        return json({ error: 'الإيميل ده مسجّل بالفعل.' }, 409);
      }

      const id = `u_${crypto.randomUUID().slice(0, 12)}`;
      const pwHash = await hashPassword(password);
      const now = new Date().toISOString();
      await env.DB.prepare(
        'INSERT INTO users (id, email, name, role, plan_id, password_hash, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
      )
        .bind(id, email, name, role, planId, pwHash, now)
        .run();

      return json(
        {
          user: { id, email, name, role, planId, createdAt: now },
        },
        201
      );
    }

    // PATCH /api/admin/users/:id — Update user's plan, name, or reset password
    const matchUser = path.match(/^\/api\/admin\/users\/([^/]+)$/);
    if (matchUser && method === 'PATCH') {
      const targetId = decodeURIComponent(matchUser[1]);
      const body = await readJsonBody(request);
      const target = await env.DB.prepare('SELECT id, name, plan_id FROM users WHERE id = ?')
        .bind(targetId)
        .first();
      if (!target) {
        return json({ error: 'الحساب غير موجود.' }, 404);
      }

      const nextName = body?.name ? String(body.name).trim() : target.name;
      const nextPlan = ALLOWED_PLANS.has(body?.planId) ? body.planId : target.plan_id;

      await env.DB.prepare('UPDATE users SET name = ?, plan_id = ? WHERE id = ?')
        .bind(nextName, nextPlan, targetId)
        .run();

      if (body?.password && String(body.password).length >= 6) {
        const pwHash = await hashPassword(String(body.password));
        await env.DB.prepare('UPDATE users SET password_hash = ? WHERE id = ?')
          .bind(pwHash, targetId)
          .run();
      }

      return json({ ok: true });
    }

    // DELETE /api/admin/users/:id — Remove invited user (cannot delete self)
    if (matchUser && method === 'DELETE') {
      const targetId = decodeURIComponent(matchUser[1]);
      if (targetId === user.id) {
        return json({ error: 'لا يمكن حذف حساب المدير الحالي.' }, 400);
      }
      await env.DB.batch([
        env.DB.prepare('DELETE FROM sessions WHERE user_id = ?').bind(targetId),
        env.DB.prepare('DELETE FROM user_states WHERE user_id = ?').bind(targetId),
        env.DB.prepare('DELETE FROM users WHERE id = ?').bind(targetId),
      ]);
      return json({ ok: true });
    }
  }

  return json({ error: 'Not found' }, 404);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/api/')) {
      try {
        return await handleApi(request, env);
      } catch (err) {
        return json(
          { error: 'server_error', message: err?.message || 'Internal Server Error' },
          500
        );
      }
    }

    // Serve static SPA assets from Cloudflare Static Assets binding
    return env.ASSETS.fetch(request);
  },
};
