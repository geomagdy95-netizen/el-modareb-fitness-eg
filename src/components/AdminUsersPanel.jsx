import React, { useEffect, useState } from 'react';
import { Eye, Plus, Trash2, Users } from 'lucide-react';
import { PLAN_LIST } from '../data/plansRegistry';
import {
  adminCreateUser,
  adminDeleteUser,
  adminListUsers,
  adminUpdateUser,
} from '../utils/api';

export default function AdminUsersPanel({
  currentUser,
  previewPlanId,
  onChangePreviewPlan,
  onShowToast,
}) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState('ضحى');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [planId, setPlanId] = useState('doha_postpartum');
  const [busy, setBusy] = useState(false);

  const loadUsers = async () => {
    setLoading(true);
    try {
      const res = await adminListUsers();
      if (res.ok && Array.isArray(res.data?.users)) {
        setUsers(res.data.users);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await adminCreateUser({ name, email, password, planId, role: 'user' });
      if (!res.ok) {
        onShowToast(res.data?.error || 'تعذر إنشاء الحساب');
        return;
      }
      setName('');
      setEmail('');
      setPassword('');
      onShowToast('تم إنشاء الحساب وربطه بالخطة ✓');
      await loadUsers();
    } finally {
      setBusy(false);
    }
  };

  const handlePlanChange = async (userId, nextPlan) => {
    const res = await adminUpdateUser(userId, { planId: nextPlan });
    if (res.ok) {
      setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, planId: nextPlan } : u)));
      onShowToast('تم تحديث خطة المستخدم ✓');
    } else {
      onShowToast(res.data?.error || 'تعذر التحديث');
    }
  };

  const handleDelete = async (userId, userName) => {
    const res = await adminDeleteUser(userId);
    if (res.ok) {
      setUsers((prev) => prev.filter((u) => u.id !== userId));
      onShowToast(`تم حذف حساب ${userName}`);
    } else {
      onShowToast(res.data?.error || 'تعذر الحذف');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* Admin Live Plan Preview Switcher */}
      <div className="q-card q-card-tight" style={{ background: 'var(--bg)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: '0.88rem', marginBottom: 8 }}>
          <Eye size={15} color="var(--emerald)" />
          <span>معاينة الخطط (للمدير فقط)</span>
        </div>
        <select
          className="q-input"
          value={previewPlanId || currentUser?.planId || 'male_main'}
          onChange={(e) => {
            onChangePreviewPlan(e.target.value);
            onShowToast('تم تبديل الخطة المعروضة للمعاينة ✓');
          }}
        >
          {PLAN_LIST.map((p) => (
            <option key={p.id} value={p.id}>
              {p.label}
            </option>
          ))}
        </select>
        <p className="q-quiet" style={{ marginTop: 6 }}>
          تقدر تراجع خطة ضحى بالكامل من هنا بدون تسجيل خروج، وبعدين ترجع لخطتك في أي وقت.
        </p>
      </div>

      {/* Invite / Create User Form */}
      <form
        className="q-card q-card-tight"
        style={{ background: 'var(--bg)', display: 'flex', flexDirection: 'column', gap: 10 }}
        onSubmit={handleCreate}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: '0.88rem' }}>
          <Plus size={15} color="var(--emerald)" />
          <span>إضافة شخص جديد (دعوة خاصة)</span>
        </div>

        <input
          type="text"
          className="q-input"
          placeholder="الاسم (مثلاً: ضحى)"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
        <input
          type="email"
          dir="ltr"
          className="q-input"
          placeholder="doha@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <input
          type="password"
          dir="ltr"
          className="q-input"
          placeholder="كلمة سر (٦ حروف على الأقل)"
          minLength={6}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        <select
          className="q-input"
          value={planId}
          onChange={(e) => setPlanId(e.target.value)}
        >
          {PLAN_LIST.map((p) => (
            <option key={p.id} value={p.id}>
              {p.label}
            </option>
          ))}
        </select>

        <button type="submit" className="q-btn q-btn-primary q-btn-full" disabled={busy}>
          {busy ? 'جاري الإنشاء...' : 'إنشاء الحساب وربط الخطة'}
        </button>
      </form>

      {/* Invited Users List */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: '0.88rem' }}>
          <Users size={15} />
          <span>الحسابات المسموح لها بالدخول ({users.length})</span>
        </div>

        {loading ? (
          <p className="q-quiet">جاري التحميل...</p>
        ) : (
          <div className="q-list">
            {users.map((u) => (
              <div
                key={u.id}
                className="q-list-row"
                style={{ flexDirection: 'column', alignItems: 'stretch', gap: 8 }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.88rem' }}>
                      {u.name}{' '}
                      {u.role === 'admin' && (
                        <span className="q-pill q-pill-emerald" style={{ marginInlineStart: 4 }}>
                          مدير
                        </span>
                      )}
                    </div>
                    <div className="q-quiet" dir="ltr" style={{ textAlign: 'right' }}>
                      {u.email}
                    </div>
                  </div>
                  {u.id !== currentUser?.id && (
                    <button
                      type="button"
                      className="q-btn q-btn-ghost q-btn-sm"
                      style={{ color: 'var(--red)' }}
                      aria-label={`حذف ${u.name}`}
                      onClick={() => handleDelete(u.id, u.name)}
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>

                <select
                  className="q-input"
                  style={{ padding: '7px 10px', fontSize: '0.8rem' }}
                  value={u.planId}
                  onChange={(e) => handlePlanChange(u.id, e.target.value)}
                >
                  {PLAN_LIST.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.shortLabel}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
