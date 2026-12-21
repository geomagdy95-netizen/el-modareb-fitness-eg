import React, { useState } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronUp,
  ListTodo,
  Minus,
  Plus,
  ShieldAlert,
  Sparkles,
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
  getTodayKey,
  getWeeklyWorkoutsCount,
} from '../utils/storage';
import {
  buildWorkoutDonePatch,
  getDayWorkoutProgress,
  isAnyWorkoutDoneToday,
} from '../utils/workoutCompletion';
import { getActiveTodayTask, getPendingTodosForDate } from '../utils/todayFocus';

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
  onToggleWorkoutDay,
  onGoToWorkoutDay,
  onStartWorkoutFlow,
  onStartBackFlow,
  onStartMorningCheckin,
  onOpenDevices,
  onOpenProgress,
  onNavigate,
  onShowToast,
}) {
  const { DAILY_COACH_TIPS, EGYPTIAN_MEALS, PHASES, USER_PROFILE, WORKOUT_DAYS } = usePlan();
  const [jointsOpen, setJointsOpen] = useState(false);

  const todayKey = getTodayKey();
  const todayLog = getDailyLog(state, todayKey);
  const phaseId = getPhaseFromWeek(state.currentWeek);
  const phase = PHASES.find((p) => p.id === phaseId) || PHASES[0];
  const suggestedDayNum = getSuggestedDayNumber();
  const todayWorkout =
    WORKOUT_DAYS.find((d) => d.dayNumber === suggestedDayNum) || WORKOUT_DAYS[0];

  const workoutProgress = getDayWorkoutProgress(
    todayWorkout,
    phaseId,
    state.exerciseHistory,
    todayLog,
    todayKey
  );
  const workoutDoneToday = isAnyWorkoutDoneToday(
    WORKOUT_DAYS,
    phaseId,
    state.exerciseHistory,
    todayLog,
    todayKey
  );

  // Reflect today's effective workout completion in streak and weekly counter immediately
  const effectiveDailyLogs = workoutDoneToday && !todayLog.workoutDone
    ? { ...state.dailyLogs, [todayKey]: { ...todayLog, workoutDone: true } }
    : state.dailyLogs;
  const streak = calculateStreak(effectiveDailyLogs);
  const weeklyDone = getWeeklyWorkoutsCount(effectiveDailyLogs);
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

  const habitsDone = [workoutDoneToday, proteinDone, waterDone, stepsDone].filter(Boolean).length;
  const coachTip =
    DAILY_COACH_TIPS[(new Date().getDate() + state.currentWeek) % DAILY_COACH_TIPS.length];

  const maxJoint = Math.max(Number(todayLog.shoulderPain ?? 0), Number(todayLog.backTightness ?? 0));
  const hasRedJoint = maxJoint >= 4;
  const hasAnyJointLogged =
    (todayLog.shoulderPain !== null && todayLog.shoulderPain !== undefined) ||
    (todayLog.backTightness !== null && todayLog.backTightness !== undefined);
  const hasCheckedInToday =
    hasAnyJointLogged ||
    (state.bodyEntries || []).some((e) => e && e.id !== 'baseline' && e.date === todayKey);

  const jointSummary = !hasAnyJointLogged
    ? { label: 'لسه متسجّلش', dot: 'q-dot-muted' }
    : maxJoint >= 4
    ? { label: 'فيه شد — خفّف الحمل', dot: 'q-dot-red' }
    : maxJoint === 3
    ? { label: 'شد خفيف', dot: 'q-dot-amber' }
    : { label: 'مرتاح ✓', dot: 'q-dot-emerald' };

  const pendingTodos = getPendingTodosForDate(state.todos, todayKey);

  const activeTask = getActiveTodayTask({
    state,
    todayLog: { ...todayLog, workoutDone: workoutDoneToday },
    todayWorkout,
    phase,
    phaseId,
    userProfile: USER_PROFILE,
    activeMealSlots,
    todayProtein,
    waterLiters,
    waterTargetLiters,
    workoutProgress,
    hasCheckedInToday,
    pendingTodos,
    maxJoint,
  });

  const handleHeroAction = () => {
    switch (activeTask.action) {
      case 'back_flow':
        onStartBackFlow();
        break;
      case 'workout_flow':
        onStartWorkoutFlow(todayWorkout.dayNumber);
        break;
      case 'morning_checkin':
        onStartMorningCheckin();
        break;
      case 'open_nutrition':
        onNavigate('nutrition');
        break;
      case 'open_todos':
        onNavigate('todos');
        break;
      case 'add_water':
        onUpdateDaily({ waterMl: Math.min(5000, (todayLog.waterMl || 0) + 250) });
        onShowToast('اتسجّلت كوباية مية (+٢٥٠ مل) ✓');
        break;
      case 'add_steps':
        onUpdateDaily({ steps: (todayLog.steps || 0) + 1000 });
        onShowToast('اتسجّل +1,000 خطوة ✓');
        break;
      case 'open_progress':
        if (onOpenProgress) onOpenProgress();
        else onNavigate('account');
        break;
      default:
        onStartWorkoutFlow(todayWorkout.dayNumber);
    }
  };

  // Dynamic 3-item quiet links that complement the active Hero CTA without duplicating it
  const quietQuickLinks = [
    activeTask.action !== 'workout_flow'
      ? {
          id: 'workout',
          label: workoutDoneToday ? 'التمرين ✓' : 'التمرين',
          onClick: () => onStartWorkoutFlow(todayWorkout.dayNumber),
        }
      : null,
    activeTask.action !== 'morning_checkin'
      ? { id: 'morning', label: 'تسجيل الصبح', onClick: onStartMorningCheckin }
      : null,
    activeTask.action !== 'back_flow'
      ? { id: 'back', label: 'فكّ الضهر', onClick: onStartBackFlow }
      : null,
    { id: 'schedule', label: 'الجدول', onClick: () => onGoToWorkoutDay(todayWorkout.dayNumber) },
  ]
    .filter(Boolean)
    .slice(0, 3);

  const totalCompletedWorkouts = Object.values(effectiveDailyLogs || {}).filter((l) => l?.workoutDone).length;
  const hasAnySelectedMeal = Object.keys(todayLog.mealsSelected || {}).length > 0;
  const showWelcomeCard =
    !state.onboardingDismissed && totalCompletedWorkouts === 0 && !hasAnySelectedMeal;

  const showJointsBody = jointsOpen || hasRedJoint;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Slim Editorial First-Day Ribbon (auto-hides once user starts or dismisses) */}
      {showWelcomeCard && (
        <section className="q-welcome-ribbon" aria-label="خطوات البداية">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', flex: 1 }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontWeight: 700, fontSize: '0.84rem' }}>
              <Sparkles size={14} color="var(--emerald)" />
              ابدأ يومك:
            </span>
            <button type="button" className="q-action-chip" onClick={() => onNavigate('nutrition')}>
              ١. وجباتك
            </button>
            <button
              type="button"
              className="q-action-chip active"
              onClick={() => onStartWorkoutFlow(todayWorkout.dayNumber)}
            >
              ٢. تمرينتك
            </button>
            {onOpenDevices && (
              <button type="button" className="q-action-chip" onClick={onOpenDevices}>
                ٣. ساعتك
              </button>
            )}
          </div>
          {onDismissOnboarding && (
            <button
              type="button"
              className="q-todo-action-btn"
              aria-label="إخفاء بطاقة البداية"
              onClick={onDismissOnboarding}
            >
              <X size={14} />
            </button>
          )}
        </section>
      )}

      {/* Dynamic Primary Focus Hero — Automatically Adapts to the Next Task Needed Right Now */}
      <section className="q-card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
          <div style={{ minWidth: 0 }}>
            <p className="q-quiet" style={{ marginBottom: 4 }}>
              {activeTask.eyebrow}
            </p>
            <h1 className="q-page-title">{activeTask.title}</h1>
            <p className="q-quiet" style={{ marginTop: 5 }}>
              سلسلة <strong className="num">{streak}</strong> يوم ({weeklyDone}/٧) · الوزن{' '}
              <strong className="num">{weightStats.weeklyAvg} كجم</strong>
            </p>
          </div>
          <DailyProgressRing done={habitsDone} total={4} />
        </div>

        <button
          type="button"
          className={`q-btn ${activeTask.ctaTone === 'emerald' ? 'q-btn-emerald' : 'q-btn-primary'} q-btn-full`}
          onClick={handleHeroAction}
        >
          <span>{activeTask.ctaLabel}</span>
          <ArrowLeft size={17} />
        </button>

        {/* Quiet Inline Secondary Actions (Single Crisp Line on 390px) */}
        <div className="q-quiet-links" style={{ gap: '4px 8px' }}>
          {quietQuickLinks.map((link, idx) => (
            <React.Fragment key={link.id}>
              {idx > 0 && <span className="q-quiet" aria-hidden="true">·</span>}
              <button type="button" className="q-quiet-link" onClick={link.onClick}>
                {link.label}
              </button>
            </React.Fragment>
          ))}
        </div>
      </section>

      {/* Hairline Daily Habits Card */}
      <section className="q-card">
        <div className="q-section-head">
          <h2 className="q-section-title">النهاردة</h2>
          <span className="q-quiet num">{habitsDone} من ٤ مكتمل</span>
        </div>

        <div className="q-list">
          {/* 1. Workout */}
          <div className="q-list-row">
            <button
              type="button"
              style={{ display: 'flex', alignItems: 'center', gap: 12, textAlign: 'right', flex: 1 }}
              onClick={() => {
                const next = !workoutDoneToday;
                if (onToggleWorkoutDay) onToggleWorkoutDay(todayWorkout.dayNumber, next);
                else onUpdateDaily(buildWorkoutDonePatch(todayLog, todayWorkout.dayNumber, next));
                onShowToast(next ? 'عاش يا بطل! اتسجّلت تمرينة النهاردة ✓' : 'تم إلغاء العلامة');
              }}
            >
              <span className={`q-check-circle ${workoutDoneToday ? 'checked' : ''}`}>
                <Check size={13} />
              </span>
              <div>
                <div style={{ fontWeight: 600, fontSize: '0.92rem' }}>تمرينة النهاردة</div>
                <div className="q-quiet">{todayWorkout.title}</div>
              </div>
            </button>
            <span
              className="q-quiet num"
              style={
                workoutDoneToday || workoutProgress.inProgress
                  ? { color: 'var(--emerald)', fontWeight: 700 }
                  : undefined
              }
            >
              {workoutDoneToday
                ? 'تم ✓'
                : workoutProgress.inProgress
                ? `${workoutProgress.completedExercises}/${workoutProgress.totalExercises}`
                : todayWorkout.durationByPhase[phaseId]}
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
              {(todayLog.waterMl || 0) > 0 && (
                <button
                  type="button"
                  aria-label="نقص كوباية"
                  className="q-btn q-btn-ghost q-btn-sm"
                  style={{ padding: '0 8px' }}
                  onClick={() => onUpdateDaily({ waterMl: Math.max(0, (todayLog.waterMl || 0) - 250) })}
                >
                  <Minus size={14} />
                </button>
              )}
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
            <button
              type="button"
              className="q-btn q-btn-subtle q-btn-sm"
              onClick={() => onUpdateDaily({ steps: (todayLog.steps || 0) + 1000 })}
            >
              <span dir="ltr">+1,000</span>
            </button>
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
              className="q-btn q-btn-ghost q-btn-sm"
              onClick={() => onNavigate('todos')}
            >
              افتح
            </button>
          </div>
        </div>
      </section>

      {/* Collapsible 1-Line Joint Comfort Disclosure (Expands on tap or when pain >= 4) */}
      <section className="q-disclosure-card">
        <button
          type="button"
          className="q-disclosure-head"
          aria-expanded={showJointsBody}
          onClick={() => setJointsOpen((o) => !o)}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span className={`q-dot ${jointSummary.dot}`} />
            <span style={{ fontWeight: 700, fontSize: '0.88rem' }}>حالة المفصل</span>
            <span className="q-quiet">· {jointSummary.label}</span>
          </div>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: '0.78rem', color: 'var(--muted)', fontWeight: 600 }}>
            {showJointsBody ? 'إغلاق' : 'تحديث'}
            {showJointsBody ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
          </span>
        </button>

        {showJointsBody && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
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
              <div className="q-note-warn" style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <ShieldAlert size={16} color="var(--red)" style={{ flexShrink: 0 }} />
                <span>
                  بما إن فيه شد أو ألم (٤+)، اعمل روتين فكّ الضهر النهاردة ومتضغطش على أي تمرين بيوجعك.
                </span>
              </div>
            )}

            <button
              type="button"
              className="q-btn q-btn-subtle q-btn-sm"
              style={{ alignSelf: 'flex-start', color: 'var(--emerald)' }}
              onClick={onStartBackFlow}
            >
              ابدأ فكّ الضهر السريع (٥ دقايق) ←
            </button>
          </div>
        )}
      </section>

      {/* Whisper-Quiet Daily Tip */}
      <p className="q-quiet" style={{ textAlign: 'center', padding: '0 12px', lineHeight: 1.7 }}>
        "{coachTip}"
      </p>
    </div>
  );
}
