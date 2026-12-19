import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Dumbbell,
  ExternalLink,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Timer,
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
  const minuteInRound = Math.floor((elapsed % 240) / 60);
  const secInMinute = 60 - (elapsed % 60);
  const currentTask = emomMinutes[minuteInRound] || emomMinutes[0];

  return (
    <div className="card card-warm">
      <div className="card-header" style={{ marginBottom: 10 }}>
        <div>
          <h3 className="card-title">
            <Clock size={18} color="#C85A32" /> مؤقّت الـ EMOM ({rounds * 4} دقيقة — {rounds} جولات)
          </h3>
          <p className="card-subtitle">نفّذ المطلوب أول الدقيقة وارتاح باقي الدقيقة</p>
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          <button
            type="button"
            className="btn btn-accent btn-sm"
            onClick={() => setRunning((r) => !r)}
          >
            {running ? <Pause size={14} /> : <Play size={14} />}
            {running ? 'إيقاف' : elapsed > 0 ? 'كمّل' : 'ابدأ'}
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            aria-label="تصفير EMOM"
            onClick={() => {
              setRunning(false);
              setElapsed(0);
            }}
          >
            <RotateCcw size={14} />
          </button>
        </div>
      </div>

      <div
        style={{
          background: '#FFFFFF',
          border: '1px solid #f0d3c4',
          borderRadius: 13,
          padding: 14,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          flexWrap: 'wrap',
        }}
      >
        <div>
          <span className="pill pill-accent">
            الجولة {currentRound}/{rounds} · الدقيقة {minuteInRound + 1}/٤
          </span>
          <div style={{ fontWeight: 800, fontSize: '1.02rem', marginTop: 6 }}>{currentTask.title}</div>
          <div style={{ fontSize: '0.82rem', color: '#57534E' }}>{currentTask.cue}</div>
        </div>
        <div style={{ textAlign: 'center', minWidth: 88 }}>
          <div style={{ fontSize: '0.73rem', color: '#78716C', fontWeight: 700 }}>باقي في الدقيقة</div>
          <div className="num" style={{ fontSize: '1.9rem', fontWeight: 900, color: '#C85A32', lineHeight: 1.1 }}>
            {elapsed >= totalSeconds ? 'انتهى!' : `${secInMinute} ث`}
          </div>
        </div>
      </div>
    </div>
  );
}

function ExerciseAccordionCard({
  ex,
  index,
  phaseId,
  isOpen,
  onToggleOpen,
  lastSession,
  onSaveExercise,
  onTriggerTimer,
}) {
  const numSets = ex.setsByPhase[phaseId] || 3;
  const [innerTab, setInnerTab] = useState('guide'); // 'guide' | 'log'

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

  return (
    <article className={`exercise-card ${isOpen ? 'open' : ''} ${loggedToday ? 'completed' : ''}`}>
      {/* Clean Compact Header Row */}
      <button
        type="button"
        className="exercise-summary-btn"
        aria-expanded={isOpen}
        onClick={onToggleOpen}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flex: 1, minWidth: 0 }}>
          <div className="ex-thumb" aria-hidden="true">
            <ExerciseIllustration type={ex.illustration} compact />
          </div>

          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
              <span style={{ fontWeight: 800, fontSize: '0.98rem', color: '#1A1816' }}>
                {index + 1}. {ex.nameAr}
              </span>
              {loggedToday && (
                <span className="pill pill-green">
                  <Check size={12} /> تم
                </span>
              )}
              {readyToProgress && !loggedToday && (
                <span className="pill pill-accent">
                  <Sparkles size={11} /> زوّد الوزن
                </span>
              )}
            </div>

            <div className="ex-meta-line">
              <span>
                {numSets === 1 ? 'مجموعة واحدة' : numSets === 2 ? 'مجموعتين' : `${numSets} مجموعات`} × {ex.reps}
              </span>
              {ex.restSec > 0 && <span>· راحة {ex.restSec} ث</span>}
              {ex.startSide && <span style={{ color: '#B45309' }}>· {ex.startSide}</span>}
            </div>
          </div>
        </div>

        <div style={{ color: '#57534E', flexShrink: 0 }}>
          {isOpen ? <ChevronUp size={19} /> : <ChevronDown size={19} />}
        </div>
      </button>

      {/* Focused Expanded Panel with 2 Simple Tabs */}
      {isOpen && (
        <div className="exercise-panel">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, paddingTop: 12, flexWrap: 'wrap' }}>
            <div className="segmented" style={{ maxWidth: 320 }}>
              <button
                type="button"
                className={`segmented-btn ${innerTab === 'guide' ? 'active' : ''}`}
                onClick={() => setInnerTab('guide')}
              >
                <BookOpen size={15} /> الشرح والمثال
              </button>
              <button
                type="button"
                className={`segmented-btn ${innerTab === 'log' ? 'active' : ''}`}
                onClick={() => setInnerTab('log')}
              >
                <Dumbbell size={15} /> سجّل أوزانك
              </button>
            </div>

            <span className="en-tag">{ex.nameEn}</span>
          </div>

          {readyToProgress && (
            <div className="joint-callout" style={{ background: '#dcfce7', borderRightColor: '#15803d' }}>
              <strong>وقت الزيادة يا بطل!</strong> آخر مرة جبت أعلى عدد عدّات بدون ألم — زوّد النهاردة ١ إلى ٢.٥ كجم.
            </div>
          )}

          {innerTab === 'guide' ? (
            <div className="exercise-guide-box">
              <div className="svg-stage">
                <ExerciseIllustration type={ex.illustration} />
                <div style={{ display: 'flex', gap: 6, marginTop: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
                  <a
                    href={`https://www.youtube.com/results?search_query=${encodeURIComponent(ex.youtubeQuery)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-outline btn-sm"
                  >
                    <ExternalLink size={13} /> فيديو شرح
                  </a>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() =>
                      onTriggerTimer(
                        ex.isTimed ? ex.durationSec : ex.restSec || 60,
                        ex.isTimed ? `ثبات: ${ex.nameAr}` : `راحة: ${ex.nameAr}`
                      )
                    }
                  >
                    <Clock size={13} /> {ex.isTimed ? `${ex.durationSec} ث` : `راحة ${ex.restSec || 60} ث`}
                  </button>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <ol className="steps-list">
                  {ex.steps.map((step, i) => (
                    <li key={i}>{step}</li>
                  ))}
                </ol>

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
                      ابعد عن الغلطة دي:
                    </strong>{' '}
                    {ex.mistake}
                  </div>
                )}

                <div style={{ fontSize: '0.8rem', color: '#57534E' }}>
                  <strong>الوزن المقترح:</strong> {ex.weightHint}
                  {phaseId === 2 && ex.phase2Upgrade ? ` · تطوير م٢: ${ex.phase2Upgrade}` : ''}
                  {phaseId === 3 && ex.phase3Upgrade ? ` · تطوير م٣: ${ex.phase3Upgrade}` : ''}
                </div>
              </div>
            </div>
          ) : (
            <div className="set-logger">
              {lastSession && (
                <div style={{ fontSize: '0.8rem', color: '#57534E' }}>
                  <strong>آخر مرة ({lastSession.date}):</strong>{' '}
                  {lastSession.sets
                    .map((s) => `${s.weight ? `${s.weight} كجم × ` : ''}${s.reps}${ex.isTimed ? 'ث' : ''}`)
                    .join(' | ')}
                </div>
              )}

              {sets.map((row, idx) => (
                <div key={idx} className="set-row">
                  <div style={{ fontWeight: 800, fontSize: '0.82rem', paddingBottom: 7 }}>مج {idx + 1}</div>
                  <div>
                    <label>الوزن (كجم)</label>
                    <input
                      type="number"
                      step="0.5"
                      min="0"
                      className="input-compact"
                      placeholder="٠"
                      value={row.weight}
                      onChange={(e) => updateSetField(idx, 'weight', e.target.value)}
                    />
                  </div>
                  <div>
                    <label>{ex.isTimed ? 'ثانية' : 'عدّات'}</label>
                    <input
                      type="number"
                      min="1"
                      className="input-compact"
                      value={row.reps}
                      onChange={(e) => updateSetField(idx, 'reps', e.target.value)}
                    />
                  </div>
                  <div>
                    <label>ألم (٠–١٠)</label>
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
                    <Clock size={13} /> راحة
                  </button>
                </div>
              ))}

              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 4 }}>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => onSaveExercise(ex.id, sets)}
                >
                  <Check size={15} /> احفظ المجموعات
                </button>
              </div>
            </div>
          )}
        </div>
      )}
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
  const [openExerciseId, setOpenExerciseId] = useState(null);
  const [showTimer, setShowTimer] = useState(false);
  const [timerTrigger, setTimerTrigger] = useState({ key: 0, sec: 60, label: 'مؤقّت الراحة والثبات' });

  const day = WORKOUT_DAYS.find((d) => d.dayNumber === selectedDay) || WORKOUT_DAYS[0];

  useEffect(() => {
    setViewPhase(autoPhase);
  }, [autoPhase]);

  useEffect(() => {
    // Open the first exercise automatically when switching days so the screen stays calm & focused
    setOpenExerciseId(day.exercises[0]?.id || null);
  }, [selectedDay]);

  const warmupDoneIds = todayLog.warmupDoneIds || [];

  const toggleWarmupItem = (id) => {
    const exists = warmupDoneIds.includes(id);
    const next = exists ? warmupDoneIds.filter((x) => x !== id) : [...warmupDoneIds, id];
    onUpdateDaily({ warmupDoneIds: next });
  };

  const triggerTimer = (sec, label) => {
    setShowTimer(true);
    setTimerTrigger((prev) => ({ key: prev.key + 1, sec, label }));
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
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

      {/* Compact Phase Segmented Bar */}
      <div className="segmented" aria-label="اختيار المرحلة">
        {PHASES.map((p) => (
          <button
            key={p.id}
            type="button"
            className={`segmented-btn ${viewPhase === p.id ? 'active' : ''}`}
            onClick={() => {
              setViewPhase(p.id);
              if (p.id !== autoPhase) onChangeWeek(p.startWeek);
            }}
          >
            م{p.id} · {p.shortName}
          </button>
        ))}
      </div>

      {/* On-Demand Sticky Timer */}
      {showTimer && (
        <TimerBar
          floating
          initialSec={timerTrigger.sec}
          label={timerTrigger.label}
          autoStartKey={timerTrigger.key}
          onClose={() => setShowTimer(false)}
        />
      )}

      {/* Clean Day Header */}
      <section className="card" style={{ padding: 18 }}>
        <div className="card-header" style={{ marginBottom: 8 }}>
          <div>
            <div style={{ fontSize: '0.8rem', color: '#0F6B56', fontWeight: 800, marginBottom: 2 }}>
              اليوم {day.dayNumber} ({day.egyptDay}) · {day.durationByPhase[viewPhase]} · {day.intensity}
            </div>
            <h2 style={{ margin: 0, fontSize: '1.22rem', fontWeight: 900 }}>{day.title}</h2>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setShowTimer((s) => !s)}
            >
              <Timer size={15} /> {showTimer ? 'إخفاء المؤقّت' : 'مؤقّت الراحة'}
            </button>
            <button
              type="button"
              className={`btn btn-sm ${todayLog.workoutDone && todayLog.workoutDay === day.dayNumber ? 'btn-secondary' : 'btn-primary'}`}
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
              <CheckCircle2 size={16} />
              {todayLog.workoutDone && todayLog.workoutDay === day.dayNumber ? 'خلصت ✓' : 'إنهاء التمرينة'}
            </button>
          </div>
        </div>

        <p style={{ margin: 0, fontSize: '0.86rem', color: '#57534E' }}>{day.coachIntro}</p>
      </section>

      {/* Collapsible Warm-Up Card */}
      {day.needsWarmup && (
        <section className="card" style={{ padding: 16 }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
              flexWrap: 'wrap',
            }}
          >
            <div>
              <div style={{ fontWeight: 800, fontSize: '0.94rem' }}>
                الإحماء قبل الأوزان (٤ دقايق) · <span className="num" style={{ color: '#0F6B56' }}>{warmupDoneIds.length}/{WARMUP_DRILLS.length}</span>
              </div>
              <div style={{ fontSize: '0.78rem', color: '#57534E' }}>
                بيفك يمين الضهر ويجهّز الكتف الشمال
              </div>
            </div>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => setWarmupExpanded((e) => !e)}
            >
              {warmupExpanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
              {warmupExpanded ? 'إخفاء' : 'افتح الإحماء'}
            </button>
          </div>

          {warmupExpanded && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 12 }}>
              {WARMUP_DRILLS.map((drill) => {
                const done = warmupDoneIds.includes(drill.id);
                const open = activeWarmupId === drill.id;
                return (
                  <div key={drill.id} className={`check-row ${done ? 'done' : ''}`}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
                      <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', flex: 1 }}>
                        <input
                          type="checkbox"
                          checked={done}
                          onChange={() => toggleWarmupItem(drill.id)}
                          style={{ width: 18, height: 18, accentColor: '#0F6B56' }}
                        />
                        <div>
                          <div style={{ fontWeight: 800, fontSize: '0.9rem' }}>{drill.nameAr}</div>
                          <div style={{ fontSize: '0.76rem', color: '#57534E' }}>{drill.reps}</div>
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
                      <div className="exercise-guide-box">
                        <div className="svg-stage">
                          <ExerciseIllustration type={drill.illustration} />
                          <a
                            href={`https://www.youtube.com/results?search_query=${encodeURIComponent(drill.youtubeQuery)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn btn-outline btn-sm"
                            style={{ marginTop: 8 }}
                          >
                            <ExternalLink size={12} /> فيديو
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

      {/* Streamlined Accordion Exercise List */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {day.exercises.map((ex, idx) => (
          <ExerciseAccordionCard
            key={ex.id}
            ex={ex}
            index={idx}
            phaseId={viewPhase}
            isOpen={openExerciseId === ex.id}
            onToggleOpen={() => setOpenExerciseId((prev) => (prev === ex.id ? null : ex.id))}
            lastSession={getExerciseLastSession(state.exerciseHistory, ex.id)}
            onSaveExercise={(id, sets) => {
              onSaveExercise(id, sets, viewPhase);
              onShowToast(`اتحفظت مجموعات "${ex.nameAr}" ✓`);
              // Automatically advance to the next exercise for effortless flow!
              const nextEx = day.exercises[idx + 1];
              if (nextEx) setOpenExerciseId(nextEx.id);
            }}
            onTriggerTimer={triggerTimer}
          />
        ))}
      </div>
    </div>
  );
}
