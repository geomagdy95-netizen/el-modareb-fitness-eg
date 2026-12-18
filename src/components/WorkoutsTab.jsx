import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Dumbbell,
  ExternalLink,
  Info,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { PHASES, WARMUP_DRILLS, WORKOUT_DAYS } from '../data/planData';
import {
  getDailyLog,
  getExerciseLastSession,
  getPhaseFromWeek,
  getTodayKey,
  shouldIncreaseWeight,
} from '../utils/storage';
import ExerciseIllustration from './ExerciseIllustration';
import TimerBar from './TimerBar';

function EmomLiveWidget({ emomMinutes, rounds }) {
  const totalSeconds = rounds * 4 * 60;
  const [elapsed, setElapsed] = useState(0);
  const [running, setRunning] = useState(false);
  const timerRef = useRef(null);

  useEffect(() => {
    if (!running) return undefined;
    timerRef.current = setInterval(() => {
      setElapsed((prev) => {
        if (prev + 1 >= totalSeconds) {
          clearInterval(timerRef.current);
          setRunning(false);
          return totalSeconds;
        }
        return prev + 1;
      });
    }, 1000);
    return () => clearInterval(timerRef.current);
  }, [running, totalSeconds]);

  const currentRound = Math.min(rounds, Math.floor(elapsed / 240) + 1);
  const minuteInRound = Math.floor((elapsed % 240) / 60); // 0..3
  const secInMinute = 60 - (elapsed % 60);
  const currentTask = emomMinutes[minuteInRound] || emomMinutes[0];

  return (
    <div className="card card-warm" style={{ marginBottom: 4 }}>
      <div className="card-header">
        <div>
          <h3 className="card-title">
            <Clock size={18} color="#C85A32" /> مؤقّت الـ EMOM المباشر ({rounds * 4} دقيقة — {rounds} جولات)
          </h3>
          <p className="card-subtitle">
            أول ما كل دقيقة تبدأ اعمل المطلوب، وباقي الدقيقة راحة لحد ما الدقيقة الجاية تبدأ
          </p>
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          <button
            type="button"
            className="btn btn-accent btn-sm"
            onClick={() => setRunning((r) => !r)}
          >
            {running ? <Pause size={15} /> : <Play size={15} />}
            {running ? 'إيقاف مؤقت' : elapsed > 0 ? 'كمّل' : 'ابدأ الـ EMOM'}
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => {
              setRunning(false);
              setElapsed(0);
            }}
          >
            <RotateCcw size={15} />
          </button>
        </div>
      </div>

      <div
        style={{
          background: '#FFFFFF',
          border: '1px solid #f0d3c4',
          borderRadius: 14,
          padding: 14,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          flexWrap: 'wrap',
        }}
      >
        <div>
          <span className="pill pill-accent" style={{ marginBottom: 6 }}>
            الجولة {currentRound} من {rounds} · الدقيقة {minuteInRound + 1} من ٤
          </span>
          <div style={{ fontWeight: 800, fontSize: '1.05rem', marginTop: 4 }}>{currentTask.title}</div>
          <div style={{ fontSize: '0.84rem', color: '#57534E' }}>{currentTask.cue}</div>
        </div>
        <div style={{ textAlign: 'center', minWidth: 96 }}>
          <div style={{ fontSize: '0.75rem', color: '#78716C', fontWeight: 700 }}>باقي في الدقيقة</div>
          <div className="num" style={{ fontSize: '2rem', fontWeight: 900, color: '#C85A32', lineHeight: 1.1 }}>
            {elapsed >= totalSeconds ? 'انتهى!' : `${secInMinute} ث`}
          </div>
        </div>
      </div>
    </div>
  );
}

function ExerciseCard({
  ex,
  phaseId,
  lastSession,
  onSaveExercise,
  onTriggerTimer,
}) {
  const numSets = ex.setsByPhase[phaseId] || 3;
  const [guideOpen, setGuideOpen] = useState(true);
  const [loggerOpen, setLoggerOpen] = useState(false);

  const buildInitialSets = () =>
    Array.from({ length: numSets }).map((_, i) => {
      const prev = lastSession?.sets?.[i];
      return {
        weight: prev?.weight ?? '',
        reps: prev?.reps ?? (ex.isTimed ? ex.durationSec : ex.targetTopRep ? ex.targetTopRep - 2 : 10),
        pain: 0,
      };
    });

  const [sets, setSets] = useState(buildInitialSets);

  useEffect(() => {
    setSets(buildInitialSets());
  }, [ex.id, phaseId]);

  const readyToProgress = shouldIncreaseWeight(lastSession, ex.targetTopRep);
  const loggedToday = lastSession?.date === getTodayKey();

  const updateSetField = (idx, field, val) => {
    setSets((prev) => prev.map((row, i) => (i === idx ? { ...row, [field]: val } : row)));
  };

  const handleSave = () => {
    onSaveExercise(ex.id, sets);
    setLoggerOpen(false);
  };

  return (
    <article className={`exercise-card ${loggedToday ? 'completed' : ''}`}>
      <div className="exercise-head">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginBottom: 4 }}>
            <span className="pill pill-primary">
              {numSets} مجموعات × {ex.reps}
            </span>
            {ex.restSec > 0 && <span className="pill pill-neutral">راحة {ex.restSec} ث</span>}
            {ex.benchmark && (
              <span className="pill pill-accent">
                <Award size={12} /> تمرين قياس القوة
              </span>
            )}
            {ex.startSide && <span className="pill pill-yellow">{ex.startSide}</span>}
            {loggedToday && (
              <span className="pill pill-green">
                <Check size={12} /> اتسجّل النهاردة
              </span>
            )}
          </div>

          <h3 style={{ margin: '4px 0 2px', fontSize: '1.08rem', fontWeight: 800 }}>
            {ex.nameAr}
          </h3>
          <div className="en-tag">{ex.nameEn}</div>
        </div>

        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setGuideOpen((o) => !o)}
          >
            {guideOpen ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
            {guideOpen ? 'إخفاء الشرح' : 'مثال وشرح'}
          </button>

          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => setLoggerOpen((o) => !o)}
          >
            <Dumbbell size={15} />
            {loggedToday ? 'عدّل التسجيل' : 'سجّل مجموعاتك'}
          </button>
        </div>
      </div>

      <div className="exercise-body">
        {/* Double Progression Smart Badge */}
        {readyToProgress && (
          <div
            className="joint-callout"
            style={{
              background: '#dcfce7',
              borderRightColor: '#15803d',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
            }}
          >
            <Sparkles size={17} color="#15803d" style={{ flexShrink: 0 }} />
            <span>
              <strong>وقت الزيادة يا بطل!</strong> آخر مرة جبت أعلى عدد عدّات بدون ألم—النهاردة زوّد الوزن ١ إلى ٢.٥ كجم وارجع لأول مدى العدّات.
            </span>
          </div>
        )}

        {/* Last Session Memory Hint */}
        {lastSession && (
          <div style={{ fontSize: '0.82rem', color: '#57534E', display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <span>
              <strong>آخر تمرينة ({lastSession.date}):</strong>{' '}
              {lastSession.sets
                .map((s) => `${s.weight ? `${s.weight} كجم × ` : ''}${s.reps}${ex.isTimed ? 'ث' : ''}`)
                .join(' | ')}
            </span>
          </div>
        )}

        {/* Expandable Visual Example & Form Coaching */}
        {guideOpen && (
          <div className="exercise-guide-box">
            <div className="svg-stage">
              <ExerciseIllustration type={ex.illustration} />
              <div style={{ display: 'flex', gap: 6, marginTop: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
                <a
                  href={`https://www.youtube.com/results?search_query=${encodeURIComponent(ex.youtubeQuery)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-outline btn-sm"
                  style={{ fontSize: '0.76rem' }}
                >
                  <ExternalLink size={13} />
                  شوف فيديو شرح
                </a>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  style={{ fontSize: '0.76rem' }}
                  onClick={() =>
                    onTriggerTimer(
                      ex.isTimed ? ex.durationSec : ex.restSec || 60,
                      ex.isTimed ? `ثبات: ${ex.nameAr}` : `راحة بعد: ${ex.nameAr}`
                    )
                  }
                >
                  <Clock size={13} />
                  {ex.isTimed ? `تايمر ${ex.durationSec} ث` : `راحة ${ex.restSec || 60} ث`}
                </button>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div>
                <div style={{ fontWeight: 800, fontSize: '0.88rem', marginBottom: 4 }}>
                  إزاي تعمله صح خطوة بخطوة:
                </div>
                <ol className="steps-list">
                  {ex.steps.map((step, i) => (
                    <li key={i}>{step}</li>
                  ))}
                </ol>
              </div>

              <div style={{ fontSize: '0.82rem', color: '#57534E' }}>
                <strong>الوزن المقترح:</strong> {ex.weightHint}
              </div>

              <div className="joint-callout">
                <strong>
                  <ShieldCheck size={14} style={{ verticalAlign: 'middle', marginLeft: 4 }} />
                  لمفاصلك:
                </strong>{' '}
                {ex.jointNote}
              </div>

              {ex.mistake && (
                <div className="mistake-callout">
                  <strong>
                    <AlertTriangle size={14} style={{ verticalAlign: 'middle', marginLeft: 4 }} />
                    غلطة شائعة ابعد عنها:
                  </strong>{' '}
                  {ex.mistake}
                </div>
              )}

              {phaseId === 2 && ex.phase2Upgrade && (
                <div style={{ fontSize: '0.83rem', background: '#f0ede5', padding: '8px 11px', borderRadius: 8 }}>
                  <strong>تطوير المرحلة ٢:</strong> {ex.phase2Upgrade}
                </div>
              )}
              {phaseId === 3 && ex.phase3Upgrade && (
                <div style={{ fontSize: '0.83rem', background: '#f0ede5', padding: '8px 11px', borderRadius: 8 }}>
                  <strong>تطوير المرحلة ٣:</strong> {ex.phase3Upgrade}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Inline Set / Weight / Reps / Pain Logger */}
        {loggerOpen && (
          <div className="set-logger">
            <div style={{ fontSize: '0.84rem', fontWeight: 800, color: '#0F6B56' }}>
              سجّل أوزانك وعدّاتك النهاردة (بتتحفظ عشان تفتكر المرة الجاية):
            </div>
            {sets.map((row, idx) => (
              <div key={idx} className="set-row">
                <div style={{ fontWeight: 800, fontSize: '0.84rem' }}>مج {idx + 1}</div>
                <div>
                  <label>الوزن (كجم)</label>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    className="input-compact"
                    placeholder="٠ / وزن جسم"
                    value={row.weight}
                    onChange={(e) => updateSetField(idx, 'weight', e.target.value)}
                  />
                </div>
                <div>
                  <label>{ex.isTimed ? 'المدة (ثانية)' : 'العدّات'}</label>
                  <input
                    type="number"
                    min="1"
                    className="input-compact"
                    value={row.reps}
                    onChange={(e) => updateSetField(idx, 'reps', e.target.value)}
                  />
                </div>
                <div>
                  <label>ألم المفصل (٠–١٠)</label>
                  <input
                    type="number"
                    min="0"
                    max="10"
                    className="input-compact"
                    value={row.pain}
                    onChange={(e) => updateSetField(idx, 'pain', e.target.value)}
                  />
                </div>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => onTriggerTimer(ex.restSec || 50, `راحة بعد مجموعة ${idx + 1}`)}
                >
                  <Clock size={14} /> راحة
                </button>
              </div>
            ))}

            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 4 }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setLoggerOpen(false)}
              >
                إلغاء
              </button>
              <button type="button" className="btn btn-primary btn-sm" onClick={handleSave}>
                <Check size={15} /> احفظ التمرين
              </button>
            </div>
          </div>
        )}
      </div>
    </article>
  );
}

export default function WorkoutsTab({
  state,
  selectedDay,
  onSelectDay,
  onUpdateDaily,
  onSaveExercise,
  onChangeWeek,
  onShowToast,
}) {
  const todayLog = getDailyLog(state);
  const autoPhase = getPhaseFromWeek(state.currentWeek);
  const [viewPhase, setViewPhase] = useState(autoPhase);
  const [warmupExpanded, setWarmupExpanded] = useState(false);
  const [activeWarmupId, setActiveWarmupId] = useState(null);
  const [timerTrigger, setTimerTrigger] = useState({ key: 0, sec: 60, label: 'مؤقّت الراحة والثبات' });

  useEffect(() => {
    setViewPhase(autoPhase);
  }, [autoPhase]);

  const day = WORKOUT_DAYS.find((d) => d.dayNumber === selectedDay) || WORKOUT_DAYS[0];
  const warmupDoneIds = todayLog.warmupDoneIds || [];

  const toggleWarmupItem = (id) => {
    const exists = warmupDoneIds.includes(id);
    const next = exists ? warmupDoneIds.filter((x) => x !== id) : [...warmupDoneIds, id];
    onUpdateDaily({ warmupDoneIds: next });
  };

  const triggerTimer = (sec, label) => {
    setTimerTrigger((prev) => ({ key: prev.key + 1, sec, label }));
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Day 1–7 Strip */}
      <div className="day-strip" role="tablist" aria-label="أيام الأسبوع التدريبي">
        {WORKOUT_DAYS.map((d) => (
          <button
            key={d.dayNumber}
            type="button"
            role="tab"
            aria-selected={d.dayNumber === selectedDay}
            className={`day-chip ${d.dayNumber === selectedDay ? 'active' : ''}`}
            onClick={() => onSelectDay(d.dayNumber)}
          >
            <span className="day-chip-num">يوم {d.dayNumber}</span>
            <span className="day-chip-name">{d.egyptDay}</span>
          </button>
        ))}
      </div>

      {/* Phase Selector */}
      <div className="phase-tabs">
        {PHASES.map((p) => (
          <button
            key={p.id}
            type="button"
            className={`phase-tab ${viewPhase === p.id ? 'active' : ''}`}
            onClick={() => {
              setViewPhase(p.id);
              if (p.id !== autoPhase) {
                onChangeWeek(p.startWeek);
              }
            }}
          >
            <span className="phase-tab-title">
              المرحلة {p.id}: {p.shortName}
            </span>
            <span className="phase-tab-sub">
              {p.weeksLabel} · {p.sessionMinutes}
            </span>
          </button>
        ))}
      </div>

      {/* Timer Dock */}
      <TimerBar
        initialSec={timerTrigger.sec}
        label={timerTrigger.label}
        autoStartKey={timerTrigger.key}
      />

      {/* Day Header Card */}
      <section className="card">
        <div className="card-header" style={{ marginBottom: 8 }}>
          <div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 6 }}>
              <span className="pill pill-primary">
                اليوم {day.dayNumber} ({day.egyptDay})
              </span>
              <span className="pill pill-neutral">{day.durationByPhase[viewPhase]}</span>
              <span className="pill pill-accent">{day.intensity}</span>
            </div>
            <h2 style={{ margin: 0, fontSize: '1.3rem', fontWeight: 900 }}>{day.title}</h2>
            <p className="card-subtitle">{day.subtitle}</p>
          </div>

          <button
            type="button"
            className={`btn ${todayLog.workoutDone && todayLog.workoutDay === day.dayNumber ? 'btn-secondary' : 'btn-primary'}`}
            onClick={() => {
              const markingDone = !(todayLog.workoutDone && todayLog.workoutDay === day.dayNumber);
              onUpdateDaily({ workoutDone: markingDone, workoutDay: day.dayNumber });
              onShowToast(
                markingDone
                  ? `برافو يا بطل! خلّصت تمرينة اليوم ${day.dayNumber} 🎉`
                  : 'تم إلغاء علامة إنهاء التمرين'
              );
            }}
          >
            <CheckCircle2 size={18} />
            {todayLog.workoutDone && todayLog.workoutDay === day.dayNumber
              ? 'خلصت تمرينة النهاردة ✓'
              : 'علّم إني خلّصت التمرينة'}
          </button>
        </div>

        <div className="joint-callout" style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
          <Info size={17} color="#0F6B56" style={{ flexShrink: 0, marginTop: 3 }} />
          <span>{day.coachIntro}</span>
        </div>
      </section>

      {/* Universal 4-Minute Warm-Up */}
      {day.needsWarmup && (
        <section className="card">
          <div className="card-header" style={{ marginBottom: warmupExpanded ? 12 : 0 }}>
            <div>
              <h3 className="card-title">
                الإحماء اليومي الموحّد (٤ دقايق قبل الأوزان)
              </h3>
              <p className="card-subtitle">
                خلصت {warmupDoneIds.length} من {WARMUP_DRILLS.length} — ضروري لفك يمين الضهر وتجهيز الكتف الشمال
              </p>
            </div>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => setWarmupExpanded((e) => !e)}
            >
              {warmupExpanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
              {warmupExpanded ? 'إخفاء الإحماء' : 'افتح الإحماء والأمثلة'}
            </button>
          </div>

          {warmupExpanded && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {WARMUP_DRILLS.map((drill) => {
                const done = warmupDoneIds.includes(drill.id);
                const open = activeWarmupId === drill.id;
                return (
                  <div key={drill.id} className={`check-row ${done ? 'done' : ''}`} style={{ flexDirection: 'column', alignItems: 'stretch' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
                      <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', flex: 1 }}>
                        <input
                          type="checkbox"
                          checked={done}
                          onChange={() => toggleWarmupItem(drill.id)}
                          style={{ width: 18, height: 18, accentColor: '#0F6B56' }}
                        />
                        <div>
                          <div style={{ fontWeight: 800, fontSize: '0.94rem' }}>{drill.nameAr}</div>
                          <div style={{ fontSize: '0.78rem', color: '#57534E' }}>
                            {drill.reps} · <span className="en-tag">{drill.nameEn}</span>
                          </div>
                        </div>
                      </label>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => triggerTimer(drill.durationSec, `إحماء: ${drill.nameAr}`)}
                        >
                          <Clock size={13} /> {drill.durationSec} ث
                        </button>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => setActiveWarmupId(open ? null : drill.id)}
                        >
                          {open ? 'أقفل' : 'مثال'}
                        </button>
                      </div>
                    </div>

                    {open && (
                      <div className="exercise-guide-box" style={{ marginTop: 10 }}>
                        <div className="svg-stage">
                          <ExerciseIllustration type={drill.illustration} />
                          <a
                            href={`https://www.youtube.com/results?search_query=${encodeURIComponent(drill.youtubeQuery)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn btn-outline btn-sm"
                            style={{ marginTop: 8, fontSize: '0.75rem' }}
                          >
                            <ExternalLink size={12} /> فيديو شرح
                          </a>
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                          <ol className="steps-list">
                            {drill.steps.map((s, i) => (
                              <li key={i}>{s}</li>
                            ))}
                          </ol>
                          <div className="joint-callout">{drill.jointNote}</div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Day 6 Live EMOM Widget */}
      {day.type === 'emom' && (
        <EmomLiveWidget
          emomMinutes={day.emomMinutes}
          rounds={day.emomRoundsByPhase[viewPhase] || 3}
        />
      )}

      {/* Exercises List */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {day.exercises.map((ex) => (
          <ExerciseCard
            key={ex.id}
            ex={ex}
            phaseId={viewPhase}
            lastSession={getExerciseLastSession(state.exerciseHistory, ex.id)}
            onSaveExercise={(id, sets) => {
              onSaveExercise(id, sets, viewPhase);
              onShowToast(`اتحفظت مجموعات "${ex.nameAr}" ✓`);
            }}
            onTriggerTimer={triggerTimer}
          />
        ))}
      </div>
    </div>
  );
}
