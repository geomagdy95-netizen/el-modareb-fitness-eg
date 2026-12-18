import React from 'react';
import {
  Activity,
  CheckCircle2,
  Droplets,
  Flame,
  Footprints,
  HeartPulse,
  Play,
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
  getTrafficLight,
  getWeeklyWorkoutsCount,
} from '../utils/storage';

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

  // Calculate today's nutrition totals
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

  const waterGlasses = Math.round((todayLog.waterMl || 0) / 250);
  const totalGlassesTarget = 13; // 3.25 L
  const stepsPct = Math.min(100, Math.round(((todayLog.steps || 0) / phase.stepsTarget) * 100));
  const proteinPct = Math.min(
    100,
    Math.round((todayProtein / USER_PROFILE.dailyProteinMin) * 100)
  );
  const planPct = Math.min(100, Math.round((state.currentWeek / USER_PROFILE.totalWeeks) * 100));

  const shoulderLight = getTrafficLight(todayLog.shoulderPain);
  const backLight = getTrafficLight(todayLog.backTightness);
  const coachTip = DAILY_COACH_TIPS[(new Date().getDate() + state.currentWeek) % DAILY_COACH_TIPS.length];

  const setWaterGlasses = (glasses) => {
    onUpdateDaily({ waterMl: glasses * 250 });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Hero Session Card */}
      <section className="card-hero">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: 14,
            flexWrap: 'wrap',
          }}
        >
          <div style={{ maxWidth: 620 }}>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                fontSize: '0.82rem',
                fontWeight: 700,
                opacity: 0.9,
                marginBottom: 6,
              }}
            >
              <span>الأسبوع {state.currentWeek} من ٢٦</span>
              <span>•</span>
              <span>{phase.name}</span>
            </div>
            <h1 style={{ margin: '0 0 6px', fontSize: '1.55rem', fontWeight: 900, lineHeight: 1.3 }}>
              أهلاً يا بطل! تمرينة النهاردة ({todayWorkout.egyptDay}): {todayWorkout.title}
            </h1>
            <p style={{ margin: 0, fontSize: '0.94rem', opacity: 0.92 }}>
              {todayWorkout.subtitle} — المدة: <strong>{todayWorkout.durationByPhase[phaseId]}</strong>
            </p>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-accent"
              onClick={() => onGoToWorkoutDay(todayWorkout.dayNumber)}
            >
              <Play size={18} />
              {todayLog.workoutDone ? 'راجع تمرينة النهاردة' : 'يلا نبدأ التمرينة'}
            </button>

            <button
              type="button"
              className="btn btn-light"
              onClick={() => {
                const next = !todayLog.workoutDone;
                onUpdateDaily({ workoutDone: next, workoutDay: todayWorkout.dayNumber });
                onShowToast(
                  next ? 'عاش يا بطل! اتسجّلت تمرينة النهاردة 💪' : 'تم إلغاء علامة إتمام التمرين'
                );
              }}
            >
              <CheckCircle2 size={18} />
              {todayLog.workoutDone ? 'اتمرّنت النهاردة ✓' : 'علّم إني اتمرّنت'}
            </button>
          </div>
        </div>

        <div style={{ marginTop: 18 }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: '0.8rem',
              marginBottom: 6,
              opacity: 0.9,
              fontWeight: 700,
            }}
          >
            <span>تقدّمك في رحلة الـ ٦ شهور</span>
            <span className="num">{planPct}%</span>
          </div>
          <div className="progress-track" style={{ background: 'rgba(255,255,255,0.2)' }}>
            <div className="progress-fill hero" style={{ width: `${planPct}%` }} />
          </div>
        </div>
      </section>

      {/* Top 4 Quick Metrics */}
      <div className="grid-4">
        <div className="stat-tile">
          <div className="stat-label">
            <Flame size={16} color="#C85A32" /> سلسلة الالتزام
          </div>
          <div className="stat-value num">{streak} يوم</div>
          <div className="stat-hint">آخر ٧ أيام: {weeklyDone} / ٧ تمرينات</div>
        </div>

        <div className="stat-tile">
          <div className="stat-label">
            <Activity size={16} color="#0F6B56" /> متوسط الوزن
          </div>
          <div className="stat-value num">{weightStats.weeklyAvg} كجم</div>
          <div className="stat-hint">
            {weightStats.deltaFromStart === 0
              ? 'هدف ٦ شهور: ٩٤–١٠٠ كجم'
              : `التغيير من البداية: ${weightStats.deltaFromStart > 0 ? '+' : ''}${weightStats.deltaFromStart} كجم`}
          </div>
        </div>

        <div className="stat-tile">
          <div className="stat-label">
            <Utensils size={16} color="#0F6B56" /> بروتين النهاردة
          </div>
          <div className="stat-value num">{todayProtein} جم</div>
          <div className="stat-hint">
            الهدف {USER_PROFILE.dailyProteinMin}–{USER_PROFILE.dailyProteinMax} جم ({todayKcal} سعر)
          </div>
        </div>

        <div className="stat-tile">
          <div className="stat-label">
            <Footprints size={16} color="#0F6B56" /> خطوات النهاردة
          </div>
          <div className="stat-value num">{(todayLog.steps || 0).toLocaleString('en-US')}</div>
          <div className="stat-hint">هدف المرحلة: {phase.stepsTarget.toLocaleString('en-US')} خطوة</div>
        </div>
      </div>

      {/* Interactive Daily Habits */}
      <div className="grid-2">
        {/* Water & Steps */}
        <section className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">
                <Droplets size={19} color="#0284C7" /> المية والخطوات النهاردة
              </h2>
              <p className="card-subtitle">
                شربت <strong className="num">{((todayLog.waterMl || 0) / 1000).toFixed(2)} لتر</strong> من{' '}
                {USER_PROFILE.dailyWaterLiters} لتر (اضغط على الكوبايات)
              </p>
            </div>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setWaterGlasses(Math.min(16, waterGlasses + 1))}
            >
              + كوباية (٢٥٠ مل)
            </button>
          </div>

          <div className="water-glasses" role="group" aria-label="كوبايات المية">
            {Array.from({ length: totalGlassesTarget }).map((_, idx) => {
              const num = idx + 1;
              const filled = num <= waterGlasses;
              return (
                <button
                  key={num}
                  type="button"
                  className={`glass-btn ${filled ? 'filled' : ''}`}
                  onClick={() => setWaterGlasses(filled && num === waterGlasses ? num - 1 : num)}
                  title={`${num} كوباية`}
                >
                  {num}
                </button>
              );
            })}
          </div>

          <div className="divider" style={{ margin: '16px 0' }} />

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <span style={{ fontWeight: 800, fontSize: '0.9rem' }}>خطواتك النهاردة</span>
            <span className="pill pill-primary num">{stepsPct}% من الهدف</span>
          </div>
          <div className="progress-track" style={{ marginBottom: 10 }}>
            <div className="progress-fill" style={{ width: `${stepsPct}%` }} />
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <input
              type="number"
              className="input-compact"
              style={{ maxWidth: 130 }}
              min="0"
              step="500"
              value={todayLog.steps || ''}
              placeholder="عدد الخطوات"
              onChange={(e) => onUpdateDaily({ steps: Math.max(0, Number(e.target.value) || 0) })}
            />
            {[1000, 2000, 3000].map((inc) => (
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
        </section>

        {/* Daily Joint Check-In */}
        <section className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">
                <HeartPulse size={19} color="#C85A32" /> اطمّن على مفاصلك النهاردة
              </h2>
              <p className="card-subtitle">تقييم سريع من ٠ (مرتاح تماماً) لـ ١٠ (ألم شديد)</p>
            </div>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => onNavigate('coach')}
            >
              فكّ الظهر في ٥ دقايق
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                <span style={{ fontWeight: 700, fontSize: '0.9rem' }}>الكتف الشمال</span>
                <span className={`pill ${shoulderLight.colorClass}`}>{shoulderLight.label}</span>
              </div>
              <input
                type="range"
                min="0"
                max="10"
                className="pain-slider"
                value={todayLog.shoulderPain ?? 0}
                onChange={(e) => onUpdateDaily({ shoulderPain: Number(e.target.value) })}
              />
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                <span style={{ fontWeight: 700, fontSize: '0.9rem' }}>شد يمين نص وأسفل الضهر</span>
                <span className={`pill ${backLight.colorClass}`}>{backLight.label}</span>
              </div>
              <input
                type="range"
                min="0"
                max="10"
                className="pain-slider"
                value={todayLog.backTightness ?? 0}
                onChange={(e) => onUpdateDaily({ backTightness: Number(e.target.value) })}
              />
            </div>

            {(Number(todayLog.shoulderPain) >= 4 || Number(todayLog.backTightness) >= 4) && (
              <div className="mistake-callout" style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                <ShieldAlert size={18} style={{ flexShrink: 0, marginTop: 2 }} color="#B91C1C" />
                <span>
                  خد بالك! التقييم في المنطقة الحمرا (٤+). النهاردة اعمل جلسة فك الضهر الخفيفة بس ومتضغطش على أي تمرين بيوجعك.
                </span>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Nutrition Quick Status & Daily Coach Tip */}
      <div className="grid-2">
        <section className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">
                <Utensils size={18} color="#0F6B56" /> ملخص أكلك النهاردة
              </h2>
              <p className="card-subtitle">
                {state.ramadanMode ? 'وضع رمضان شغّال 🌙 (إفطار + سناك + سحور)' : 'النظام اليومي المصري (~٢,٢٥٠ سعر)'}
              </p>
            </div>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => onNavigate('nutrition')}
            >
              سجّل وجباتك
            </button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem', fontWeight: 700, marginBottom: 4 }}>
                <span>البروتين (الأولوية رقم ١)</span>
                <span className="num">
                  {todayProtein} / {USER_PROFILE.dailyProteinMin} جم
                </span>
              </div>
              <div className="progress-track">
                <div className="progress-fill" style={{ width: `${proteinPct}%` }} />
              </div>
            </div>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem', fontWeight: 700, marginBottom: 4 }}>
                <span>السعرات الحرارية</span>
                <span className="num">
                  {todayKcal} / {USER_PROFILE.dailyCalories} سعر
                </span>
              </div>
              <div className="progress-track">
                <div
                  className="progress-fill accent"
                  style={{ width: `${Math.min(100, Math.round((todayKcal / USER_PROFILE.dailyCalories) * 100))}%` }}
                />
              </div>
            </div>
          </div>
        </section>

        <section className="card card-tint">
          <div className="card-header" style={{ marginBottom: 8 }}>
            <h2 className="card-title">
              <Sparkles size={18} color="#0F6B56" /> كلمة المدرّب ليك النهاردة
            </h2>
          </div>
          <p style={{ margin: '0 0 14px', fontSize: '0.96rem', fontWeight: 600, lineHeight: 1.7 }}>
            "{coachTip}"
          </p>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => onNavigate('progress')}
            >
              سجّل وزن الصبح
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => onGoToWorkoutDay(todayWorkout.dayNumber)}
            >
              شوف أمثلة التمارين
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
