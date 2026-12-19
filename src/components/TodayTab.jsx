import React from 'react';
import {
  Activity,
  Check,
  CheckCircle2,
  Droplets,
  Dumbbell,
  Flame,
  Footprints,
  HeartPulse,
  Minus,
  Play,
  Plus,
  ShieldAlert,
  Sparkles,
  Utensils,
} from 'lucide-react';
import {
  DAILY_COACH_TIPS,
  EGYPTIAN_MEALS,
  PHASES,
  USER_PROFILE,
  WORKOUT_DAYS,
} from '../data/planData';
import {
  calculateStreak,
  getDailyLog,
  getLatestWeightStats,
  getPhaseFromWeek,
  getSuggestedDayNumber,
  getWeeklyWorkoutsCount,
} from '../utils/storage';

function JointQuickPicker({ title, value, onSelect }) {
  const level =
    value === null || value === undefined
      ? null
      : value <= 2
      ? 'green'
      : value === 3
      ? 'yellow'
      : 'red';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <span style={{ fontSize: '0.84rem', fontWeight: 800 }}>{title}</span>
      <div className="joint-choice-group">
        <button
          type="button"
          className={`joint-choice ${level === 'green' ? 'active-green' : ''}`}
          onClick={() => onSelect(1)}
        >
          مرتاح (٠–٢)
        </button>
        <button
          type="button"
          className={`joint-choice ${level === 'yellow' ? 'active-yellow' : ''}`}
          onClick={() => onSelect(3)}
        >
          خفيف (٣)
        </button>
        <button
          type="button"
          className={`joint-choice ${level === 'red' ? 'active-red' : ''}`}
          onClick={() => onSelect(5)}
        >
          شدّاد (٤+)
        </button>
      </div>
    </div>
  );
}

export default function TodayTab({
  state,
  onUpdateDaily,
  onGoToWorkoutDay,
  onNavigate,
  onShowToast,
}) {
  const todayLog = getDailyLog(state);
  const phaseId = getPhaseFromWeek(state.currentWeek);
  const phase = PHASES.find((p) => p.id === phaseId) || PHASES[0];
  const suggestedDayNum = getSuggestedDayNumber();
  const todayWorkout =
    WORKOUT_DAYS.find((d) => d.dayNumber === suggestedDayNum) || WORKOUT_DAYS[0];

  const streak = calculateStreak(state.dailyLogs);
  const weeklyDone = getWeeklyWorkoutsCount(state.dailyLogs);
  const weightStats = getLatestWeightStats(state.bodyEntries);

  // Nutrition totals
  const activeMealSlots = state.ramadanMode ? EGYPTIAN_MEALS.ramadan : EGYPTIAN_MEALS.normal;
  let todayKcal = 0;
  let todayProtein = 0;
  activeMealSlots.forEach((slot) => {
    const pickedId = todayLog.mealsSelected?.[slot.slotId];
    const opt = slot.options.find((o) => o.id === pickedId);
    if (opt) {
      todayKcal += opt.kcal;
      todayProtein += opt.protein;
    }
  });
  (todayLog.quickFoods || []).forEach((item) => {
    todayKcal += item.kcal * item.count;
    todayProtein += item.protein * item.count;
  });

  const waterLiters = (todayLog.waterMl || 0) / 1000;
  const waterPct = Math.min(100, Math.round((waterLiters / USER_PROFILE.dailyWaterLiters) * 100));
  const stepsPct = Math.min(100, Math.round(((todayLog.steps || 0) / phase.stepsTarget) * 100));
  const proteinPct = Math.min(
    100,
    Math.round((todayProtein / USER_PROFILE.dailyProteinMin) * 100)
  );
  const planPct = Math.min(100, Math.round((state.currentWeek / USER_PROFILE.totalWeeks) * 100));

  const coachTip =
    DAILY_COACH_TIPS[(new Date().getDate() + state.currentWeek) % DAILY_COACH_TIPS.length];

  const hasRedJoint =
    Number(todayLog.shoulderPain ?? 0) >= 4 || Number(todayLog.backTightness ?? 0) >= 4;

  const dailyHabitsDone = [
    todayLog.workoutDone,
    waterLiters >= 2.5,
    (todayLog.steps || 0) >= phase.stepsTarget,
    todayProtein >= USER_PROFILE.dailyProteinMin,
  ].filter(Boolean).length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Clean Hero Focus Card */}
      <section className="card-hero">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: 16,
            flexWrap: 'wrap',
          }}
        >
          <div style={{ maxWidth: 560 }}>
            <div style={{ fontSize: '0.8rem', fontWeight: 700, opacity: 0.88, marginBottom: 4 }}>
              الأسبوع {state.currentWeek} من ٢٦ · {phase.shortName} · {todayWorkout.egyptDay}
            </div>
            <h1 style={{ margin: '0 0 6px', fontSize: '1.45rem', fontWeight: 900, lineHeight: 1.3 }}>
              {todayWorkout.title}
            </h1>
            <p style={{ margin: 0, fontSize: '0.9rem', opacity: 0.9 }}>
              {todayWorkout.durationByPhase[phaseId]} · {todayWorkout.subtitle}
            </p>
          </div>

          <button
            type="button"
            className="btn btn-accent"
            style={{ minWidth: 168 }}
            onClick={() => onGoToWorkoutDay(todayWorkout.dayNumber)}
          >
            <Play size={17} />
            {todayLog.workoutDone ? 'افتح التمرينة' : 'ابدأ تمرينة النهاردة'}
          </button>
        </div>

        {/* Minimal inline metrics strip */}
        <div
          style={{
            marginTop: 18,
            paddingTop: 14,
            borderTop: '1px solid rgba(255,255,255,0.16)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 14,
            flexWrap: 'wrap',
            fontSize: '0.83rem',
            fontWeight: 700,
          }}
        >
          <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <Flame size={15} color="#FDBA74" /> سلسلة: <strong className="num">{streak}</strong> يوم ({weeklyDone}/٧)
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <Activity size={15} color="#8EF0D3" /> متوسط الوزن: <strong className="num">{weightStats.weeklyAvg} كجم</strong>
            </span>
          </div>
          <span className="num" style={{ opacity: 0.9 }}>
            تقدّم الخطة: {planPct}%
          </span>
        </div>
      </section>

      {/* Simple 4-Step Daily Checklist */}
      <section className="card">
        <div className="card-header" style={{ marginBottom: 12 }}>
          <div>
            <h2 className="card-title">مهامك اليومية البسيطة</h2>
            <p className="card-subtitle">خلّصت {dailyHabitsDone} من ٤ النهاردة — كل حاجة بضغطة واحدة</p>
          </div>
          <span className={`pill ${dailyHabitsDone === 4 ? 'pill-green' : 'pill-primary'} num`}>
            {dailyHabitsDone} من ٤
          </span>
        </div>

        <div className="habit-list">
          {/* 1. Workout */}
          <div className={`habit-row ${todayLog.workoutDone ? 'done' : ''}`}>
            <div className="habit-left">
              <div className="habit-icon">
                {todayLog.workoutDone ? <Check size={19} /> : <Dumbbell size={19} />}
              </div>
              <div>
                <div style={{ fontWeight: 800, fontSize: '0.94rem' }}>١. تمرينة النهاردة</div>
                <div style={{ fontSize: '0.8rem', color: '#57534E' }}>
                  {todayWorkout.title} ({todayWorkout.durationByPhase[phaseId]})
                </div>
              </div>
            </div>
            <button
              type="button"
              className={`btn btn-sm ${todayLog.workoutDone ? 'btn-secondary' : 'btn-primary'}`}
              onClick={() => {
                const next = !todayLog.workoutDone;
                onUpdateDaily({ workoutDone: next, workoutDay: todayWorkout.dayNumber });
                onShowToast(next ? 'عاش يا بطل! اتسجّلت تمرينة النهاردة 💪' : 'تم إلغاء العلامة');
              }}
            >
              <CheckCircle2 size={15} />
              {todayLog.workoutDone ? 'تم التمرين ✓' : 'علّم إني اتمرّنت'}
            </button>
          </div>

          {/* 2. Protein & Meals */}
          <div className={`habit-row ${todayProtein >= USER_PROFILE.dailyProteinMin ? 'done' : ''}`}>
            <div className="habit-left">
              <div className="habit-icon">
                <Utensils size={18} />
              </div>
              <div style={{ flex: 1, minWidth: 150 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800, fontSize: '0.94rem', gap: 8 }}>
                  <span>٢. البروتين والأكل</span>
                  <span className="num" style={{ color: '#0F6B56' }}>
                    {todayProtein} من {USER_PROFILE.dailyProteinMin} جم
                  </span>
                </div>
                <div className="progress-track" style={{ marginTop: 6 }}>
                  <div className="progress-fill" style={{ width: `${proteinPct}%` }} />
                </div>
                <div style={{ fontSize: '0.76rem', color: '#57534E', marginTop: 3 }} className="num">
                  {todayKcal} من {USER_PROFILE.dailyCalories} سعر {state.ramadanMode ? '· وضع رمضان 🌙' : ''}
                </div>
              </div>
            </div>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => onNavigate('nutrition')}
            >
              سجّل أكلك
            </button>
          </div>

          {/* 3. Water */}
          <div className={`habit-row ${waterLiters >= 2.5 ? 'done' : ''}`}>
            <div className="habit-left">
              <div className="habit-icon" style={waterLiters >= 2.5 ? undefined : { color: '#0284C7', background: '#E0F2FE' }}>
                <Droplets size={19} />
              </div>
              <div style={{ flex: 1, minWidth: 150 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800, fontSize: '0.94rem', gap: 8 }}>
                  <span>٣. شرب المية</span>
                  <span className="num" style={{ color: '#0369A1' }}>
                    {waterLiters.toFixed(2)} من {USER_PROFILE.dailyWaterLiters} لتر
                  </span>
                </div>
                <div className="progress-track" style={{ marginTop: 6 }}>
                  <div className="progress-fill water" style={{ width: `${waterPct}%` }} />
                </div>
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <button
                type="button"
                className="icon-circle-btn"
                aria-label="نقص كوباية"
                onClick={() => onUpdateDaily({ waterMl: Math.max(0, (todayLog.waterMl || 0) - 250) })}
              >
                <Minus size={15} />
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => onUpdateDaily({ waterMl: Math.min(5000, (todayLog.waterMl || 0) + 250) })}
              >
                <Plus size={14} /> كوباية
              </button>
            </div>
          </div>

          {/* 4. Steps */}
          <div className={`habit-row ${(todayLog.steps || 0) >= phase.stepsTarget ? 'done' : ''}`}>
            <div className="habit-left">
              <div className="habit-icon">
                <Footprints size={18} />
              </div>
              <div style={{ flex: 1, minWidth: 150 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800, fontSize: '0.94rem', gap: 8 }}>
                  <span>٤. المشي والخطوات</span>
                  <span className="num">
                    {(todayLog.steps || 0).toLocaleString('en-US')} من {phase.stepsTarget.toLocaleString('en-US')}
                  </span>
                </div>
                <div className="progress-track" style={{ marginTop: 6 }}>
                  <div className="progress-fill" style={{ width: `${stepsPct}%` }} />
                </div>
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              {[1000, 2000].map((inc) => (
                <button
                  key={inc}
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => onUpdateDaily({ steps: (todayLog.steps || 0) + inc })}
                >
                  <span dir="ltr">+{inc.toLocaleString('en-US')}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Compact Joint Check + Daily Tip */}
      <div className="grid-2">
        <section className="card">
          <div className="card-header" style={{ marginBottom: 12 }}>
            <div>
              <h2 className="card-title">
                <HeartPulse size={18} color="#C85A32" /> إحساس مفاصلك النهاردة
              </h2>
            </div>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => onNavigate('coach')}
            >
              فكّ الضهر ٥ دقايق
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <JointQuickPicker
              title="الكتف الشمال"
              value={todayLog.shoulderPain}
              onSelect={(v) => onUpdateDaily({ shoulderPain: v })}
            />
            <JointQuickPicker
              title="يمين نص وأسفل الضهر"
              value={todayLog.backTightness}
              onSelect={(v) => onUpdateDaily({ backTightness: v })}
            />

            {hasRedJoint && (
              <div className="mistake-callout" style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                <ShieldAlert size={17} color="#B91C1C" style={{ flexShrink: 0, marginTop: 2 }} />
                <span>
                  بما إن فيه شد أو ألم (٤+)، اعمل النهاردة روتين فكّ الضهر (٥ دقايق) ومتضغطش على أي تمرين بيوجعك.
                </span>
              </div>
            )}
          </div>
        </section>

        <section className="card card-tint" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 14 }}>
          <div>
            <h2 className="card-title" style={{ marginBottom: 8 }}>
              <Sparkles size={18} color="#0F6B56" /> نصيحة المدرّب ليك
            </h2>
            <p style={{ margin: 0, fontSize: '0.94rem', fontWeight: 600, lineHeight: 1.7 }}>
              "{coachTip}"
            </p>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => onNavigate('progress')}
            >
              سجّل وزن الصبح
            </button>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => onGoToWorkoutDay(todayWorkout.dayNumber)}
            >
              شوف جدول الأسبوع
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
