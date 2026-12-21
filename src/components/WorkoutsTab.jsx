import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  ExternalLink,
  FlaskConical,
  ListChecks,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { usePlan } from '../data/plansRegistry';
import {
  getDailyLog,
  getExerciseLastSession,
  getPhaseFromWeek,
  getTodayKey,
  shouldIncreaseWeight,
} from '../utils/storage';
import {
  buildWorkoutDonePatch,
  getDayWorkoutProgress,
  isSetDone,
} from '../utils/workoutCompletion';
import { getLibraryForPlan } from '../data/exerciseLibrary';
import ExerciseIllustration from './ExerciseIllustration';
import ExerciseLibraryPanel from './ExerciseLibraryPanel';

function EmomCard({ emomMinutes, rounds }) {
  const totalSeconds = rounds * 4 * 60;
  const [elapsed, setElapsed] = useState(0);
  const [running, setRunning] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!running) return undefined;
    ref.current = setInterval(() => {
      setElapsed((prev) => {
        if (prev + 1 >= totalSeconds) {
          clearInterval(ref.current);
          setRunning(false);
          return totalSeconds;
        }
        return prev + 1;
      });
    }, 1000);
    return () => clearInterval(ref.current);
  }, [running, totalSeconds]);

  const currentRound = Math.min(rounds, Math.floor(elapsed / 240) + 1);
  const minIdx = Math.floor((elapsed % 240) / 60);
  const secLeft = 60 - (elapsed % 60);
  const task = emomMinutes[minIdx] || emomMinutes[0];

  return (
    <section className="q-card q-card-tight">
      <div className="q-section-head">
        <div>
          <span className="q-pill q-pill-emerald">
            EMOM · الجولة {currentRound} من {rounds} · دقيقة {minIdx + 1}
          </span>
          <div style={{ fontWeight: 700, fontSize: '0.98rem', marginTop: 6 }}>{task.title}</div>
          <p className="q-quiet">{task.cue}</p>
        </div>
        <div style={{ textAlign: 'center', minWidth: 72 }}>
          <div className="num" style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--emerald)', lineHeight: 1 }}>
            {elapsed >= totalSeconds ? 'تم!' : `${secLeft}`}
          </div>
          <div className="q-quiet" style={{ fontSize: '0.72rem' }}>ثانية</div>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 8 }}>
        <button type="button" className="q-btn q-btn-primary q-btn-sm" onClick={() => setRunning((r) => !r)}>
          {running ? <Pause size={14} /> : <Play size={14} />}
          {running ? 'إيقاف' : elapsed > 0 ? 'كمّل' : 'ابدأ الـ EMOM'}
        </button>
        <button
          type="button"
          className="q-btn q-btn-subtle q-btn-sm"
          aria-label="تصفير EMOM"
          onClick={() => {
            setRunning(false);
            setElapsed(0);
          }}
        >
          <RotateCcw size={14} />
        </button>
      </div>
    </section>
  );
}

function ExerciseMinimalRow({
  ex,
  index,
  phaseId,
  isOpen,
  onToggleOpen,
  lastSession,
  onSaveExercise,
  onStartTimer,
  onNextExercise,
  hasNext,
}) {
  const numSets = ex.setsByPhase[phaseId] || 3;
  const { EXERCISE_SCIENCE } = usePlan();
  const science = EXERCISE_SCIENCE[ex.id];
  const [showGuide, setShowGuide] = useState(true);
  const [guideTab, setGuideTab] = useState('form'); // 'form' | 'science'
  const [animPaused, setAnimPaused] = useState(false);

  const makeSets = () =>
    Array.from({ length: numSets }).map((_, i) => {
      const prev = lastSession?.sets?.[i];
      const alreadyToday = lastSession?.date === getTodayKey();
      return {
        weight: prev?.weight ?? '',
        reps: prev?.reps ?? (ex.isTimed ? ex.durationSec : ex.targetTopRep ? ex.targetTopRep - 2 : 10),
        pain: prev?.pain ?? 0,
        done: Boolean(alreadyToday && isSetDone(prev)),
      };
    });

  const [sets, setSets] = useState(makeSets);
  const lastSessionSig = lastSession ? JSON.stringify(lastSession) : '';

  // Re-sync whenever exercise, phase, OR saved history updates (e.g. after GuidedSessionFlow finishes!)
  useEffect(() => {
    setSets(makeSets());
  }, [ex.id, phaseId, lastSessionSig]);

  const readyToProgress = shouldIncreaseWeight(lastSession, ex.targetTopRep);
  const doneCount = sets.filter((s) => s.done).length;
  const allDone = doneCount === sets.length && sets.length > 0;

  const updateField = (idx, field, val) => {
    setSets((prev) => prev.map((row, i) => (i === idx ? { ...row, [field]: val } : row)));
  };

  const toggleSetDone = (idx) => {
    const nextSets = sets.map((row, i) => (i === idx ? { ...row, done: !row.done } : row));
    setSets(nextSets);

    // Always persist so both checking AND unchecking the final set stay in sync
    onSaveExercise(ex.id, nextSets);

    if (!sets[idx].done && (ex.restSec > 0 || ex.isTimed)) {
      const duration = ex.restSec > 0 ? ex.restSec : 45;
      onStartTimer(duration, `راحة بعد مجموعة ${idx + 1}`);
    }
  };

  const setsLabel =
    numSets === 1 ? 'مجموعة واحدة' : numSets === 2 ? 'مجموعتين' : `${numSets} مجموعات`;

  return (
    <article className={`q-ex-item ${isOpen ? 'open' : ''} ${allDone ? 'done' : ''}`}>
      <button type="button" className="q-ex-trigger" aria-expanded={isOpen} onClick={onToggleOpen}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flex: 1, minWidth: 0 }}>
          <div className="q-ex-thumb" aria-hidden="true">
            <ExerciseIllustration type={ex.illustration} compact />
          </div>
          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
              <span style={{ fontWeight: 700, fontSize: '0.94rem' }}>
                {index + 1}. {ex.nameAr}
              </span>
              {readyToProgress && !allDone && (
                <span className="q-pill q-pill-emerald">
                  <Sparkles size={11} /> زوّد الوزن
                </span>
              )}
            </div>
            <div className="q-quiet" style={{ marginTop: 2 }}>
              {setsLabel} × {ex.reps}
              {ex.startSide ? ` · ${ex.startSide}` : ''}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
          <span className={`q-check-circle ${allDone ? 'checked' : ''}`} aria-hidden="true">
            <Check size={13} />
          </span>
          <span style={{ color: 'var(--quiet)' }}>
            {isOpen ? <ChevronUp size={17} /> : <ChevronDown size={17} />}
          </span>
        </div>
      </button>

      {isOpen && (
        <div className="q-ex-body">
          {/* Quick Header Controls */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, paddingTop: 12, flexWrap: 'wrap' }}>
            <span className="en-sub">{ex.nameEn}</span>
            <div style={{ display: 'flex', gap: 6 }}>
              {ex.isTimed && (
                <button
                  type="button"
                  className="q-btn q-btn-subtle q-btn-sm"
                  onClick={() => onStartTimer(ex.durationSec, ex.nameAr)}
                >
                  <Clock size={13} /> ثبات {ex.durationSec} ث
                </button>
              )}
              <button
                type="button"
                className="q-btn q-btn-subtle q-btn-sm"
                onClick={() => setShowGuide((g) => !g)}
              >
                {showGuide ? 'إخفاء المعاينة والشرح' : 'معاينة متحركة وشرح علمي'}
              </button>
            </div>
          </div>

          {readyToProgress && (
            <div className="q-note-line">
              <strong>وقت التدرج العلمي:</strong> آخر مرة جبت أعلى عدّات بدون ألم — زوّد النهاردة ١ إلى ٢.٥ كجم.
            </div>
          )}

          {/* Animated Preview + Scientific Guide Panel */}
          {showGuide && (
            <div className="q-guide-box">
              {/* Live Animated Preview Stage */}
              <div className="q-anim-stage">
                <div className="q-anim-meta-bar">
                  <span className="q-pill q-pill-emerald">
                    معاينة حركة حية
                  </span>
                  <button
                    type="button"
                    className="q-btn q-btn-subtle q-btn-sm"
                    onClick={() => setAnimPaused((p) => !p)}
                  >
                    {animPaused ? <Play size={12} /> : <Pause size={12} />}
                    {animPaused ? 'تشغيل' : 'إيقاف'}
                  </button>
                </div>

                <ExerciseIllustration
                  type={ex.illustration}
                  animated
                  paused={animPaused}
                />

                {science?.tempo && (
                  <div className="q-quiet" style={{ textAlign: 'center', fontWeight: 600 }}>
                    الإيقاع: <span style={{ color: 'var(--ink)' }}>{science.tempo}</span>
                  </div>
                )}
              </div>

              {/* Clean 2-Tab Inner Switcher: Form vs Science */}
              <div className="q-segmented">
                <button
                  type="button"
                  className={`q-seg-btn ${guideTab === 'form' ? 'active' : ''}`}
                  onClick={() => setGuideTab('form')}
                  style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 5 }}
                >
                  <ListChecks size={14} /> طريقة الأداء والتنفس
                </button>
                <button
                  type="button"
                  className={`q-seg-btn ${guideTab === 'science' ? 'active' : ''}`}
                  onClick={() => setGuideTab('science')}
                  style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 5 }}
                >
                  <FlaskConical size={14} /> الأساس العلمي والعضلات
                </button>
              </div>

              {guideTab === 'form' ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <ol className="q-steps">
                    {ex.steps.map((s, i) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ol>

                  {science?.breathing && (
                    <div className="q-note-line">
                      <strong>التنفس الصحيح:</strong> {science.breathing}
                    </div>
                  )}

                  {ex.mistake && (
                    <div className="q-note-warn">
                      <strong>ابعد عن الغلطة دي:</strong> {ex.mistake}
                    </div>
                  )}

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <span className="q-quiet">
                      <strong>الوزن:</strong> {ex.weightHint}
                    </span>
                    <a
                      href={`https://www.youtube.com/results?search_query=${encodeURIComponent(ex.youtubeQuery)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="q-btn q-btn-subtle q-btn-sm"
                    >
                      <ExternalLink size={13} /> فيديو شرح
                    </a>
                  </div>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {science && (
                    <>
                      <div className="q-sci-grid">
                        <div className="q-sci-item">
                          <span className="q-sci-label">العضلات الأساسية المستهدفة</span>
                          <span className="q-sci-val">{science.musclesPrimary}</span>
                        </div>
                        <div className="q-sci-item">
                          <span className="q-sci-label">العضلات المساعدة والمثبّتة</span>
                          <span className="q-sci-val">{science.musclesSecondary}</span>
                        </div>
                        <div className="q-sci-item">
                          <span className="q-sci-label">شدة المجهود العلمي (RPE)</span>
                          <span className="q-sci-val">{science.rpe}</span>
                        </div>
                        <div className="q-sci-item">
                          <span className="q-sci-label">الإيقاع العصبي العضلي (Tempo)</span>
                          <span className="q-sci-val">{science.tempo}</span>
                        </div>
                      </div>

                      <div className="q-note-line">
                        <strong>ليه التمرين ده علمياً في خطتك؟</strong> {science.scienceWhy}
                      </div>
                    </>
                  )}

                  <div className="q-note-warn">
                    <strong>حماية الكتف والضهر:</strong> {ex.jointNote}
                  </div>

                  {(phaseId === 2 && ex.phase2Upgrade) || (phaseId === 3 && ex.phase3Upgrade) ? (
                    <p className="q-quiet">
                      <strong>تدرج المرحلة {phaseId}:</strong>{' '}
                      {phaseId === 2 ? ex.phase2Upgrade : ex.phase3Upgrade}
                    </p>
                  ) : null}
                </div>
              )}
            </div>
          )}

          {/* Effortless Tap-to-Complete Set Rows */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div className="q-set-head">
              <span>مج</span>
              <span style={{ textAlign: 'center' }}>الوزن (كجم)</span>
              <span style={{ textAlign: 'center' }}>{ex.isTimed ? 'ثانية' : 'العدّات'}</span>
              <span style={{ textAlign: 'center' }}>الألم</span>
              <span style={{ textAlign: 'center' }}>تم</span>
            </div>

            {sets.map((row, idx) => (
              <div key={idx} className={`q-set-row ${row.done ? 'set-done' : ''}`}>
                <span className="num" style={{ fontWeight: 700, fontSize: '0.82rem', paddingRight: 4 }}>
                  {idx + 1}
                </span>
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  placeholder="—"
                  className="q-input-mini num"
                  value={row.weight}
                  onChange={(e) => updateField(idx, 'weight', e.target.value)}
                />
                <input
                  type="number"
                  min="1"
                  className="q-input-mini num"
                  value={row.reps}
                  onChange={(e) => updateField(idx, 'reps', e.target.value)}
                />
                <input
                  type="number"
                  min="0"
                  max="10"
                  className="q-input-mini num"
                  value={row.pain}
                  onChange={(e) => updateField(idx, 'pain', e.target.value)}
                />
                <button
                  type="button"
                  aria-label={`إتمام المجموعة ${idx + 1}`}
                  className={`q-check-circle ${row.done ? 'checked' : ''}`}
                  style={{ margin: '0 auto' }}
                  onClick={() => toggleSetDone(idx)}
                >
                  <Check size={13} />
                </button>
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <span className="q-quiet">
              اضغط ✓ على كل مجموعة عشان تتحفظ ويبدأ مؤقّت الراحة تلقائياً
            </span>
            {allDone && hasNext && (
              <button type="button" className="q-btn q-btn-primary q-btn-sm" onClick={onNextExercise}>
                التمرين اللي بعده ←
              </button>
            )}
          </div>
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
  onToggleWorkoutDay,
  onSaveExercise,
  onChangeWeek,
  onStartTimer,
  onStartWorkoutFlow,
  onShowToast,
}) {
  const { EXERCISE_SCIENCE, PHASES, USER_PROFILE, WARMUP_DRILLS, WORKOUT_DAYS } = usePlan();
  const planId = USER_PROFILE?.planId || 'male_main';
  const libraryCount = getLibraryForPlan(planId).length;
  const [workoutSubTab, setWorkoutSubTab] = useState('plan'); // 'plan' | 'library'
  const todayLog = getDailyLog(state);
  const autoPhase = getPhaseFromWeek(state.currentWeek);
  const [viewPhase, setViewPhase] = useState(autoPhase);
  const [warmupOpen, setWarmupOpen] = useState(false);
  const [openWarmupId, setOpenWarmupId] = useState(null);
  const [openExerciseId, setOpenExerciseId] = useState(null);

  const day = WORKOUT_DAYS.find((d) => d.dayNumber === selectedDay) || WORKOUT_DAYS[0];

  useEffect(() => {
    setViewPhase(autoPhase);
  }, [autoPhase]);

  useEffect(() => {
    setOpenExerciseId(day.exercises[0]?.id || null);
  }, [selectedDay]);

  const [phasePickerOpen, setPhasePickerOpen] = useState(false);
  const currentPhaseObj = PHASES.find((p) => p.id === viewPhase) || PHASES[0];

  const warmupDoneIds = todayLog.warmupDoneIds || [];
  const toggleWarmup = (id) => {
    const next = warmupDoneIds.includes(id)
      ? warmupDoneIds.filter((x) => x !== id)
      : [...warmupDoneIds, id];
    onUpdateDaily({ warmupDoneIds: next });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Clean Top Switcher: Weekly Plan vs Scientific Exercise Library */}
      <div className="q-segmented">
        <button
          type="button"
          className={`q-seg-btn ${workoutSubTab === 'plan' ? 'active' : ''}`}
          onClick={() => setWorkoutSubTab('plan')}
        >
          جدول الأسبوع
        </button>
        <button
          type="button"
          className={`q-seg-btn ${workoutSubTab === 'library' ? 'active' : ''}`}
          onClick={() => setWorkoutSubTab('library')}
        >
          مكتبة التمارين ({libraryCount})
        </button>
      </div>

      {workoutSubTab === 'library' ? (
        <ExerciseLibraryPanel
          planId={planId}
          currentWeek={state.currentWeek}
          onStartTimer={onStartTimer}
        />
      ) : (
        <>
      {/* Clean 7-Day Strip */}
      <div className="q-day-strip" role="tablist" aria-label="أيام الأسبوع">
        {WORKOUT_DAYS.map((d) => {
          const dProg = getDayWorkoutProgress(d, viewPhase, state.exerciseHistory, todayLog);
          return (
            <button
              key={d.dayNumber}
              type="button"
              role="tab"
              aria-selected={d.dayNumber === selectedDay}
              className={`q-day-btn ${d.dayNumber === selectedDay ? 'active' : ''}`}
              onClick={() => onSelectDay(d.dayNumber)}
            >
              <span className="q-day-num" style={{ display: 'inline-flex', alignItems: 'center', gap: 2 }}>
                {dProg.isCompleted ? <Check size={12} color={d.dayNumber === selectedDay ? 'currentColor' : 'var(--emerald)'} /> : d.dayNumber}
              </span>
              <span className="q-day-label">{d.egyptDay}</span>
            </button>
          );
        })}
      </div>

      {/* Focused Session Hero — Phase Switcher tucked cleanly into on-demand eyebrow chip */}
      {(() => {
        const dayProgress = getDayWorkoutProgress(day, viewPhase, state.exerciseHistory, todayLog);
        return (
          <section className="q-card q-card-tight" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
              <button
                type="button"
                className={`q-action-chip ${phasePickerOpen ? 'active' : ''}`}
                aria-expanded={phasePickerOpen}
                onClick={() => setPhasePickerOpen((v) => !v)}
              >
                <span>م{currentPhaseObj.id} · {currentPhaseObj.shortName}</span>
                {phasePickerOpen ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
              </button>
              <span className="q-quiet num">
                {dayProgress.isCompleted
                  ? `مكتمل ✓ · ${day.durationByPhase[viewPhase]}`
                  : dayProgress.completedExercises > 0
                  ? `${dayProgress.completedExercises}/${dayProgress.totalExercises} تمارين · ${day.durationByPhase[viewPhase]}`
                  : `${day.durationByPhase[viewPhase]} · ${day.intensity}`}
              </span>
            </div>

            {/* Low-frequency Phase Switcher — Revealed Only When Tapped */}
            {phasePickerOpen && (
              <div className="q-segmented">
                {PHASES.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    className={`q-seg-btn ${viewPhase === p.id ? 'active' : ''}`}
                    onClick={() => {
                      setViewPhase(p.id);
                      if (p.id !== autoPhase) onChangeWeek(p.startWeek);
                      setPhasePickerOpen(false);
                    }}
                  >
                    م{p.id} · {p.shortName}
                  </button>
                ))}
              </div>
            )}

            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
              <div style={{ minWidth: 0 }}>
                <h1 className="q-page-title">{day.title}</h1>
                <p className="q-quiet" style={{ lineHeight: 1.55, marginTop: 4 }}>
                  {day.coachIntro}
                </p>
              </div>

              <button
                type="button"
                className={`q-btn q-btn-sm ${
                  dayProgress.isCompleted ? 'q-btn-emerald' : 'q-btn-subtle'
                }`}
                style={{ flexShrink: 0 }}
                onClick={() => {
                  const mark = !dayProgress.isCompleted;
                  if (onToggleWorkoutDay) onToggleWorkoutDay(day.dayNumber, mark);
                  else onUpdateDaily(buildWorkoutDonePatch(todayLog, day.dayNumber, mark));
                  onShowToast(mark ? `عاش! خلّصت يوم ${day.dayNumber} ✓` : 'تم إلغاء علامة الإتمام');
                }}
              >
                <Check size={15} />
                {dayProgress.isCompleted ? 'خلصت ✓' : 'تم'}
              </button>
            </div>

            <button
              type="button"
              className="q-btn q-btn-primary q-btn-full"
              onClick={() => onStartWorkoutFlow(day.dayNumber, viewPhase)}
            >
              <Play size={16} />
              <span>
                {dayProgress.isCompleted
                  ? `إعادة الجلسة (${day.durationByPhase[viewPhase]})`
                  : dayProgress.inProgress
                  ? `كمّل الجلسة (${dayProgress.completedExercises}/${dayProgress.totalExercises})`
                  : `ابدأ الجلسة خطوة بخطوة (${day.durationByPhase[viewPhase]})`}
              </span>
            </button>
          </section>
        );
      })()}

      {/* Collapsible Warm-Up Disclosure Bar */}
      {day.needsWarmup && (
        <section className="q-disclosure-card">
          <button
            type="button"
            className="q-disclosure-head"
            aria-expanded={warmupOpen}
            onClick={() => setWarmupOpen((o) => !o)}
          >
            <div>
              <div style={{ fontWeight: 700, fontSize: '0.88rem' }}>
                الإحماء قبل التمرين (٤ دقايق) · <span className="num" style={{ color: 'var(--emerald)' }}>{warmupDoneIds.length}/{WARMUP_DRILLS.length}</span>
              </div>
              <p className="q-quiet">
                {planId === 'doha_postpartum'
                  ? 'بيهيّأ الحوض والضهر والمفاصل بأمان قبل التمرين'
                  : 'بيفك يمين الضهر ويريّح الكتف الشمال قبل التمرين'}
              </p>
            </div>
            <span style={{ color: 'var(--quiet)' }}>
              {warmupOpen ? <ChevronUp size={17} /> : <ChevronDown size={17} />}
            </span>
          </button>

          {warmupOpen && (
            <div className="q-list" style={{ marginTop: 12 }}>
              {WARMUP_DRILLS.map((drill) => {
                const done = warmupDoneIds.includes(drill.id);
                const open = openWarmupId === drill.id;
                const sci = EXERCISE_SCIENCE[drill.id];
                return (
                  <div key={drill.id} className="q-list-row" style={{ flexDirection: 'column', alignItems: 'stretch' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                      <button
                        type="button"
                        style={{ display: 'flex', alignItems: 'center', gap: 10, textAlign: 'right', flex: 1 }}
                        onClick={() => toggleWarmup(drill.id)}
                      >
                        <span className={`q-check-circle ${done ? 'checked' : ''}`}>
                          <Check size={13} />
                        </span>
                        <div>
                          <div style={{ fontWeight: 600, fontSize: '0.88rem' }}>{drill.nameAr}</div>
                          <div className="q-quiet">{drill.reps}</div>
                        </div>
                      </button>

                      <div style={{ display: 'flex', gap: 6 }}>
                        <button
                          type="button"
                          className="q-btn q-btn-subtle q-btn-sm"
                          onClick={() => onStartTimer(drill.durationSec, drill.nameAr)}
                        >
                          {drill.durationSec} ث
                        </button>
                        <button
                          type="button"
                          className="q-btn q-btn-ghost q-btn-sm"
                          onClick={() => setOpenWarmupId(open ? null : drill.id)}
                        >
                          {open ? 'أقفل' : 'معاينة'}
                        </button>
                      </div>
                    </div>

                    {open && (
                      <div className="q-guide-box" style={{ marginTop: 10 }}>
                        <div className="q-anim-stage">
                          <ExerciseIllustration type={drill.illustration} animated />
                          {sci?.tempo && (
                            <span className="q-quiet" style={{ fontWeight: 600 }}>
                              {sci.tempo}
                            </span>
                          )}
                        </div>
                        <ol className="q-steps">
                          {drill.steps.map((s, i) => (
                            <li key={i}>{s}</li>
                          ))}
                        </ol>
                        {sci?.breathing && (
                          <div className="q-note-line">
                            <strong>التنفس:</strong> {sci.breathing}
                          </div>
                        )}
                        {sci?.scienceWhy && (
                          <div className="q-note-line">
                            <strong>الفائدة العلمية:</strong> {sci.scienceWhy}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Day 6 EMOM Live Card */}
      {day.type === 'emom' && (
        <EmomCard emomMinutes={day.emomMinutes} rounds={day.emomRoundsByPhase[viewPhase] || 3} />
      )}

      {/* Focused Exercise List */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {day.exercises.map((ex, idx) => (
          <ExerciseMinimalRow
            key={ex.id}
            ex={ex}
            index={idx}
            phaseId={viewPhase}
            isOpen={openExerciseId === ex.id}
            onToggleOpen={() => setOpenExerciseId((prev) => (prev === ex.id ? null : ex.id))}
            lastSession={getExerciseLastSession(state.exerciseHistory, ex.id)}
            onSaveExercise={(id, sets) => onSaveExercise(id, sets, viewPhase, day.dayNumber)}
            onStartTimer={onStartTimer}
            hasNext={idx < day.exercises.length - 1}
            onNextExercise={() => {
              const next = day.exercises[idx + 1];
              if (next) setOpenExerciseId(next.id);
            }}
          />
        ))}
      </div>
        </>
      )}
    </div>
  );
}
