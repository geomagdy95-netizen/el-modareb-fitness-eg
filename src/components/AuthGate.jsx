import React, { useState } from 'react';
import { Lock, ShieldCheck, UserCheck } from 'lucide-react';
import { login, setupAdmin } from '../utils/api';

function QawamMarkLarge() {
  return (
    <div
      style={{
        width: 56,
        height: 56,
        borderRadius: 16,
        background: 'var(--action)',
        color: 'var(--action-ink)',
        display: 'grid',
        placeItems: 'center',
        margin: '0 auto 12px',
      }}
    >
      <svg width="28" height="28" viewBox="0 0 28 28" fill="none" aria-hidden="true">
        <rect x="4" y="9" width="3.4" height="10" rx="1.7" fill="currentColor" opacity="0.65" />
        <rect x="12.3" y="4" width="3.4" height="20" rx="1.7" fill="var(--emerald)" />
        <rect x="20.6" y="9" width="3.4" height="10" rx="1.7" fill="currentColor" opacity="0.65" />
        <line x1="7.4" y1="14" x2="20.6" y2="14" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
    </div>
  );
}

/**
 * Full-screen Private Gate (Invite-Only Login / One-Time Admin Setup / D1 Setup Status).
 * Blocks all app views until authenticated.
 */
export default function AuthGate({ status, onAuthenticated, onRetry }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const isSetup = status === 'needs_setup';
  const isDbMissing = status === 'db_not_bound';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = isSetup
        ? await setupAdmin({ name: name.trim() || 'المدير', email, password })
        : await login({ email, password });

      if (!res.ok || !res.data?.user) {
        setError(res.data?.error || 'تعذر تسجيل الدخول — تأكد من البيانات.');
        return;
      }
      onAuthenticated(res.data.user);
    } catch {
      setError('حصلت مشكلة في الاتصال بالسيرفر — جرب تاني.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      style={{
        minHeight: '100dvh',
        display: 'grid',
        placeItems: 'center',
        padding: 'calc(24px + env(safe-area-inset-top)) 18px calc(24px + env(safe-area-inset-bottom))',
        background: 'var(--bg)',
      }}
    >
      <div style={{ width: '100%', maxWidth: 410, display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ textAlign: 'center' }}>
          <QawamMarkLarge />
          <h1 style={{ fontSize: '1.55rem', fontWeight: 800, margin: 0, letterSpacing: '-0.02em' }}>
            قَوَام
          </h1>
          <p className="q-quiet" style={{ marginTop: 4 }}>
            {isDbMissing
              ? 'تطبيق خاص — محتاج ربط قاعدة بيانات D1 على Cloudflare'
              : isSetup
              ? 'إعداد حساب المدير لأول مرة (الدخول بعدها بالدعوة فقط)'
              : 'تطبيق تمرين وتغذية خاص — الدخول بدعوة فقط'}
          </p>
        </div>

        {status === 'loading' && (
          <div className="q-card" style={{ textAlign: 'center', padding: 28 }}>
            <p className="q-quiet">جاري التحقق من الجلسة...</p>
          </div>
        )}

        {isDbMissing && (
          <div className="q-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700 }}>
              <Lock size={17} color="var(--emerald)" />
              <span>خطوة أخيرة واحدة لتفعيل الحماية على Cloudflare</span>
            </div>
            <p className="q-quiet" style={{ lineHeight: 1.7 }}>
              التطبيق مقفول تماماً عن الجمهور. عشان تفعّل تسجيل الدخول ومزامنة البيانات:
            </p>
            <ol
              style={{
                margin: 0,
                paddingInlineStart: 18,
                fontSize: '0.86rem',
                lineHeight: 1.85,
                display: 'flex',
                flexDirection: 'column',
                gap: 4,
              }}
            >
              <li>
                في لوحة <strong>Cloudflare Dashboard</strong> افتح <strong>Storage & Databases ← D1</strong> واعمل قاعدة بيانات جديدة باسم <code>qawam-db</code> (مجانية).
              </li>
              <li>
                افتح الـ Worker بتاعك (<strong>fit</strong>) ← <strong>Settings ← Bindings ← Add ← D1 database</strong>.
              </li>
              <li>
                اكتب اسم المتغير: <code>DB</code> واختار <code>qawam-db</code> واضغط <strong>Save & Deploy</strong>.
              </li>
            </ol>
            <button type="button" className="q-btn q-btn-primary q-btn-full" onClick={onRetry}>
              إعادة التحقق الآن
            </button>
          </div>
        )}

        {(status === 'unauthenticated' || isSetup) && (
          <form className="q-card" onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 2 }}>
              {isSetup ? (
                <ShieldCheck size={17} color="var(--emerald)" />
              ) : (
                <UserCheck size={17} color="var(--emerald)" />
              )}
              <span style={{ fontWeight: 700, fontSize: '0.95rem' }}>
                {isSetup ? 'إنشاء حساب المدير (مرة واحدة فقط)' : 'تسجيل الدخول'}
              </span>
            </div>

            {isSetup && (
              <div>
                <label className="q-quiet" style={{ display: 'block', marginBottom: 4 }}>
                  الاسم
                </label>
                <input
                  type="text"
                  className="q-input"
                  placeholder="اسمك"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
            )}

            <div>
              <label className="q-quiet" style={{ display: 'block', marginBottom: 4 }}>
                البريد الإلكتروني
              </label>
              <input
                type="email"
                dir="ltr"
                className="q-input"
                placeholder="name@example.com"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div>
              <label className="q-quiet" style={{ display: 'block', marginBottom: 4 }}>
                كلمة السر
              </label>
              <input
                type="password"
                dir="ltr"
                className="q-input"
                placeholder={isSetup ? '٦ حروف على الأقل' : '••••••••'}
                autoComplete={isSetup ? 'new-password' : 'current-password'}
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            {error && (
              <div className="q-note-warn" role="alert">
                {error}
              </div>
            )}

            <button
              type="submit"
              className="q-btn q-btn-primary q-btn-full"
              disabled={busy}
              style={{ marginTop: 4 }}
            >
              {busy
                ? 'جاري الدخول...'
                : isSetup
                ? 'إنشاء حساب المدير وقفل التطبيق'
                : 'دخول'}
            </button>

            {!isSetup && (
              <p className="q-quiet" style={{ textAlign: 'center', fontSize: '0.76rem', marginTop: 4 }}>
                التسجيل العام مغلق — الحسابات بتتضاف من المدير فقط.
              </p>
            )}
          </form>
        )}
      </div>
    </div>
  );
}
