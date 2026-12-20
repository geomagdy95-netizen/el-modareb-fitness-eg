import React, { useRef, useState } from 'react';
import {
  Clock,
  Download,
  KeyRound,
  LogOut,
  Moon,
  ShieldAlert,
  Sun,
  Upload,
  X,
} from 'lucide-react';
import { usePlan } from '../data/plansRegistry';
import { exportStateAsJson, getTrafficLight } from '../utils/storage';
import { changePassword } from '../utils/api';
import ExerciseIllustration from './ExerciseIllustration';
import AdminUsersPanel from './AdminUsersPanel';
import DeviceSyncPanel from './DeviceSyncPanel';

export default function CoachSheet({
  open,
  initialSection = 'back',
  state,
  currentUser,
  previewPlanId,
  onChangePreviewPlan,
  onHouseholdChanged,
  onMergeDeviceRecords,
  onReloadCloudState,
  onLogout,
  onClose,
  onToggleTheme,
  onToggleRamadan,
  onChangeWeek,
  onUpdateEquipment,
  onImportState,
  onStartTimer,
  onStartBackFlow,
  onShowToast,
}) {
  const { EMERGENCY_BACK_ROUTINE, USER_PROFILE } = usePlan();
  const [section, setSection] = useState(initialSection);
  const [testPain, setTestPain] = useState(2);
  const [dbMin, setDbMin] = useState(String(state.equipment.dbMinKg));
  const [dbMax, setDbMax] = useState(String(state.equipment.dbMaxKg));
  const [kbWeight, setKbWeight] = useState(String(state.equipment.kettlebellKg));
  const [pwOpen, setPwOpen] = useState(false);
  const [curPw, setCurPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [pwBusy, setPwBusy] = useState(false);
  const fileInputRef = useRef(null);

  React.useEffect(() => {
    if (open) setSection(initialSection);
  }, [open, initialSection]);

  React.useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const light = getTrafficLight(testPain);
  const kbVal = Math.max(4, Number(kbWeight) || 12);
  const clampDb = (val) => {
    const minV = Math.max(1, Number(dbMin) || 2);
    const maxV = Math.max(minV, Number(dbMax) || 15);
    return Math.min(maxV, Math.max(minV, Math.round(val)));
  };

  const startingWeights = [
    { name: 'السكوات الأمامي', val: `${Math.min(kbVal, clampDb(kbVal * 0.85))} كجم` },
    { name: 'الرفعة الرومانية', val: `${clampDb(kbVal * 0.6)} كجم / إيد` },
    { name: 'تجديف بيد واحدة', val: `${clampDb(kbVal * 0.65)}–${clampDb(kbVal * 0.8)} كجم` },
    { name: 'ضغط الصدر الأرضي', val: `${clampDb(kbVal * 0.5)} كجم / إيد` },
    { name: 'مشي الحقيبة', val: `${kbVal} كجم` },
    { name: 'دوران الكتف الخارجي', val: '١–٢ كجم فقط' },
  ];

  const handleSaveEquipment = (e) => {
    e.preventDefault();
    onUpdateEquipment({
      dbMinKg: Number(dbMin) || 2,
      dbMaxKg: Number(dbMax) || 15,
      kettlebellKg: Number(kbWeight) || 12,
    });
    onShowToast('تم حفظ أوزان معداتك ✓');
  };

  const handleImport = (ev) => {
    const file = ev.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!parsed || typeof parsed !== 'object' || !parsed.dailyLogs) {
          throw new Error('invalid');
        }
        onImportState(parsed);
        onShowToast('تم استرجاع نسختك الاحتياطية ✓');
      } catch {
        onShowToast('الملف غير صالح للاستيراد');
      }
    };
    reader.readAsText(file);
    ev.target.value = '';
  };

  return (
    <div
      className="q-sheet-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="المفاصل والإعدادات"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="q-sheet">
        <div className="q-section-head" style={{ marginBottom: 0 }}>
          <div>
            <h2 className="q-section-title" style={{ fontSize: '1.08rem' }}>
              المفاصل والإعدادات
            </h2>
            <p className="q-quiet">فكّ الضهر، الساعة والميزان، أوزانك وتفضيلات التطبيق</p>
          </div>
          <button type="button" className="q-icon-btn" aria-label="إغلاق" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <div className="q-segmented q-segmented-compact">
          <button
            type="button"
            className={`q-seg-btn ${section === 'back' ? 'active' : ''}`}
            onClick={() => setSection('back')}
          >
            فكّ الضهر
          </button>
          <button
            type="button"
            className={`q-seg-btn ${section === 'pain' ? 'active' : ''}`}
            onClick={() => setSection('pain')}
          >
            الألم
          </button>
          <button
            type="button"
            className={`q-seg-btn ${section === 'devices' ? 'active' : ''}`}
            onClick={() => setSection('devices')}
          >
            الأجهزة
          </button>
          <button
            type="button"
            className={`q-seg-btn ${section === 'settings' ? 'active' : ''}`}
            onClick={() => setSection('settings')}
          >
            الإعدادات
          </button>
          {currentUser?.role === 'admin' && (
            <button
              type="button"
              className={`q-seg-btn ${section === 'users' ? 'active' : ''}`}
              onClick={() => setSection('users')}
            >
              الحسابات
            </button>
          )}
        </div>

        {/* Section 1: 5-Min Back Release */}
        {section === 'back' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <button
              type="button"
              className="q-btn q-btn-primary q-btn-full"
              onClick={onStartBackFlow}
            >
              ابدأ جلسة فكّ الضهر خطوة بخطوة (٥ دقايق) ←
            </button>
            <div className="q-list">
            {EMERGENCY_BACK_ROUTINE.map((step, i) => (
              <div key={step.id} className="q-list-row" style={{ alignItems: 'flex-start' }}>
                <div style={{ display: 'flex', gap: 12, flex: 1 }}>
                  <div className="q-ex-thumb" style={{ width: 60, height: 60 }}>
                    <ExerciseIllustration type={step.illustration} compact />
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 700, fontSize: '0.88rem' }}>
                      {i + 1}. {step.nameAr}
                    </div>
                    <p className="q-quiet" style={{ marginTop: 3, lineHeight: 1.5 }}>
                      {step.cue}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  className="q-btn q-btn-subtle q-btn-sm"
                  onClick={() => {
                    onStartTimer(step.durationSec, step.nameAr);
                    onClose();
                  }}
                >
                  <Clock size={13} /> {step.durationSec} ث
                </button>
              </div>
            ))}
            </div>
          </div>
        )}

        {/* Section 2: Traffic-Light Pain Evaluator */}
        {section === 'pain' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.88rem', fontWeight: 700 }}>درجة الألم أو الشد</span>
              <span
                className={`q-pill ${
                  light.level === 'green'
                    ? 'q-pill-emerald'
                    : light.level === 'yellow'
                    ? 'q-pill-amber'
                    : 'q-pill-red'
                }`}
              >
                {light.label}
              </span>
            </div>

            <input
              type="range"
              min="0"
              max="10"
              className="q-slider"
              value={testPain}
              onChange={(e) => setTestPain(Number(e.target.value))}
            />

            <div className={light.level === 'red' ? 'q-note-warn' : 'q-note-line'}>
              {light.advice}
            </div>

            <div className="q-guide-box">
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: '0.86rem', color: 'var(--red)' }}>
                <ShieldAlert size={16} />{' '}
                {USER_PROFILE.planId === 'doha_postpartum'
                  ? 'إمتى تراجعي دكتور أو علاج طبيعي؟'
                  : 'إمتى تراجع دكتور أو علاج طبيعي؟'}
              </div>
              {USER_PROFILE.planId === 'doha_postpartum' ? (
                <ul className="q-steps">
                  <li>لو ظهر ألم حاد أو شد مفاجئ أو احمرار عند جرح الولادة القيصرية.</li>
                  <li>لو حسيتي بثقل أو ضغط لتحت في قاع الحوض أو تسريب أثناء أي تمرين.</li>
                  <li>لو ظهر بروز مخروطي في نص البطن (انفصال عضلي) أثناء الشد — خففي التمرين فوراً.</li>
                  <li>لو وجع مكان حقنة الظهر زاد أو نزل بتنميل في الرجلين.</li>
                </ul>
              ) : (
                <ul className="q-steps">
                  <li>لو ألم الكتف الشمال زاد بعد التمرين أو صحّاك بالليل.</li>
                  <li>لو فيه طقطقة مؤلمة أو ضعف مفاجئ في رفع الذراع.</li>
                  <li>لو شد الضهر بقى ألم حاد أو تنميل نازل في الرجل.</li>
                  <li>لو مفيش تحسن بعد ٣–٤ أسابيع من الالتزام الهادئ.</li>
                </ul>
              )}
            </div>
          </div>
        )}

        {/* Section 3: Settings, Equipment, Theme, Ramadan, Backup */}
        {section === 'settings' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="q-list">
              <div className="q-list-row">
                <div>
                  <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>مظهر التطبيق</div>
                  <div className="q-quiet">
                    {state.theme === 'dark' ? 'الوضع الداكن (Obsidian)' : 'الوضع الفاتح (Alabaster)'}
                  </div>
                </div>
                <button type="button" className="q-btn q-btn-subtle q-btn-sm" onClick={onToggleTheme}>
                  {state.theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
                  {state.theme === 'dark' ? 'تبديل للفاتح' : 'تبديل للداكن'}
                </button>
              </div>

              <div className="q-list-row">
                <div>
                  <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>وضع رمضان 🌙</div>
                  <div className="q-quiet">يبدّل الوجبات لإفطار وسحور ويظبّط توقيت التمرين</div>
                </div>
                <button
                  type="button"
                  className={`q-btn q-btn-sm ${state.ramadanMode ? 'q-btn-emerald' : 'q-btn-subtle'}`}
                  onClick={onToggleRamadan}
                >
                  {state.ramadanMode ? 'مفعّل' : 'تفعيل'}
                </button>
              </div>

              <div className="q-list-row">
                <div>
                  <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>الأسبوع الحالي في الخطة</div>
                  <div className="q-quiet">يحدد المرحلة وهدف الخطوات تلقائياً</div>
                </div>
                <select
                  aria-label="الأسبوع الحالي"
                  className="q-input"
                  style={{ width: 120 }}
                  value={state.currentWeek}
                  onChange={(e) => onChangeWeek(Number(e.target.value))}
                >
                  {Array.from({ length: USER_PROFILE.totalWeeks }).map((_, idx) => (
                    <option key={idx + 1} value={idx + 1}>
                      أسبوع {idx + 1}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Equipment Setup */}
            <form onSubmit={handleSaveEquipment} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ fontWeight: 700, fontSize: '0.88rem' }}>أوزان معداتك في البيت</div>
              <div className={USER_PROFILE.hasKettlebell ? 'q-grid-3' : 'q-grid-2'}>
                <div>
                  <label className="q-quiet" style={{ display: 'block', marginBottom: 4 }}>أخف دامبل</label>
                  <input type="number" min="1" max="50" className="q-input" value={dbMin} onChange={(e) => setDbMin(e.target.value)} />
                </div>
                <div>
                  <label className="q-quiet" style={{ display: 'block', marginBottom: 4 }}>أثقل دامبل</label>
                  <input type="number" min="2" max="60" className="q-input" value={dbMax} onChange={(e) => setDbMax(e.target.value)} />
                </div>
                {USER_PROFILE.hasKettlebell && (
                  <div>
                    <label className="q-quiet" style={{ display: 'block', marginBottom: 4 }}>الكيتل بيل</label>
                    <input type="number" min="4" max="48" className="q-input" value={kbWeight} onChange={(e) => setKbWeight(e.target.value)} />
                  </div>
                )}
              </div>
              <button type="submit" className="q-btn q-btn-primary q-btn-sm" style={{ alignSelf: 'flex-start' }}>
                حفظ وتحديث التوصيات
              </button>

              {USER_PROFILE.hasKettlebell && (
                <div className="q-guide-box" style={{ gap: 6 }}>
                  <div style={{ fontWeight: 700, fontSize: '0.8rem' }}>أوزان البداية المقترحة:</div>
                  {startingWeights.map((w, i) => (
                    <div key={i} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem' }}>
                      <span>{w.name}</span>
                      <strong style={{ color: 'var(--emerald)' }}>{w.val}</strong>
                    </div>
                  ))}
                </div>
              )}
            </form>

            {/* Account, Change Password & Logout */}
            {currentUser && onLogout && (
              <div
                className="q-card q-card-tight"
                style={{
                  background: 'var(--bg)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.88rem' }}>{currentUser.name}</div>
                    <div className="q-quiet" dir="ltr" style={{ textAlign: 'right' }}>
                      {currentUser.email}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      type="button"
                      className="q-btn q-btn-subtle q-btn-sm"
                      onClick={() => setPwOpen((v) => !v)}
                    >
                      <KeyRound size={13} /> كلمة السر
                    </button>
                    <button
                      type="button"
                      className="q-btn q-btn-subtle q-btn-sm"
                      style={{ color: 'var(--red)' }}
                      onClick={onLogout}
                    >
                      <LogOut size={14} /> خروج
                    </button>
                  </div>
                </div>

                {pwOpen && (
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      if (newPw.length < 6) {
                        onShowToast('كلمة السر الجديدة لازم تكون ٦ حروف على الأقل');
                        return;
                      }
                      setPwBusy(true);
                      try {
                        const res = await changePassword({ currentPassword: curPw, newPassword: newPw });
                        if (res.ok) {
                          setCurPw('');
                          setNewPw('');
                          setPwOpen(false);
                          onShowToast('تم تغيير كلمة السر بنجاح ✓');
                        } else {
                          onShowToast(res.data?.error || 'تعذر تغيير كلمة السر');
                        }
                      } catch {
                        onShowToast('محتاج إنترنت لتغيير كلمة السر');
                      } finally {
                        setPwBusy(false);
                      }
                    }}
                    style={{ display: 'flex', flexDirection: 'column', gap: 8, paddingTop: 4 }}
                  >
                    <input
                      type="password"
                      dir="ltr"
                      required
                      className="q-input"
                      placeholder="كلمة السر الحالية"
                      value={curPw}
                      onChange={(e) => setCurPw(e.target.value)}
                    />
                    <input
                      type="password"
                      dir="ltr"
                      minLength={6}
                      required
                      className="q-input"
                      placeholder="كلمة السر الجديدة (٦ حروف على الأقل)"
                      value={newPw}
                      onChange={(e) => setNewPw(e.target.value)}
                    />
                    <button type="submit" className="q-btn q-btn-primary q-btn-sm" disabled={pwBusy}>
                      {pwBusy ? 'جاري الحفظ...' : 'حفظ كلمة السر الجديدة'}
                    </button>
                  </form>
                )}
              </div>
            )}

            {/* Backup */}
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', paddingTop: 4 }}>
              <button
                type="button"
                className="q-btn q-btn-subtle q-btn-sm"
                onClick={() => {
                  exportStateAsJson(state);
                  onShowToast('تم تنزيل النسخة الاحتياطية ✓');
                }}
              >
                <Download size={14} /> تصدير نسخة (JSON)
              </button>
              <button
                type="button"
                className="q-btn q-btn-subtle q-btn-sm"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload size={14} /> استيراد نسخة
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json"
                style={{ display: 'none' }}
                onChange={handleImport}
              />
            </div>

            <p className="q-quiet" style={{ fontSize: '0.73rem', paddingTop: 4 }}>
              حركات التمارين المتحركة من مكتبة{' '}
              <a
                href="https://github.com/JahelCuadrado/ExerciseGymGifsDB"
                target="_blank"
                rel="noopener noreferrer"
              >
                ExerciseGymGifsDB
              </a>{' '}
              و{' '}
              <a href="https://repdb.co" target="_blank" rel="noopener noreferrer">
                RepDB
              </a>
            </p>
          </div>
        )}

        {/* Section 3b: Watch & Smart Scale Sync */}
        {section === 'devices' && (
          <DeviceSyncPanel
            onMergeRecords={onMergeDeviceRecords}
            onReloadCloudState={onReloadCloudState}
            onShowToast={onShowToast}
          />
        )}

        {/* Section 4: Admin Invite & Family Management */}
        {section === 'users' && currentUser?.role === 'admin' && (
          <AdminUsersPanel
            currentUser={currentUser}
            currentState={state}
            previewPlanId={previewPlanId}
            onChangePreviewPlan={onChangePreviewPlan}
            onHouseholdChanged={onHouseholdChanged}
            onShowToast={onShowToast}
          />
        )}
      </div>
    </div>
  );
}
