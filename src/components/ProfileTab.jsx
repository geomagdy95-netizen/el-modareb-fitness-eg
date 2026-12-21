import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  ChevronLeft,
  Clock,
  Download,
  Dumbbell,
  Home,
  KeyRound,
  LineChart,
  LogOut,
  Moon,
  ShieldAlert,
  ShoppingCart,
  SlidersHorizontal,
  Sun,
  Upload,
  Users,
  Watch,
} from 'lucide-react';
import { usePlan } from '../data/plansRegistry';
import { getLibraryForPlan } from '../data/exerciseLibrary';
import { EGYPTIAN_RECIPES } from '../data/egyptianRecipes';
import {
  calculateStreak,
  exportStateAsJson,
  getLatestWeightStats,
  getPhaseFromWeek,
  getTrafficLight,
} from '../utils/storage';
import { changePassword } from '../utils/api';
import ProgressTab from './ProgressTab';
import ExerciseIllustration from './ExerciseIllustration';
import ExerciseLibraryPanel from './ExerciseLibraryPanel';
import RecipeLibraryPanel from './RecipeLibraryPanel';
import ShoppingPantryPanel from './ShoppingPantryPanel';
import DeviceSyncPanel from './DeviceSyncPanel';
import AdminUsersPanel from './AdminUsersPanel';

const SUBVIEW_TITLES = {
  exercises: 'مكتبة التمارين',
  recipes: 'مكتبة الوصفات',
  shopping: 'المشتريات والمطبخ',
  progress: 'التقدّم والقياسات',
  joints: 'المفاصل وفكّ الضهر',
  devices: 'الساعة والميزان',
  settings: 'إعدادات الخطة والمعدات',
  users: 'إدارة الحسابات والعيلة',
};

function buildWeekDateKeys() {
  const keys = [];
  const base = new Date();
  for (let offset = -1; offset <= 5; offset++) {
    const dt = new Date(base);
    dt.setDate(base.getDate() + offset);
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const d = String(dt.getDate()).padStart(2, '0');
    keys.push(`${y}-${m}-${d}`);
  }
  return keys;
}

function HubMenuRow({ icon: Icon, iconTone = 'subtle', title, subtitle, badge, onClick, danger = false }) {
  return (
    <button
      type="button"
      className="q-hub-row"
      onClick={onClick}
    >
      <div className={`q-hub-icon ${iconTone}`}>
        <Icon size={17} />
      </div>
      <div style={{ flex: 1, minWidth: 0, textAlign: 'right' }}>
        <div style={{ fontWeight: 600, fontSize: '0.92rem', color: danger ? 'var(--red)' : 'var(--ink)' }}>
          {title}
        </div>
        {subtitle && (
          <div className="q-quiet" style={{ fontSize: '0.76rem', marginTop: 1 }}>
            {subtitle}
          </div>
        )}
      </div>
      {badge && (
        <span className="q-pill q-pill-emerald" style={{ flexShrink: 0 }}>
          {badge}
        </span>
      )}
      {!danger && <ChevronLeft size={16} color="var(--quiet)" style={{ flexShrink: 0 }} />}
    </button>
  );
}

/**
 * Native Mobile "حسابي" (Account & Hub) Screen —
 * Organizes Libraries & Shopping (Exercises, Recipes, Shopping/Pantry),
 * Progress, Joints & Back Care, Watch/Scale Sync, Plan Settings,
 * Admin/Family Management, Password, and Logout cleanly like top native apps.
 */
export default function ProfileTab({
  subView = 'hub',
  onChangeSubView,
  state,
  currentUser,
  household,
  familySize = 1,
  sharedMealsByDate = null,
  syncStatus = 'synced',
  previewPlanId,
  onChangePreviewPlan,
  onHouseholdChanged,
  onUpdateDayLog,
  onUpdatePantry,
  onUpdateShoppingList,
  onUpdateShoppingExtras,
  onPurchaseItems,
  onAddMissingToShopping,
  onToggleMealDeduct,
  onMergeDeviceRecords,
  onReloadCloudState,
  onAddBodyEntry,
  onDeleteBodyEntry,
  onToggleTheme,
  onToggleRamadan,
  onChangeWeek,
  onUpdateEquipment,
  onImportState,
  onStartTimer,
  onStartBackFlow,
  onLogout,
  onShowToast,
}) {
  const { EMERGENCY_BACK_ROUTINE, USER_PROFILE } = usePlan();
  const planId = USER_PROFILE?.planId || 'male_main';
  const exerciseLibCount = getLibraryForPlan(planId).length;
  const weekDateKeys = useMemo(() => buildWeekDateKeys(), []);
  const shoppingCount =
    Object.values(state.shoppingList || {}).filter((v) => Number(v) > 0).length +
    (Array.isArray(state.customShopping) ? state.customShopping.length : 0);

  const [jointsTab, setJointsTab] = useState('back'); // 'back' | 'pain'
  const [testPain, setTestPain] = useState(2);

  // Equipment form state
  const [dbMin, setDbMin] = useState(String(state.equipment.dbMinKg));
  const [dbMax, setDbMax] = useState(String(state.equipment.dbMaxKg));
  const [kbWeight, setKbWeight] = useState(String(state.equipment.kettlebellKg));
  const fileInputRef = useRef(null);

  // Inline password change state
  const [pwOpen, setPwOpen] = useState(false);
  const [curPw, setCurPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [pwBusy, setPwBusy] = useState(false);

  useEffect(() => {
    setDbMin(String(state.equipment.dbMinKg));
    setDbMax(String(state.equipment.dbMaxKg));
    setKbWeight(String(state.equipment.kettlebellKg));
  }, [state.equipment.dbMinKg, state.equipment.dbMaxKg, state.equipment.kettlebellKg]);

  const weightStats = getLatestWeightStats(state.bodyEntries, USER_PROFILE.startWeightKg);
  const streak = calculateStreak(state.dailyLogs);
  const phaseNum = getPhaseFromWeek(state.currentWeek);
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

  const goTo = (view) => {
    onChangeSubView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const initialChar = (currentUser?.name || 'ق').trim().charAt(0);

  // === SUB-PAGE WRAPPER WITH NATIVE BACK BAR ===
  if (subView !== 'hub') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div className="q-subpage-bar">
          <button
            type="button"
            className="q-back-btn"
            onClick={() => goTo('hub')}
          >
            <ArrowRight size={16} />
            <span>حسابي</span>
          </button>
          <h2 className="q-section-title" style={{ fontSize: '1.02rem' }}>
            {SUBVIEW_TITLES[subView] || 'حسابي'}
          </h2>
          <span style={{ width: 64 }} aria-hidden="true" />
        </div>

        {/* Sub-page: Exercise Library */}
        {subView === 'exercises' && (
          <ExerciseLibraryPanel
            planId={planId}
            currentWeek={state.currentWeek}
            onStartTimer={onStartTimer}
          />
        )}

        {/* Sub-page: Recipe Library */}
        {subView === 'recipes' && (
          <RecipeLibraryPanel
            state={state}
            planId={planId}
            household={household}
            familySize={familySize}
            onUpdateDayLog={onUpdateDayLog}
            onToggleMealDeduct={onToggleMealDeduct}
            onAddMissingToShopping={onAddMissingToShopping}
            onShowToast={onShowToast}
          />
        )}

        {/* Sub-page: Shopping List & Kitchen Pantry */}
        {subView === 'shopping' && (
          <ShoppingPantryPanel
            state={state}
            planId={planId}
            household={household}
            familySize={familySize}
            sharedMealsByDate={sharedMealsByDate}
            weekDateKeys={weekDateKeys}
            onUpdatePantry={onUpdatePantry}
            onUpdateShoppingList={onUpdateShoppingList}
            onUpdateShoppingExtras={onUpdateShoppingExtras}
            onPurchaseItems={onPurchaseItems}
            onShowToast={onShowToast}
          />
        )}

        {/* Sub-page 1: Full Progress & Measurements */}
        {subView === 'progress' && (
          <ProgressTab
            state={state}
            onAddBodyEntry={onAddBodyEntry}
            onDeleteBodyEntry={onDeleteBodyEntry}
            onOpenSettings={() => goTo('settings')}
            onOpenDevices={() => goTo('devices')}
            onShowToast={onShowToast}
          />
        )}

        {/* Sub-page 2: Joints & 5-Min Back Release */}
        {subView === 'joints' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="q-segmented">
              <button
                type="button"
                className={`q-seg-btn ${jointsTab === 'back' ? 'active' : ''}`}
                onClick={() => setJointsTab('back')}
              >
                فكّ الضهر (٥ دقايق)
              </button>
              <button
                type="button"
                className={`q-seg-btn ${jointsTab === 'pain' ? 'active' : ''}`}
                onClick={() => setJointsTab('pain')}
              >
                مؤشر الألم والأمان
              </button>
            </div>

            {jointsTab === 'back' && (
              <section className="q-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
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
                        onClick={() => onStartTimer(step.durationSec, step.nameAr)}
                      >
                        <Clock size={13} /> {step.durationSec} ث
                      </button>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {jointsTab === 'pain' && (
              <section className="q-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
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
              </section>
            )}
          </div>
        )}

        {/* Sub-page 3: Watch & Smart Scale Sync */}
        {subView === 'devices' && (
          <section className="q-card">
            <DeviceSyncPanel
              onMergeRecords={onMergeDeviceRecords}
              onReloadCloudState={onReloadCloudState}
              onShowToast={onShowToast}
            />
          </section>
        )}

        {/* Sub-page 4: Plan Preferences, Equipment & Backup */}
        {subView === 'settings' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <section className="q-card">
              <div className="q-list">
                <div className="q-list-row">
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>الأسبوع الحالي في الخطة</div>
                    <div className="q-quiet">يحدد المرحلة وهدف الخطوات تلقائياً</div>
                  </div>
                  <select
                    aria-label="الأسبوع الحالي"
                    className="q-input"
                    style={{ width: 124 }}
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
                    {state.ramadanMode ? 'مفعّل ✓' : 'تفعيل'}
                  </button>
                </div>

                <div className="q-list-row">
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>مظهر التطبيق</div>
                    <div className="q-quiet">
                      {state.theme === 'dark' ? 'الوضع الداكن (Obsidian)' : 'الوضع الفاتح (Alabaster)'}
                    </div>
                  </div>
                  <button type="button" className="q-btn q-btn-subtle q-btn-sm" onClick={onToggleTheme}>
                    {state.theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
                    {state.theme === 'dark' ? 'فاتح' : 'داكن'}
                  </button>
                </div>
              </div>
            </section>

            {/* Equipment Setup */}
            <section className="q-card">
              <form onSubmit={handleSaveEquipment} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <h3 className="q-section-title">أوزان معداتك في البيت</h3>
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
            </section>

            {/* Backup & Credits */}
            <section className="q-card q-card-tight" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <h3 className="q-section-title">النسخ الاحتياطي</h3>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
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
              <p className="q-quiet" style={{ fontSize: '0.73rem' }}>
                حركات التمارين المتحركة من مكتبة{' '}
                <a href="https://github.com/JahelCuadrado/ExerciseGymGifsDB" target="_blank" rel="noopener noreferrer">
                  ExerciseGymGifsDB
                </a>{' '}
                و{' '}
                <a href="https://repdb.co" target="_blank" rel="noopener noreferrer">
                  RepDB
                </a>
              </p>
            </section>
          </div>
        )}

        {/* Sub-page 5: Admin Users & Family Linking */}
        {subView === 'users' && currentUser?.role === 'admin' && (
          <section className="q-card">
            <AdminUsersPanel
              currentUser={currentUser}
              currentState={state}
              previewPlanId={previewPlanId}
              onChangePreviewPlan={onChangePreviewPlan}
              onHouseholdChanged={onHouseholdChanged}
              onShowToast={onShowToast}
            />
          </section>
        )}
      </div>
    );
  }

  // === ROOT NATIVE HUB VIEW ===
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Clean Profile Identity Hero + Hairline 3-Stat Strip */}
      <section className="q-card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div className="q-avatar-circle" aria-hidden="true">
            {initialChar}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <h1 className="q-page-title" style={{ fontSize: '1.22rem' }}>
                {currentUser?.name}
              </h1>
              <span className={`q-sync-pill ${syncStatus}`}>
                <span className="q-sync-dot" />
                {syncStatus === 'offline' ? 'أوفلاين' : syncStatus === 'saving' ? 'حفظ...' : 'متزامن'}
              </span>
            </div>
            <p className="q-quiet" dir="ltr" style={{ textAlign: 'right', fontSize: '0.78rem', marginTop: 2 }}>
              {currentUser?.email}
            </p>
            {household && (
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: '0.75rem', color: 'var(--emerald)', fontWeight: 600, marginTop: 4 }}>
                <Home size={12} />
                <span>{household.name}</span>
              </div>
            )}
          </div>
        </div>

        {/* Hairline 3-Metric Summary Strip */}
        <div className="q-profile-stats">
          <button type="button" className="q-profile-stat" onClick={() => goTo('progress')}>
            <span className="q-quiet">متوسط الوزن</span>
            <strong className="num">{weightStats.weeklyAvg} كجم</strong>
          </button>
          <div className="q-profile-stat">
            <span className="q-quiet">السلسلة</span>
            <strong className="num">{streak} يوم</strong>
          </div>
          <button type="button" className="q-profile-stat" onClick={() => goTo('settings')}>
            <span className="q-quiet">المرحلة</span>
            <strong className="num">أسبوع {state.currentWeek} · م{phaseNum}</strong>
          </button>
        </div>
      </section>

      {/* Group 1: Libraries & Shopping */}
      <div className="q-hub-group">
        <div className="q-hub-group-label">المكتبات والمشتريات</div>
        <section className="q-card q-hub-card">
          <HubMenuRow
            icon={Dumbbell}
            iconTone="emerald"
            title="مكتبة التمارين"
            subtitle="تمارين مخصصة لحالتك ومرتبة علمياً حسب المرحلة"
            badge={`${exerciseLibCount} تمرين`}
            onClick={() => goTo('exercises')}
          />
          <HubMenuRow
            icon={BookOpen}
            iconTone="subtle"
            title="مكتبة الوصفات"
            subtitle="أكلات مصرية صحية بالصور والكميات والتبديلات الذكية"
            badge={`${EGYPTIAN_RECIPES.length} وصفة`}
            onClick={() => goTo('recipes')}
          />
          <HubMenuRow
            icon={ShoppingCart}
            iconTone="subtle"
            title="المشتريات والمطبخ"
            subtitle="قائمة الطلبات، رصيد المطبخ، وحساب النواقص تلقائياً"
            badge={shoppingCount > 0 ? `${shoppingCount} عنصر` : undefined}
            onClick={() => goTo('shopping')}
          />
        </section>
      </div>

      {/* Group 2: Tracking & Health */}
      <div className="q-hub-group">
        <div className="q-hub-group-label">المتابعة والصحة</div>
        <section className="q-card q-hub-card">
          <HubMenuRow
            icon={LineChart}
            iconTone="emerald"
            title="التقدّم والقياسات"
            subtitle="الوزن، الوسط، الدهون، الأرقام القياسية، وحاسبة السعرات"
            badge={`${weightStats.weeklyAvg} كجم`}
            onClick={() => goTo('progress')}
          />
          <HubMenuRow
            icon={ShieldAlert}
            iconTone="subtle"
            title="المفاصل وفكّ الضهر"
            subtitle="روتين ٥ دقايق، مؤشر الألم، وعلامات الأمان"
            onClick={() => goTo('joints')}
          />
          <HubMenuRow
            icon={Watch}
            iconTone="subtle"
            title="الساعة والميزان"
            subtitle="ربط ساعة هواوي والميزان الذكي بالبلوتوث والمزامنة"
            onClick={() => goTo('devices')}
          />
        </section>
      </div>

      {/* Group 2: Plan & Preferences */}
      <div className="q-hub-group">
        <div className="q-hub-group-label">الخطة والتطبيق</div>
        <section className="q-card q-hub-card">
          <HubMenuRow
            icon={SlidersHorizontal}
            iconTone="subtle"
            title="إعدادات الخطة والمعدات"
            subtitle={`أسبوع ${state.currentWeek} · الدامبلز · وضع رمضان · النسخ الاحتياطي`}
            onClick={() => goTo('settings')}
          />
          {currentUser?.role === 'admin' && (
            <HubMenuRow
              icon={Users}
              iconTone="emerald"
              title="إدارة الحسابات والعيلة"
              subtitle="إضافة أشخاص، ربط المطبخ المشترك، ومعاينة الخطط"
              badge="مدير"
              onClick={() => goTo('users')}
            />
          )}
        </section>
      </div>

      {/* Group 3: Account & Security */}
      <div className="q-hub-group">
        <div className="q-hub-group-label">الحساب والأمان</div>
        <section className="q-card q-hub-card">
          {/* Quick Inline Theme Switcher */}
          <div className="q-hub-row" style={{ cursor: 'default' }}>
            <div className="q-hub-icon subtle">
              {state.theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
            </div>
            <div style={{ flex: 1, minWidth: 0, textAlign: 'right' }}>
              <div style={{ fontWeight: 600, fontSize: '0.92rem' }}>مظهر التطبيق</div>
              <div className="q-quiet" style={{ fontSize: '0.76rem' }}>
                {state.theme === 'dark' ? 'الوضع الداكن المريح للعين' : 'الوضع الفاتح الهادئ'}
              </div>
            </div>
            <button type="button" className="q-btn q-btn-subtle q-btn-sm" onClick={onToggleTheme}>
              {state.theme === 'dark' ? 'فاتح' : 'داكن'}
            </button>
          </div>

          {/* Inline Self-Service Change Password */}
          <div style={{ borderBottom: '1px solid var(--hairline)' }}>
            <HubMenuRow
              icon={KeyRound}
              iconTone="subtle"
              title="تغيير كلمة السر"
              subtitle="تحديث كلمة مرور حسابك الشخصي"
              onClick={() => setPwOpen((v) => !v)}
            />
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
                style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: '0 16px 14px' }}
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

          {/* Logout */}
          <HubMenuRow
            icon={LogOut}
            iconTone="danger"
            title="تسجيل الخروج"
            danger
            onClick={onLogout}
          />
        </section>
      </div>
    </div>
  );
}
