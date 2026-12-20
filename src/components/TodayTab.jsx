import React from 'react';
import {
  ArrowLeft,
  Check,
  ListTodo,
  Minus,
  Plus,
  ShieldAlert,
  Sparkles,
  Utensils,
  Watch,
  X,
} from 'lucide-react';
import { usePlan } from '../data/plansRegistry';
import { computeDayNutrition } from '../data/egyptianRecipes';
import {
  calculateStreak,
  getDailyLog,
  getLatestWeightStats,
  getPhaseFromWeek,
  getSuggestedDayNumber,
  getWeeklyWorkoutsCount,
} from '../utils/storage';

function DailyProgressRing({ done, total = 4 }) {
  const radius = 26;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (done / total) * circumference;

  return (
    <div style={{ position: 'relative', width: 64, height: 64, flexShrink: 0, display: 'grid', placeItems: 'center' }}>
      <svg width="64" height="64" viewBox="0 0 64 64" style={{ transform: 'rotate(-90deg)' }}>
        <circle cx="32" cy="32" r={radius} fill="none" stroke="var(--subtle)" strokeWidth="5" />
        <circle
          cx="32"
          cy="32"
          r={radius}
          fill="none"
          stroke="var(--emerald)"
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 0.35s ease' }}
        />
      </svg>
      <span className="num" style={{ position: 'absolute', fontSize: '0.82rem', fontWeight: 700 }}>
        {done}/{total}
      </span>
    </div>
  );
}

function JointMiniSelector({ label, value, onChange }) {
  const state = value === null || value === undefined ? null : value <= 2 ? 'ok' : value === 3 ? 'mild' : 'high';
  return (
    <div className="q-list-row" style={{ flexWrap: 'wrap' }}>
      <span style={{ fontSize: '0.86rem', fontWeight: 600 }}>{label}</span>
      <div style={{ display: 'flex', gap: 5 }}>
        <button
          type="button"
          className={`q-pill ${state === 'ok' ? 'q-pill-emerald' : 'q-pill-subtle'}`}
          onClick={() => onChange(1)}
        >
          مرتاح
        </button>
        <button
          type="button"
          className={`q-pill ${state === 'mild' ? 'q-pill-amber' : 'q-pill-subtle'}`}
          onClick={() => onChange(3)}
        >
          خفيف
        </button>
        <button
          type="button"
          className={`q-pill ${state === 'high' ? 'q-pill-red' : 'q-pill-subtle'}`}
          onClick={() => onChange(5)}
        >
          شدّاد
        </button>
      </div>
    </div>
  );
}

export default function TodayTab({
  state,
  pendingTodosCount = 0,
  onDismissOnboarding,
  onUpdateDaily,
  onGoToWorkoutDay,
  onStartWorkoutFlow,
  onStartBackFlow,
  onStartMorningCheckin,
  onOpenDevices,
  onNavigate,
  onShowToast,
}) {
  const { DAILY_COACH_TIPS, EGYPTIAN_MEALS, PHASES, USER_PROFILE, WORKOUT_DAYS } = usePlan();
  const todayLog = getDailyLog(state);
  const phaseId = getPhaseFromWeek(state.currentWeek);
  const phase = PHASES.find((p) => p.id === phaseId) || PHASES[0];
  const suggestedDayNum = getSuggestedDayNumber();
  const todayWorkout =
    WORKOUT_DAYS.find((d) => d.dayNumber === suggestedDayNum) || WORKOUT_DAYS[0];

  const streak = calculateStreak(state.dailyLogs);
  const weeklyDone = getWeeklyWorkoutsCount(state.dailyLogs);
  const weightStats = getLatestWeightStats(state.bodyEntries, USER_PROFILE.startWeightKg);

  const activeMealSlots = state.ramadanMode ? EGYPTIAN_MEALS.ramadan : EGYPTIAN_MEALS.normal;
  const nutritionTotals = computeDayNutrition(
    todayLog,
    USER_PROFILE.planId || 'male_main',
    state.ramadanMode,
    activeMealSlots
  );
  const todayKcal = nutritionTotals.kcal;
  const todayProtein = nutritionTotals.protein;

  const waterTargetLiters = Number(USER_PROFILE.dailyWaterLiters) || 2.5;
  const waterLiters = (todayLog.waterMl || 0) / 1000;
  const waterDone = waterLiters >= waterTargetLiters;
  const stepsDone = (todayLog.steps || 0) >= phase.stepsTarget;
  const proteinDone = todayProtein >= USER_PROFILE.dailyProteinMin;

  const habitsDone = [todayLog.workoutDone, proteinDone, waterDone, stepsDone].filter(Boolean).length;
  const coachTip =
    DAILY_COACH_TIPS[(new Date().getDate() + state.currentWeek) % DAILY_COACH_TIPS.length];

  const hasRedJoint =
    Number(todayLog.shoulderPain ?? 0) >= 4 || Number(todayLog.backTightness ?? 0) >= 4;

  const totalCompletedWorkouts = Object.values(state.dailyLogs || {}).filter((l) => l?.workoutDone).length;
  const hasAnySelectedMeal = Object.keys(todayLog.selectedRecipes || {}).length > 0;
  const showWelcomeCard =
    !state.onboardingDismissed && totalCompletedWorkouts === 0 && !hasAnySelectedMeal;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* First-Day Quick Start Card (auto-hides once user starts or dismisses) */}
      {showWelcomeCard && (
        <section
          className="q-card q-card-tight"
          style={{
            background: 'var(--emerald-soft)',
            borderColor: 'var(--emerald-border)',
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: '0.92rem' }}>
              <Sparkles size={15} color="var(--emerald)" />
              <span>أول يوم ليك في قَوَام — ابدأ بـ ٣ خطوات</span>
            </div>
            {onDismissOnboarding && (
              <button
                type="button"
                className="q-icon-btn"
                style={{ width: 26, height: 26 }}
                aria-label="إخفاء بطاقة البداية"
                onClick={onDismissOnboarding}
              >
                <X size={13} />
              </button>
            )}
          </div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="q-btn q-btn-subtle q-btn-sm"
              style={{ flex: '1 1 110px' }}
              onClick={() => onNavigate('nutrition')}
            >
              <Utensils size={13} /> ١. خطّط وجباتك
            </button>
            <button
              type="button"
              className="q-btn q-btn-primary q-btn-sm"
              style={{ flex: '1 1 110px' }}
              onClick={() => onStartWorkoutFlow(todayWorkout.dayNumber)}
            >
              ٢. ابدأ أول تمرينة
            </button>
            {onOpenDevices && (
              <button
                type="button"
                className="q-btn q-btn-subtle q-btn-sm"
                style={{ flex: '1 1 110px' }}
                onClick={onOpenDevices}
              >
                <Watch size={13} /> ٣. اربط ساعتك
              </button>
            )}
          </div>
        </section>
      )}

      {/* Main Minimal Focus Card — One Tap Starts Full Guided Flow */}
      <section className="q-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
          <div style={{ minWidth: 0 }}>
            <p className="q-quiet" style={{ marginBottom: 4 }}>
              الأسبوع {state.currentWeek} من ٢٦ · {todayWorkout.egyptDay} · {todayWorkout.durationByPhase[phaseId]}
            </p>
            <h1 className="q-page-title">{todayWorkout.title}</h1>
            <p className="q-quiet" style={{ marginTop: 4 }}>
              سلسلة <strong className="num">{streak}</strong> يوم ({weeklyDone} من ٧) · متوسط الوزن{' '}
              <strong className="num">{weightStats.weeklyAvg} كجم</strong>
            </p>
          </div>
          <DailyProgressRing done={habitsDone} total={4} />
        </div>

        <button
          type="button"
          className="q-btn q-btn-primary q-btn-full"
          onClick={() => onStartWorkoutFlow(todayWorkout.dayNumber)}
        >
          <span>{todayLog.workoutDone ? 'إعادة تمرينة النهاردة خطوة بخطوة' : 'ابدأ تمرينة النهاردة خطوة بخطوة'}</span>
          <ArrowLeft size={17} />
        </button>

        {/* Quick Guided Micro-Flows Strip */}
        <div className="q-grid-3">
          <button
            type="button"
            className="q-btn q-btn-subtle q-btn-sm"
            style={{ whiteSpace: 'nowrap', paddingInline: 8 }}
            onClick={onStartMorningCheckin}
          >
            تسجيل الصبح
          </button>
          <button
            type="button"
            className="q-btn q-btn-subtle q-btn-sm"
            style={{ whiteSpace: 'nowrap', paddingInline: 8 }}
            onClick={onStartBackFlow}
          >
            فكّ الضهر
          </button>
          <button
            type="button"
            className="q-btn q-btn-ghost q-btn-sm"
            style={{ whiteSpace: 'nowrap', paddingInline: 8 }}
            onClick={() => onGoToWorkoutDay(todayWorkout.dayNumber)}
          >
            عرض الجدول
          </button>
        </div>
      </section>

      {/* Hairline Daily Checklist (Zero Nested Cards!) */}
      <section className="q-card">
        <div className="q-section-head">
          <h2 className="q-section-title">النهاردة</h2>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {onOpenDevices && (
              <button
                type="button"
                className="q-btn q-btn-ghost q-btn-sm"
                style={{ color: 'var(--emerald)', paddingInline: 6 }}
                onClick={onOpenDevices}
              >
                <Watch size={13} /> الساعة والميزان
              </button>
            )}
            <span className="q-quiet num">{habitsDone} من ٤ مكتمل</span>
          </div>
        </div>

        <div className="q-list">
          {/* 1. Workout */}
          <div className="q-list-row">
            <button
              type="button"
              style={{ display: 'flex', alignItems: 'center', gap: 12, textAlign: 'right', flex: 1 }}
              onClick={() => {
                const next = !todayLog.workoutDone;
                onUpdateDaily({ workoutDone: next, workoutDay: todayWorkout.dayNumber });
                onShowToast(next ? 'عاش يا بطل! اتسجّلت تمرينة النهاردة' : 'تم إلغاء العلامة');
              }}
            >
              <span className={`q-check-circle ${todayLog.workoutDone ? 'checked' : ''}`}>
                <Check size={13} />
              </span>
              <div>
                <div style={{ fontWeight: 600, fontSize: '0.92rem' }}>تمرينة النهاردة</div>
                <div className="q-quiet">{todayWorkout.title}</div>
              </div>
            </button>
            <span
              className="q-quiet"
              style={todayLog.workoutDone ? { color: 'var(--emerald)', fontWeight: 700 } : undefined}
            >
              {todayLog.workoutDone ? 'تم ✓' : todayWorkout.durationByPhase[phaseId]}
            </span>
          </div>

          {/* 2. Protein */}
          <div className="q-list-row">
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, flex: 1 }}>
              <span className={`q-check-circle ${proteinDone ? 'checked' : ''}`}>
                <Check size={13} />
              </span>
              <div>
                <div style={{ fontWeight: 600, fontSize: '0.92rem' }}>البروتين والأكل</div>
                <div className="q-quiet num">
                  {todayProtein} من {USER_PROFILE.dailyProteinMin} جم · {todayKcal} سعر
                </div>
              </div>
            </div>
            <button
              type="button"
              className="q-btn q-btn-subtle q-btn-sm"
              onClick={() => onNavigate('nutrition')}
            >
              سجّل
            </button>
          </div>

          {/* 3. Water */}
          <div className="q-list-row">
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, flex: 1 }}>
              <span className={`q-check-circle ${waterDone ? 'checked' : ''}`}>
                <Check size={13} />
              </span>
              <div>
                <div style={{ fontWeight: 600, fontSize: '0.92rem' }}>المية</div>
                <div className="q-quiet num">
                  {waterLiters.toFixed(2)} من {USER_PROFILE.dailyWaterLiters} لتر
                </div>
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <button
                type="button"
                aria-label="نقص كوباية"
                className="q-btn q-btn-subtle q-btn-sm"
                style={{ padding: '0 9px' }}
                onClick={() => onUpdateDaily({ waterMl: Math.max(0, (todayLog.waterMl || 0) - 250) })}
              >
                <Minus size={14} />
              </button>
              <button
                type="button"
                className="q-btn q-btn-subtle q-btn-sm"
                onClick={() => onUpdateDaily({ waterMl: Math.min(5000, (todayLog.waterMl || 0) + 250) })}
              >
                <Plus size={13} /> كوباية
              </button>
            </div>
          </div>

          {/* 4. Steps & Synced Watch Metrics */}
          <div className="q-list-row">
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, flex: 1, minWidth: 0 }}>
              <span className={`q-check-circle ${stepsDone ? 'checked' : ''}`}>
                <Check size={13} />
              </span>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontWeight: 600, fontSize: '0.92rem' }}>المشي والخطوات</div>
                <div className="q-quiet num">
                  {(todayLog.steps || 0).toLocaleString('en-US')} من {phase.stepsTarget.toLocaleString('en-US')} خطوة
                </div>
                {(todayLog.activeCalories || todayLog.heartRateAvg) && (
                  <div className="num" style={{ fontSize: '0.73rem', color: 'var(--emerald)', fontWeight: 600, marginTop: 2 }}>
                    {todayLog.activeCalories ? `حرق ${todayLog.activeCalories} سعر` : ''}
                    {todayLog.activeCalories && todayLog.heartRateAvg ? ' · ' : ''}
                    {todayLog.heartRateAvg ? `النبض ${todayLog.heartRateAvg} ن/د` : ''}
                  </div>
                )}
              </div>
            </div>
            <div style={{ display: 'flex', gap: 5 }}>
              <button
                type="button"
                className="q-btn q-btn-subtle q-btn-sm"
                onClick={() => onUpdateDaily({ steps: (todayLog.steps || 0) + 1000 })}
              >
                <span dir="ltr">+1,000</span>
              </button>
              <button
                type="button"
                className="q-btn q-btn-subtle q-btn-sm"
                onClick={() => onUpdateDaily({ steps: (todayLog.steps || 0) + 2000 })}
              >
                <span dir="ltr">+2,000</span>
              </button>
            </div>
          </div>

          {/* 5. Quiet Bridge to Daily To-Do List */}
          <div className="q-list-row">
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, flex: 1 }}>
              <span
                className={`q-check-circle ${pendingTodosCount === 0 ? 'checked' : ''}`}
                style={
                  pendingTodosCount > 0
                    ? { borderColor: 'var(--emerald-border)', color: 'var(--emerald)' }
                    : undefined
                }
              >
                {pendingTodosCount === 0 ? <Check size={13} /> : <ListTodo size={13} />}
              </span>
              <div>
                <div style={{ fontWeight: 600, fontSize: '0.92rem' }}>مهامك اليومية</div>
                <div className="q-quiet num">
                  {pendingTodosCount === 0
                    ? 'خلّصت كل مهام النهاردة ✓'
                    : `باقي ${pendingTodosCount} ${pendingTodosCount === 1 ? 'مهمة' : 'مهام'} النهاردة`}
                </div>
              </div>
            </div>
            <button
              type="button"
              className="q-btn q-btn-subtle q-btn-sm"
              onClick={() => onNavigate('todos')}
            >
              افتح
            </button>
          </div>
        </div>
      </section>

      {/* Clean Joint Comfort Card */}
      <section className="q-card q-card-tight">
        <div className="q-section-head">
          <h2 className="q-section-title">حالة المفصل النهاردة</h2>
          <button
            type="button"
            className="q-btn q-btn-ghost q-btn-sm"
            style={{ color: 'var(--emerald)' }}
            onClick={onStartBackFlow}
          >
            ابدأ فكّ الضهر (٥ د)
          </button>
        </div>

        <div className="q-list">
          <JointMiniSelector
            label={USER_PROFILE.joint1Label}
            value={todayLog.shoulderPain}
            onChange={(v) => onUpdateDaily({ shoulderPain: v })}
          />
          <JointMiniSelector
            label={USER_PROFILE.joint2Label}
            value={todayLog.backTightness}
            onChange={(v) => onUpdateDaily({ backTightness: v })}
          />
        </div>

        {hasRedJoint && (
          <div className="q-note-warn" style={{ marginTop: 10, display: 'flex', gap: 8, alignItems: 'center' }}>
            <ShieldAlert size={16} color="var(--red)" style={{ flexShrink: 0 }} />
            <span>
              بما إن فيه شد أو ألم (٤+)، اعمل روتين فكّ الضهر النهاردة ومتضغطش على أي تمرين بيوجعك.
            </span>
          </div>
        )}
      </section>

      {/* Whisper-Quiet Daily Tip */}
      <p className="q-quiet" style={{ textAlign: 'center', padding: '0 10px', lineHeight: 1.7 }}>
        "{coachTip}"
      </p>
    </div>
  );
}
