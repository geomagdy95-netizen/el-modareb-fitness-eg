/**
 * Qawam (قَوَام) — Cloudflare Worker Backend
 * Invite-Only PBKDF2 Authentication + HttpOnly Sessions + D1 Cloud Sync
 * + Shared Family Households (shared meals, pantry stock, and shopping list) + Admin Management
 */

const SESSION_COOKIE = 'qawam_session';
const SESSION_DAYS = 30;
const ALLOWED_PLANS = new Set(['male_main', 'doha_postpartum']);

let schemaReady = false;

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'same-origin',
};

function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...SECURITY_HEADERS,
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
      `CREATE TABLE IF NOT EXISTS households (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        created_at TEXT NOT NULL
      )`
    ),
    env.DB.prepare(
      `CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        email TEXT UNIQUE NOT NULL,
        name TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT 'user',
        plan_id TEXT NOT NULL DEFAULT 'male_main',
        household_id TEXT,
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
    env.DB.prepare(
      `CREATE TABLE IF NOT EXISTS household_states (
        household_id TEXT PRIMARY KEY,
        state_json TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )`
    ),
    env.DB.prepare(
      `CREATE TABLE IF NOT EXISTS device_tokens (
        user_id TEXT PRIMARY KEY,
        token_hash TEXT UNIQUE NOT NULL,
        token_preview TEXT NOT NULL,
        last_sync_at TEXT,
        last_source TEXT,
        created_at TEXT NOT NULL
      )`
    ),
    env.DB.prepare(
      `CREATE TABLE IF NOT EXISTS login_attempts (
        email_key TEXT PRIMARY KEY,
        attempts INTEGER NOT NULL DEFAULT 0,
        locked_until INTEGER NOT NULL DEFAULT 0,
        updated_at TEXT NOT NULL
      )`
    ),
  ]);

  // Safe migration for pre-existing users tables without household_id
  try {
    await env.DB.prepare('ALTER TABLE users ADD COLUMN household_id TEXT').run();
  } catch {
    // Column already exists
  }

  // Optional auto-seed of first Admin via Cloudflare Environment Secrets
  const countRow = await env.DB.prepare('SELECT COUNT(*) as cnt FROM users').first();
  if ((countRow?.cnt || 0) === 0 && env.ADMIN_EMAIL && env.ADMIN_PASSWORD) {
    const email = String(env.ADMIN_EMAIL).trim().toLowerCase();
    const name = String(env.ADMIN_NAME || 'المدير').trim();
    const pwHash = await hashPassword(String(env.ADMIN_PASSWORD));
    await env.DB.prepare(
      'INSERT OR IGNORE INTO users (id, email, name, role, plan_id, household_id, password_hash, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    )
      .bind('admin', email, name, 'admin', 'male_main', null, pwHash, new Date().toISOString())
      .run();
  }

  schemaReady = true;
}

async function getHouseholdSummary(householdId, env) {
  if (!householdId) return null;
  const h = await env.DB.prepare('SELECT id, name FROM households WHERE id = ?')
    .bind(householdId)
    .first();
  if (!h) return null;
  const { results } = await env.DB.prepare(
    'SELECT id, name, plan_id as planId FROM users WHERE household_id = ? ORDER BY created_at ASC'
  )
    .bind(householdId)
    .all();
  return {
    id: h.id,
    name: h.name,
    members: results || [],
  };
}

async function getAuthenticatedUser(request, env) {
  const cookies = parseCookies(request);
  const rawToken = cookies[SESSION_COOKIE];
  if (!rawToken) return null;

  const tokenHash = await sha256Hex(rawToken);
  const now = Math.floor(Date.now() / 1000);
  const row = await env.DB.prepare(
    `SELECT u.id, u.email, u.name, u.role, u.plan_id, u.household_id, s.expires_at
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
    householdId: row.household_id || null,
    tokenHash,
  };
}

async function createSessionForUser(userId, env, isHttps) {
  const rawToken = generateToken();
  const tokenHash = await sha256Hex(rawToken);
  const nowSec = Math.floor(Date.now() / 1000);
  const maxAge = SESSION_DAYS * 24 * 60 * 60;
  const expiresAt = nowSec + maxAge;

  await env.DB.batch([
    env.DB.prepare('DELETE FROM sessions WHERE expires_at < ?').bind(nowSec),
    env.DB.prepare(
      'INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)'
    ).bind(tokenHash, userId, expiresAt, new Date().toISOString()),
  ]);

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

  // 1. GET /api/auth/me
  if (path === '/api/auth/me' && method === 'GET') {
    const user = await getAuthenticatedUser(request, env);
    if (user) {
      const household = await getHouseholdSummary(user.householdId, env);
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
          householdId: household ? household.id : null,
          household,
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

  // 2. POST /api/auth/setup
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
      'INSERT INTO users (id, email, name, role, plan_id, household_id, password_hash, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    )
      .bind(userId, email, name, 'admin', 'male_main', null, pwHash, new Date().toISOString())
      .run();

    const setCookie = await createSessionForUser(userId, env, isHttps);
    return json(
      {
        authenticated: true,
        user: { id: userId, email, name, role: 'admin', planId: 'male_main', householdId: null, household: null },
      },
      201,
      { 'Set-Cookie': setCookie }
    );
  }

  // 3. POST /api/auth/login (with brute-force rate limiting: 8 failed tries -> 10 min lock)
  if (path === '/api/auth/login' && method === 'POST') {
    const body = await readJsonBody(request);
    const email = String(body?.email || '').trim().toLowerCase();
    const password = String(body?.password || '');

    if (!email || !password) {
      return json({ error: 'اكتب الإيميل وكلمة السر.' }, 400);
    }

    const nowSec = Math.floor(Date.now() / 1000);
    const attemptRow = await env.DB.prepare(
      'SELECT attempts, locked_until FROM login_attempts WHERE email_key = ?'
    )
      .bind(email)
      .first();

    if (attemptRow && Number(attemptRow.locked_until || 0) > nowSec) {
      const minsLeft = Math.max(1, Math.ceil((Number(attemptRow.locked_until) - nowSec) / 60));
      return json(
        { error: `محاولات دخول فاشلة كتير — استنى ${minsLeft} دقيقة وجرب تاني.` },
        429
      );
    }

    const row = await env.DB.prepare(
      'SELECT id, email, name, role, plan_id, household_id, password_hash FROM users WHERE email = ?'
    )
      .bind(email)
      .first();

    if (!row || !(await verifyPassword(password, row.password_hash))) {
      const nextAttempts = (Number(attemptRow?.attempts) || 0) + 1;
      const lockedUntil = nextAttempts >= 8 ? nowSec + 10 * 60 : 0;
      await env.DB.prepare(
        `INSERT INTO login_attempts (email_key, attempts, locked_until, updated_at)
         VALUES (?, ?, ?, ?)
         ON CONFLICT(email_key) DO UPDATE SET
           attempts = excluded.attempts,
           locked_until = excluded.locked_until,
           updated_at = excluded.updated_at`
      )
        .bind(email, lockedUntil ? 0 : nextAttempts, lockedUntil, new Date().toISOString())
        .run();
      return json({ error: 'الإيميل أو كلمة السر غير صحيحة.' }, 401);
    }

    // Clear failed attempts on successful login
    await env.DB.prepare('DELETE FROM login_attempts WHERE email_key = ?').bind(email).run();

    const setCookie = await createSessionForUser(row.id, env, isHttps);
    const household = await getHouseholdSummary(row.household_id, env);
    return json(
      {
        authenticated: true,
        user: {
          id: row.id,
          email: row.email,
          name: row.name,
          role: row.role,
          planId: row.plan_id,
          householdId: household ? household.id : null,
          household,
        },
      },
      200,
      { 'Set-Cookie': setCookie }
    );
  }

  // 4. POST /api/auth/logout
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

  // 4b. POST /api/sync/health — External Webhook (Health Connect / MacroDroid / Tasker) or In-App Test
  if (path === '/api/sync/health' && method === 'POST') {
    const authHeader = request.headers.get('Authorization') || '';
    const bearerMatch = authHeader.match(/^Bearer\s+(.+)$/i);
    const rawToken =
      (bearerMatch && bearerMatch[1].trim()) ||
      (request.headers.get('X-Sync-Token') || '').trim() ||
      (url.searchParams.get('token') || '').trim();

    let targetUserId = null;
    let usedTokenAuth = false;

    if (rawToken) {
      const tokenHash = await sha256Hex(rawToken);
      const tokenRow = await env.DB.prepare(
        'SELECT user_id FROM device_tokens WHERE token_hash = ?'
      )
        .bind(tokenHash)
        .first();
      if (!tokenRow) {
        return json({ error: 'مفتاح المزامنة غير صحيح أو تم إلغاؤه.' }, 401);
      }
      targetUserId = tokenRow.user_id;
      usedTokenAuth = true;
    } else {
      const sessionUser = await getAuthenticatedUser(request, env);
      if (!sessionUser) {
        return json({ error: 'أرسل مفتاح المزامنة في الهيدر Authorization: Bearer <token>.' }, 401);
      }
      targetUserId = sessionUser.id;
    }

    const body = await readJsonBody(request);
    if (!body || typeof body !== 'object') {
      return json({ error: 'بيانات المزامنة غير صالحة (يجب أن تكون JSON).' }, 400);
    }

    const rawRecords = Array.isArray(body.records)
      ? body.records
      : Array.isArray(body.data)
      ? body.data
      : [body];

    const pickNum = (obj, keys) => {
      for (const k of keys) {
        if (obj[k] !== undefined && obj[k] !== null && obj[k] !== '') {
          const n = Number(obj[k]);
          if (Number.isFinite(n)) return n;
        }
      }
      return null;
    };

    const formatCairoDate = (dateObj) => {
      try {
        return new Intl.DateTimeFormat('en-CA', {
          timeZone: 'Africa/Cairo',
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
        }).format(dateObj);
      } catch {
        return new Date(dateObj.getTime() + 2 * 60 * 60 * 1000).toISOString().slice(0, 10);
      }
    };

    const toDateKey = (val) => {
      if (typeof val === 'string') {
        const m = val.trim().match(/^(\d{4}-\d{2}-\d{2})/);
        if (m) return m[1];
        const parsed = new Date(val);
        if (!Number.isNaN(parsed.getTime())) {
          return formatCairoDate(parsed);
        }
      }
      // DST-aware Egypt local date (Africa/Cairo: UTC+2 winter / UTC+3 summer)
      return formatCairoDate(new Date());
    };

    const row = await env.DB.prepare(
      'SELECT state_json FROM user_states WHERE user_id = ?'
    )
      .bind(targetUserId)
      .first();

    let currentState = { dailyLogs: {}, bodyEntries: [] };
    if (row?.state_json) {
      try {
        const parsed = JSON.parse(row.state_json);
        if (parsed && typeof parsed === 'object') {
          currentState = parsed;
        }
      } catch {
        // start with empty shell
      }
    }

    const dailyLogs = { ...(currentState.dailyLogs || {}) };
    const bodyEntries = Array.isArray(currentState.bodyEntries)
      ? [...currentState.bodyEntries]
      : [];

    const nowIso = new Date().toISOString();
    let syncedCount = 0;
    let latestDate = null;
    let lastSource = String(body.source || 'health_connect').slice(0, 60);
    const updatedSummary = {};

    for (const rec of rawRecords) {
      if (!rec || typeof rec !== 'object') continue;
      const dateKey = toDateKey(rec.date || rec.timestamp || rec.time);
      const source = String(rec.source || body.source || 'health_connect').slice(0, 60);
      lastSource = source;

      const steps = pickNum(rec, ['steps', 'stepCount', 'step_count']);
      const activeCalories = pickNum(rec, ['activeCalories', 'active_calories', 'calories', 'burnedCalories']);
      const heartRateAvg = pickNum(rec, ['heartRateAvg', 'heart_rate_avg', 'heartRate', 'heart_rate', 'hr']);
      const restingHr = pickNum(rec, ['restingHr', 'resting_hr', 'restingHeartRate']);

      const weightKg = pickNum(rec, ['weightKg', 'weight_kg', 'weight']);
      const bodyFatPct = pickNum(rec, ['bodyFatPct', 'body_fat_pct', 'bodyFat', 'body_fat', 'fatPct']);
      const muscleMassKg = pickNum(rec, ['muscleMassKg', 'muscle_mass_kg', 'muscleMass', 'muscle_mass', 'muscleKg']);

      let touched = false;

      if (steps !== null || activeCalories !== null || heartRateAvg !== null || restingHr !== null) {
        const prevLog = dailyLogs[dateKey] || {};
        const nextLog = { ...prevLog, lastDeviceSyncAt: nowIso, lastDeviceSource: source };
        if (steps !== null && steps >= 0 && steps <= 200000) {
          nextLog.steps = Math.round(steps);
          updatedSummary.steps = nextLog.steps;
          touched = true;
        }
        if (activeCalories !== null && activeCalories >= 0 && activeCalories <= 10000) {
          nextLog.activeCalories = Math.round(activeCalories);
          updatedSummary.activeCalories = nextLog.activeCalories;
          touched = true;
        }
        if (heartRateAvg !== null && heartRateAvg >= 30 && heartRateAvg <= 230) {
          nextLog.heartRateAvg = Math.round(heartRateAvg);
          updatedSummary.heartRateAvg = nextLog.heartRateAvg;
          touched = true;
        }
        if (restingHr !== null && restingHr >= 30 && restingHr <= 150) {
          nextLog.restingHr = Math.round(restingHr);
          updatedSummary.restingHr = nextLog.restingHr;
          touched = true;
        }
        if (touched) {
          dailyLogs[dateKey] = nextLog;
        }
      }

      if (
        (weightKg !== null && weightKg >= 30 && weightKg <= 260) ||
        (bodyFatPct !== null && bodyFatPct >= 3 && bodyFatPct <= 70) ||
        (muscleMassKg !== null && muscleMassKg >= 10 && muscleMassKg <= 130)
      ) {
        const existingIdx = bodyEntries.findIndex((e) => e.date === dateKey && e.id !== 'baseline');
        const cleanWeight = weightKg !== null && weightKg >= 30 && weightKg <= 260 ? Number(weightKg.toFixed(1)) : null;
        const cleanFat = bodyFatPct !== null && bodyFatPct >= 3 && bodyFatPct <= 70 ? Number(bodyFatPct.toFixed(1)) : null;
        const cleanMuscle = muscleMassKg !== null && muscleMassKg >= 10 && muscleMassKg <= 130 ? Number(muscleMassKg.toFixed(1)) : null;

        if (existingIdx >= 0) {
          bodyEntries[existingIdx] = {
            ...bodyEntries[existingIdx],
            ...(cleanWeight !== null ? { weightKg: cleanWeight } : {}),
            ...(cleanFat !== null ? { bodyFatPct: cleanFat } : {}),
            ...(cleanMuscle !== null ? { muscleMassKg: cleanMuscle } : {}),
            source,
          };
        } else if (cleanWeight !== null) {
          bodyEntries.push({
            id: `sync_${dateKey}_${Date.now()}`,
            date: dateKey,
            weightKg: cleanWeight,
            bodyFatPct: cleanFat,
            muscleMassKg: cleanMuscle,
            waistCm: null,
            shoulderPain: null,
            backTightness: null,
            energy: null,
            notes: source === 'bluetooth_scale' ? 'قراءة مباشرة من الميزان' : 'مزامنة تلقائية من الميزان/الساعة',
            source,
          });
        }
        if (cleanWeight !== null) updatedSummary.weightKg = cleanWeight;
        if (cleanFat !== null) updatedSummary.bodyFatPct = cleanFat;
        if (cleanMuscle !== null) updatedSummary.muscleMassKg = cleanMuscle;
        touched = true;
      }

      if (touched) {
        syncedCount++;
        latestDate = dateKey;
      }
    }

    if (syncedCount === 0) {
      return json(
        { error: 'لم يتم العثور على أرقام صالحة (مثل steps أو weightKg أو activeCalories أو heartRateAvg).' },
        400
      );
    }

    const nextState = {
      ...currentState,
      dailyLogs,
      bodyEntries,
    };

    await env.DB.prepare(
      `INSERT INTO user_states (user_id, state_json, updated_at)
       VALUES (?, ?, ?)
       ON CONFLICT(user_id) DO UPDATE SET state_json = excluded.state_json, updated_at = excluded.updated_at`
    )
      .bind(targetUserId, JSON.stringify(nextState), nowIso)
      .run();

    await env.DB.prepare(
      'UPDATE device_tokens SET last_sync_at = ?, last_source = ? WHERE user_id = ?'
    )
      .bind(nowIso, lastSource, targetUserId)
      .run();

    return json({
      ok: true,
      syncedCount,
      latestDate,
      updatedAt: nowIso,
      updated: updatedSummary,
      ...(usedTokenAuth ? {} : { state: nextState }),
    });
  }

  // --- Authenticated routes ---
  const user = await getAuthenticatedUser(request, env);
  if (!user) {
    return json({ error: 'غير مصرح — سجل دخولك أولاً.' }, 401);
  }

  // 4b. POST /api/auth/change-password — Authenticated self-service password change
  if (path === '/api/auth/change-password' && method === 'POST') {
    const body = await readJsonBody(request);
    const currentPassword = String(body?.currentPassword || '');
    const newPassword = String(body?.newPassword || '');
    if (!currentPassword || newPassword.length < 6) {
      return json({ error: 'اكتب كلمة السر الحالية وكلمة سر جديدة (٦ حروف على الأقل).' }, 400);
    }
    const row = await env.DB.prepare('SELECT password_hash FROM users WHERE id = ?')
      .bind(user.id)
      .first();
    if (!row || !(await verifyPassword(currentPassword, row.password_hash))) {
      return json({ error: 'كلمة السر الحالية غير صحيحة.' }, 401);
    }
    const nextHash = await hashPassword(newPassword);
    await env.DB.prepare('UPDATE users SET password_hash = ? WHERE id = ?')
      .bind(nextHash, user.id)
      .run();
    return json({ ok: true });
  }

  // 5. GET /api/state — Personal user state
  if (path === '/api/state' && method === 'GET') {
    const row = await env.DB.prepare(
      'SELECT state_json, updated_at FROM user_states WHERE user_id = ?'
    )
      .bind(user.id)
      .first();

    if (!row) return json({ state: null, updatedAt: null });
    try {
      return json({ state: JSON.parse(row.state_json), updatedAt: row.updated_at });
    } catch {
      return json({ state: null, updatedAt: row.updated_at });
    }
  }

  // 6. PUT /api/state — Save personal user state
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

  // 6b. GET /api/devices/token — Check personal sync webhook token status
  if (path === '/api/devices/token' && method === 'GET') {
    const row = await env.DB.prepare(
      'SELECT token_preview, last_sync_at, last_source, created_at FROM device_tokens WHERE user_id = ?'
    )
      .bind(user.id)
      .first();
    if (!row) {
      return json({ hasToken: false, tokenPreview: null, lastSyncAt: null, lastSource: null });
    }
    return json({
      hasToken: true,
      tokenPreview: row.token_preview,
      lastSyncAt: row.last_sync_at,
      lastSource: row.last_source,
      createdAt: row.created_at,
    });
  }

  // 6c. POST /api/devices/token — Generate or rotate personal sync webhook token
  if (path === '/api/devices/token' && method === 'POST') {
    const rawToken = `qwm_${generateToken().slice(0, 36)}`;
    const tokenHash = await sha256Hex(rawToken);
    const tokenPreview = `${rawToken.slice(0, 8)}…${rawToken.slice(-4)}`;
    const now = new Date().toISOString();

    await env.DB.prepare(
      `INSERT INTO device_tokens (user_id, token_hash, token_preview, last_sync_at, last_source, created_at)
       VALUES (?, ?, ?, NULL, NULL, ?)
       ON CONFLICT(user_id) DO UPDATE SET
         token_hash = excluded.token_hash,
         token_preview = excluded.token_preview,
         created_at = excluded.created_at`
    )
      .bind(user.id, tokenHash, tokenPreview, now)
      .run();

    return json({
      ok: true,
      token: rawToken,
      tokenPreview,
      createdAt: now,
    });
  }

  // 6d. DELETE /api/devices/token — Revoke sync token
  if (path === '/api/devices/token' && method === 'DELETE') {
    await env.DB.prepare('DELETE FROM device_tokens WHERE user_id = ?')
      .bind(user.id)
      .run();
    return json({ ok: true });
  }

  // 7. GET /api/household/state — Shared family pantry, shopping list & family meals
  if (path === '/api/household/state' && method === 'GET') {
    if (!user.householdId) {
      return json({ household: null, state: null, updatedAt: null });
    }
    const household = await getHouseholdSummary(user.householdId, env);
    if (!household) {
      return json({ household: null, state: null, updatedAt: null });
    }
    const row = await env.DB.prepare(
      'SELECT state_json, updated_at FROM household_states WHERE household_id = ?'
    )
      .bind(user.householdId)
      .first();

    let parsed = {
      pantry: {},
      shoppingList: {},
      customShopping: [],
      shoppingMeta: {},
      familySize: null,
      sharedMealsByDate: {},
      sharedDeductedSlotsByDate: {},
    };
    if (row?.state_json) {
      try {
        const raw = JSON.parse(row.state_json);
        parsed = {
          pantry: raw.pantry || {},
          shoppingList: raw.shoppingList || {},
          customShopping: Array.isArray(raw.customShopping) ? raw.customShopping : [],
          shoppingMeta:
            raw.shoppingMeta && typeof raw.shoppingMeta === 'object' ? raw.shoppingMeta : {},
          familySize:
            raw.familySize && Number(raw.familySize) >= 1
              ? Math.min(12, Math.round(Number(raw.familySize)))
              : null,
          sharedMealsByDate: raw.sharedMealsByDate || {},
          sharedDeductedSlotsByDate:
            raw.sharedDeductedSlotsByDate && typeof raw.sharedDeductedSlotsByDate === 'object'
              ? raw.sharedDeductedSlotsByDate
              : {},
        };
      } catch {
        // fallback empty
      }
    }
    return json({ household, state: parsed, updatedAt: row?.updated_at || null });
  }

  // 8. PUT /api/household/state — Update shared family pantry, shopping list & family meals
  if (path === '/api/household/state' && method === 'PUT') {
    if (!user.householdId) {
      return json({ error: 'حسابك مش مربوط بعائلة حالياً.' }, 400);
    }
    const body = await readJsonBody(request);
    if (!body || typeof body.state !== 'object' || body.state === null) {
      return json({ error: 'بيانات العيلة غير صالحة.' }, 400);
    }
    const cleanState = {
      pantry: body.state.pantry && typeof body.state.pantry === 'object' ? body.state.pantry : {},
      shoppingList:
        body.state.shoppingList && typeof body.state.shoppingList === 'object'
          ? body.state.shoppingList
          : {},
      customShopping: Array.isArray(body.state.customShopping) ? body.state.customShopping : [],
      shoppingMeta:
        body.state.shoppingMeta && typeof body.state.shoppingMeta === 'object'
          ? body.state.shoppingMeta
          : {},
      familySize:
        body.state.familySize && Number(body.state.familySize) >= 1
          ? Math.min(12, Math.round(Number(body.state.familySize)))
          : null,
      sharedMealsByDate:
        body.state.sharedMealsByDate && typeof body.state.sharedMealsByDate === 'object'
          ? body.state.sharedMealsByDate
          : {},
      sharedDeductedSlotsByDate:
        body.state.sharedDeductedSlotsByDate &&
        typeof body.state.sharedDeductedSlotsByDate === 'object'
          ? body.state.sharedDeductedSlotsByDate
          : {},
    };
    const serialized = JSON.stringify(cleanState);
    if (serialized.length > 512000) {
      return json({ error: 'حجم بيانات العيلة أكبر من الحد المسموح.' }, 413);
    }
    const now = new Date().toISOString();
    await env.DB.prepare(
      `INSERT INTO household_states (household_id, state_json, updated_at)
       VALUES (?, ?, ?)
       ON CONFLICT(household_id) DO UPDATE SET state_json = excluded.state_json, updated_at = excluded.updated_at`
    )
      .bind(user.householdId, serialized, now)
      .run();

    return json({ ok: true, updatedAt: now });
  }

  // 8b. PATCH /api/household/state — Conflict-free granular section merge for concurrent family edits
  if (path === '/api/household/state' && method === 'PATCH') {
    if (!user.householdId) {
      return json({ error: 'حسابك مش مربوط بعائلة حالياً.' }, 400);
    }
    const body = await readJsonBody(request);
    const patch = body?.patch;
    if (!patch || typeof patch !== 'object') {
      return json({ error: 'بيانات التحديث الجزئي غير صالحة.' }, 400);
    }

    const row = await env.DB.prepare(
      'SELECT state_json FROM household_states WHERE household_id = ?'
    )
      .bind(user.householdId)
      .first();

    let current = {
      pantry: {},
      shoppingList: {},
      customShopping: [],
      shoppingMeta: {},
      familySize: null,
      sharedMealsByDate: {},
      sharedDeductedSlotsByDate: {},
    };
    if (row?.state_json) {
      try {
        const raw = JSON.parse(row.state_json);
        current = { ...current, ...(raw && typeof raw === 'object' ? raw : {}) };
      } catch {
        // fallback empty
      }
    }

    if (patch.pantry && typeof patch.pantry === 'object') current.pantry = patch.pantry;
    if (patch.shoppingList && typeof patch.shoppingList === 'object') current.shoppingList = patch.shoppingList;
    if (Array.isArray(patch.customShopping)) current.customShopping = patch.customShopping;
    if (patch.shoppingMeta && typeof patch.shoppingMeta === 'object') current.shoppingMeta = patch.shoppingMeta;
    if (patch.familySize !== undefined) {
      current.familySize =
        patch.familySize && Number(patch.familySize) >= 1
          ? Math.min(12, Math.round(Number(patch.familySize)))
          : null;
    }
    if (patch.sharedMealsByDate && typeof patch.sharedMealsByDate === 'object') {
      current.sharedMealsByDate = {
        ...(current.sharedMealsByDate || {}),
        ...patch.sharedMealsByDate,
      };
    }
    if (patch.sharedDeductedSlotsByDate && typeof patch.sharedDeductedSlotsByDate === 'object') {
      current.sharedDeductedSlotsByDate = {
        ...(current.sharedDeductedSlotsByDate || {}),
        ...patch.sharedDeductedSlotsByDate,
      };
    }

    const serialized = JSON.stringify(current);
    if (serialized.length > 512000) {
      return json({ error: 'حجم بيانات العيلة أكبر من الحد المسموح.' }, 413);
    }
    const now = new Date().toISOString();
    await env.DB.prepare(
      `INSERT INTO household_states (household_id, state_json, updated_at)
       VALUES (?, ?, ?)
       ON CONFLICT(household_id) DO UPDATE SET state_json = excluded.state_json, updated_at = excluded.updated_at`
    )
      .bind(user.householdId, serialized, now)
      .run();

    return json({ ok: true, state: current, updatedAt: now });
  }

  // --- Admin-only Invite & Household Family Management ---
  if (path.startsWith('/api/admin/')) {
    if (user.role !== 'admin') {
      return json({ error: 'صلاحية المدير مطلوبة.' }, 403);
    }

    // GET /api/admin/households
    if (path === '/api/admin/households' && method === 'GET') {
      const { results } = await env.DB.prepare(
        'SELECT id, name, created_at as createdAt FROM households ORDER BY created_at ASC'
      ).all();
      return json({ households: results || [] });
    }

    // POST /api/admin/households — Create family household (optionally linking memberIds immediately)
    if (path === '/api/admin/households' && method === 'POST') {
      const body = await readJsonBody(request);
      const name = String(body?.name || '').trim();
      if (!name) {
        return json({ error: 'اكتب اسم العائلة (مثلاً: عيلة البيت).' }, 400);
      }
      const id = `fam_${crypto.randomUUID().slice(0, 10)}`;
      const now = new Date().toISOString();
      await env.DB.prepare('INSERT INTO households (id, name, created_at) VALUES (?, ?, ?)')
        .bind(id, name, now)
        .run();

      const memberIds = Array.isArray(body?.memberIds) ? body.memberIds : [];
      for (const uid of memberIds) {
        await env.DB.prepare('UPDATE users SET household_id = ? WHERE id = ?')
          .bind(id, String(uid))
          .run();
      }

      // Seed initial household_state from creator's personal pantry/shopping if present
      const seedState = body?.initialState && typeof body.initialState === 'object'
        ? body.initialState
        : { pantry: {}, shoppingList: {}, sharedMealsByDate: {} };
      await env.DB.prepare(
        'INSERT OR IGNORE INTO household_states (household_id, state_json, updated_at) VALUES (?, ?, ?)'
      )
        .bind(id, JSON.stringify(seedState), now)
        .run();

      return json({ household: { id, name, createdAt: now } }, 201);
    }

    // DELETE /api/admin/households/:id
    const matchHousehold = path.match(/^\/api\/admin\/households\/([^/]+)$/);
    if (matchHousehold && method === 'DELETE') {
      const targetHId = decodeURIComponent(matchHousehold[1]);
      await env.DB.batch([
        env.DB.prepare('UPDATE users SET household_id = NULL WHERE household_id = ?').bind(targetHId),
        env.DB.prepare('DELETE FROM household_states WHERE household_id = ?').bind(targetHId),
        env.DB.prepare('DELETE FROM households WHERE id = ?').bind(targetHId),
      ]);
      return json({ ok: true });
    }

    // GET /api/admin/users
    if (path === '/api/admin/users' && method === 'GET') {
      const { results } = await env.DB.prepare(
        'SELECT id, email, name, role, plan_id as planId, household_id as householdId, created_at as createdAt FROM users ORDER BY created_at ASC'
      ).all();
      return json({ users: results || [] });
    }

    // POST /api/admin/users
    if (path === '/api/admin/users' && method === 'POST') {
      const body = await readJsonBody(request);
      const email = String(body?.email || '').trim().toLowerCase();
      const name = String(body?.name || '').trim();
      const password = String(body?.password || '');
      const planId = ALLOWED_PLANS.has(body?.planId) ? body.planId : 'male_main';
      const role = body?.role === 'admin' ? 'admin' : 'user';
      const householdId = body?.householdId ? String(body.householdId).trim() : null;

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
        'INSERT INTO users (id, email, name, role, plan_id, household_id, password_hash, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
      )
        .bind(id, email, name, role, planId, householdId, pwHash, now)
        .run();

      return json(
        {
          user: { id, email, name, role, planId, householdId, createdAt: now },
        },
        201
      );
    }

    // PATCH /api/admin/users/:id — Update user's plan, name, householdId, or password
    const matchUser = path.match(/^\/api\/admin\/users\/([^/]+)$/);
    if (matchUser && method === 'PATCH') {
      const targetId = decodeURIComponent(matchUser[1]);
      const body = await readJsonBody(request);
      const target = await env.DB.prepare('SELECT id, name, plan_id, household_id FROM users WHERE id = ?')
        .bind(targetId)
        .first();
      if (!target) {
        return json({ error: 'الحساب غير موجود.' }, 404);
      }

      const nextName = body?.name ? String(body.name).trim() : target.name;
      const nextPlan = ALLOWED_PLANS.has(body?.planId) ? body.planId : target.plan_id;
      const nextHousehold =
        body && Object.prototype.hasOwnProperty.call(body, 'householdId')
          ? body.householdId || null
          : target.household_id;

      await env.DB.prepare('UPDATE users SET name = ?, plan_id = ?, household_id = ? WHERE id = ?')
        .bind(nextName, nextPlan, nextHousehold, targetId)
        .run();

      if (body?.password && String(body.password).length >= 6) {
        const pwHash = await hashPassword(String(body.password));
        await env.DB.prepare('UPDATE users SET password_hash = ? WHERE id = ?')
          .bind(pwHash, targetId)
          .run();
      }

      return json({ ok: true });
    }

    // DELETE /api/admin/users/:id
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

    const assetRes = await env.ASSETS.fetch(request);
    const headers = new Headers(assetRes.headers);
    Object.entries(SECURITY_HEADERS).forEach(([k, v]) => {
      if (!headers.has(k)) headers.set(k, v);
    });
    return new Response(assetRes.body, {
      status: assetRes.status,
      statusText: assetRes.statusText,
      headers,
    });
  },
};
