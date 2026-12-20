import React, { useEffect, useState } from 'react';
import { Eye, Home, KeyRound, Plus, Trash2, Users } from 'lucide-react';
import { PLAN_LIST } from '../data/plansRegistry';
import {
  adminCreateHousehold,
  adminCreateUser,
  adminDeleteHousehold,
  adminDeleteUser,
  adminListHouseholds,
  adminListUsers,
  adminUpdateUser,
} from '../utils/api';

export default function AdminUsersPanel({
  currentUser,
  currentState,
  previewPlanId,
  onChangePreviewPlan,
  onHouseholdChanged,
  onShowToast,
}) {
  const [users, setUsers] = useState([]);
  const [households, setHouseholds] = useState([]);
  const [loading, setLoading] = useState(true);

  // Create Family Form
  const [familyName, setFamilyName] = useState('عيلة البيت');
  const [busyFamily, setBusyFamily] = useState(false);

  // Create User Form
  const [name, setName] = useState('ضحى');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [planId, setPlanId] = useState('doha_postpartum');
  const [userHouseholdId, setUserHouseholdId] = useState('');
  const [busy, setBusy] = useState(false);

  // 2-tap delete confirmations & inline admin password reset
  const [confirmDeleteKey, setConfirmDeleteKey] = useState(null);
  const [resetPwUserId, setResetPwUserId] = useState(null);
  const [resetPwValue, setResetPwValue] = useState('');
  const [resetPwBusy, setResetPwBusy] = useState(false);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [uRes, hRes] = await Promise.all([adminListUsers(), adminListHouseholds()]);
      if (uRes.ok && Array.isArray(uRes.data?.users)) {
        setUsers(uRes.data.users);
      }
      if (hRes.ok && Array.isArray(hRes.data?.households)) {
        setHouseholds(hRes.data.households);
        if (hRes.data.households.length > 0 && !userHouseholdId) {
          setUserHouseholdId(hRes.data.households[0].id);
        }
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleCreateFamily = async (e) => {
    e.preventDefault();
    if (!familyName.trim()) return;
    setBusyFamily(true);
    try {
      // Automatically link all currently unlinked users when creating the first family
      const unlinkedIds = users.filter((u) => !u.householdId).map((u) => u.id);
      const initialMeals = {};
      Object.entries(currentState?.dailyLogs || {}).forEach(([dk, log]) => {
        if (log?.mealsSelected && Object.keys(log.mealsSelected).length > 0) {
          initialMeals[dk] = log.mealsSelected;
        }
      });
      const res = await adminCreateHousehold({
        name: familyName.trim(),
        memberIds: unlinkedIds,
        initialState: {
          pantry: currentState?.pantry || {},
          shoppingList: currentState?.shoppingList || {},
          customShopping: Array.isArray(currentState?.customShopping)
            ? currentState.customShopping
            : [],
          shoppingMeta:
            currentState?.shoppingMeta && typeof currentState.shoppingMeta === 'object'
              ? currentState.shoppingMeta
              : {},
          familySize: currentState?.familySize || Math.max(1, unlinkedIds.length),
          sharedMealsByDate: initialMeals,
        },
      });
      if (!res.ok) {
        onShowToast(res.data?.error || 'تعذر إنشاء العائلة');
        return;
      }
      setFamilyName('');
      onShowToast('تم إنشاء العائلة وربط الحسابات بمطبخ ووجبات مشتركة ✓');
      await loadAll();
      if (onHouseholdChanged) onHouseholdChanged();
    } finally {
      setBusyFamily(false);
    }
  };

  const handleDeleteFamily = async (hId, hName) => {
    const key = `fam:${hId}`;
    if (confirmDeleteKey !== key) {
      setConfirmDeleteKey(key);
      return;
    }
    setConfirmDeleteKey(null);
    const res = await adminDeleteHousehold(hId);
    if (res.ok) {
      onShowToast(`تم فك ربط عائلة ${hName}`);
      await loadAll();
      if (onHouseholdChanged) onHouseholdChanged();
    } else {
      onShowToast(res.data?.error || 'تعذر حذف العائلة');
    }
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await adminCreateUser({
        name,
        email,
        password,
        planId,
        householdId: userHouseholdId || null,
        role: 'user',
      });
      if (!res.ok) {
        onShowToast(res.data?.error || 'تعذر إنشاء الحساب');
        return;
      }
      setName('');
      setEmail('');
      setPassword('');
      onShowToast('تم إنشاء الحساب وربطه بنجاح ✓');
      await loadAll();
      if (onHouseholdChanged) onHouseholdChanged();
    } finally {
      setBusy(false);
    }
  };

  const handlePlanChange = async (userId, nextPlan) => {
    const res = await adminUpdateUser(userId, { planId: nextPlan });
    if (res.ok) {
      setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, planId: nextPlan } : u)));
      onShowToast('تم تحديث خطة المستخدم ✓');
      if (onHouseholdChanged) onHouseholdChanged();
    } else {
      onShowToast(res.data?.error || 'تعذر التحديث');
    }
  };

  const handleHouseholdAssign = async (userId, nextHouseholdId) => {
    const cleanId = nextHouseholdId || null;
    const res = await adminUpdateUser(userId, { householdId: cleanId });
    if (res.ok) {
      setUsers((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, householdId: cleanId } : u))
      );
      onShowToast(cleanId ? 'تم ربط الحساب بالعائلة ✓' : 'تم فصل الحساب كمستقل ✓');
      if (onHouseholdChanged) onHouseholdChanged();
    } else {
      onShowToast(res.data?.error || 'تعذر التحديث');
    }
  };

  const handleDelete = async (userId, userName) => {
    const key = `usr:${userId}`;
    if (confirmDeleteKey !== key) {
      setConfirmDeleteKey(key);
      return;
    }
    setConfirmDeleteKey(null);
    const res = await adminDeleteUser(userId);
    if (res.ok) {
      setUsers((prev) => prev.filter((u) => u.id !== userId));
      onShowToast(`تم حذف حساب ${userName}`);
      if (onHouseholdChanged) onHouseholdChanged();
    } else {
      onShowToast(res.data?.error || 'تعذر الحذف');
    }
  };

  const handleResetUserPassword = async (e, userId, userName) => {
    e.preventDefault();
    if (resetPwValue.length < 6) {
      onShowToast('كلمة السر لازم تكون ٦ حروف على الأقل');
      return;
    }
    setResetPwBusy(true);
    try {
      const res = await adminUpdateUser(userId, { password: resetPwValue });
      if (res.ok) {
        setResetPwUserId(null);
        setResetPwValue('');
        onShowToast(`تم تغيير كلمة سر ${userName} ✓`);
      } else {
        onShowToast(res.data?.error || 'تعذر تغيير كلمة السر');
      }
    } finally {
      setResetPwBusy(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* Shared Family Households Section */}
      <div className="q-card q-card-tight" style={{ background: 'var(--bg)', display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: '0.88rem' }}>
          <Home size={15} color="var(--emerald)" />
          <span>ربط العائلة (مطبخ ووجبات ومخزون مشترك)</span>
        </div>
        <p className="q-quiet" style={{ lineHeight: 1.55 }}>
          الحسابات المربوطة في نفس العائلة بتشارك نفس <strong>الوجبات اليومية، قائمة المشتريات، ورصيد المطبخ</strong> — وكل فرد بيشوف كميته وسعراته وتدريبه الخاص بيه.
        </p>

        {households.length > 0 && (
          <div className="q-list">
            {households.map((h) => {
              const members = users.filter((u) => u.householdId === h.id);
              return (
                <div key={h.id} className="q-list-row" style={{ gap: 8 }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.86rem' }}>{h.name}</div>
                    <div className="q-quiet" style={{ fontSize: '0.75rem' }}>
                      {members.length > 0
                        ? `الأعضاء (${members.length}): ${members.map((m) => m.name).join(' · ')}`
                        : 'لا يوجد أعضاء مربوطين بعد'}
                    </div>
                  </div>
                  <button
                    type="button"
                    className={`q-btn q-btn-sm ${confirmDeleteKey === `fam:${h.id}` ? 'q-btn-primary' : 'q-btn-ghost'}`}
                    style={
                      confirmDeleteKey === `fam:${h.id}`
                        ? { background: 'var(--red)', color: '#fff' }
                        : { color: 'var(--red)' }
                    }
                    aria-label={`فك ربط ${h.name}`}
                    onClick={() => handleDeleteFamily(h.id, h.name)}
                  >
                    <Trash2 size={14} />
                    {confirmDeleteKey === `fam:${h.id}` && <span>تأكيد؟</span>}
                  </button>
                </div>
              );
            })}
          </div>
        )}

        <form onSubmit={handleCreateFamily} style={{ display: 'flex', gap: 8 }}>
          <input
            type="text"
            className="q-input"
            style={{ flex: 1 }}
            placeholder="اسم العائلة (مثلاً: عيلة البيت)"
            value={familyName}
            onChange={(e) => setFamilyName(e.target.value)}
            required
          />
          <button type="submit" className="q-btn q-btn-emerald q-btn-sm" disabled={busyFamily}>
            <Plus size={13} /> {busyFamily ? '...' : 'إنشاء وربط'}
          </button>
        </form>
      </div>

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
      </div>

      {/* Invite / Create User Form */}
      <form
        className="q-card q-card-tight"
        style={{ background: 'var(--bg)', display: 'flex', flexDirection: 'column', gap: 10 }}
        onSubmit={handleCreateUser}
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
        <select className="q-input" value={planId} onChange={(e) => setPlanId(e.target.value)}>
          {PLAN_LIST.map((p) => (
            <option key={p.id} value={p.id}>
              {p.label}
            </option>
          ))}
        </select>
        {households.length > 0 && (
          <select
            className="q-input"
            value={userHouseholdId}
            onChange={(e) => setUserHouseholdId(e.target.value)}
          >
            <option value="">حساب مستقل (بدون ربط عائلي)</option>
            {households.map((h) => (
              <option key={h.id} value={h.id}>
                ربط مع عائلة: {h.name}
              </option>
            ))}
          </select>
        )}

        <button type="submit" className="q-btn q-btn-primary q-btn-full" disabled={busy}>
          {busy ? 'جاري الإنشاء...' : 'إنشاء الحساب وربط الخطة'}
        </button>
      </form>

      {/* Invited Users List with Plan & Family Assignment */}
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
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    <button
                      type="button"
                      className="q-btn q-btn-ghost q-btn-sm"
                      aria-label={`تغيير كلمة سر ${u.name}`}
                      onClick={() => {
                        setResetPwUserId((cur) => (cur === u.id ? null : u.id));
                        setResetPwValue('');
                      }}
                    >
                      <KeyRound size={14} />
                    </button>
                    {u.id !== currentUser?.id && (
                      <button
                        type="button"
                        className={`q-btn q-btn-sm ${confirmDeleteKey === `usr:${u.id}` ? 'q-btn-primary' : 'q-btn-ghost'}`}
                        style={
                          confirmDeleteKey === `usr:${u.id}`
                            ? { background: 'var(--red)', color: '#fff' }
                            : { color: 'var(--red)' }
                        }
                        aria-label={`حذف ${u.name}`}
                        onClick={() => handleDelete(u.id, u.name)}
                      >
                        <Trash2 size={14} />
                        {confirmDeleteKey === `usr:${u.id}` && <span>تأكيد؟</span>}
                      </button>
                    )}
                  </div>
                </div>

                {resetPwUserId === u.id && (
                  <form
                    onSubmit={(e) => handleResetUserPassword(e, u.id, u.name)}
                    style={{ display: 'flex', gap: 6, alignItems: 'center' }}
                  >
                    <input
                      type="password"
                      dir="ltr"
                      minLength={6}
                      required
                      className="q-input"
                      style={{ flex: 1, padding: '7px 10px', fontSize: '0.8rem' }}
                      placeholder="كلمة سر جديدة (٦ حروف+)"
                      value={resetPwValue}
                      onChange={(e) => setResetPwValue(e.target.value)}
                    />
                    <button type="submit" className="q-btn q-btn-primary q-btn-sm" disabled={resetPwBusy}>
                      {resetPwBusy ? '...' : 'حفظ'}
                    </button>
                  </form>
                )}

                <div className={households.length > 0 ? 'q-grid-2' : ''}>
                  <select
                    className="q-input"
                    style={{ padding: '7px 10px', fontSize: '0.78rem' }}
                    value={u.planId}
                    onChange={(e) => handlePlanChange(u.id, e.target.value)}
                  >
                    {PLAN_LIST.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.shortLabel}
                      </option>
                    ))}
                  </select>

                  {households.length > 0 && (
                    <select
                      className="q-input"
                      style={{ padding: '7px 10px', fontSize: '0.78rem' }}
                      value={u.householdId || ''}
                      onChange={(e) => handleHouseholdAssign(u.id, e.target.value)}
                    >
                      <option value="">مستقل (بدون عائلة)</option>
                      {households.map((h) => (
                        <option key={h.id} value={h.id}>
                          عائلة: {h.name}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
