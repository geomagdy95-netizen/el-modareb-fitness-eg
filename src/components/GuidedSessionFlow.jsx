import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ExternalLink,
  FlaskConical,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  X,
} from 'lucide-react';
import { usePlan } from '../data/plansRegistry';
import { getDailyLog, getExerciseLastSession, getTodayKey, shouldIncreaseWeight } from '../utils/storage';
import {
  buildWorkoutDonePatch,
  getDayWorkoutProgress,
  isSetDone,
} from '../utils/workoutCompletion';
import ExerciseIllustration from './ExerciseIllustration';

function playSoftChime() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.16);
    gain.gain.setValueAtTime(0.13, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.45);
  } catch {
    // Optional sound
  }
}

function CountdownRing({ seconds, total, label }) {
  const radius = 58;
  const circ = 2 * Math.PI * radius;
  const pct = total > 0 ? Math.max(0, Math.min(1, seconds / total)) : 0;
  const offset = circ * (1 - pct);
  const mins = String(Math.floor(seconds / 60)).padStart(2, '0');
  const secs = String(seconds % 60).padStart(2, '0');

  return (
    <div style={{ position: 'relative', width: 144, height: 144, display: 'grid', placeItems: 'center', margin: '0 auto' }}>
      <svg width="144" height="144" viewBox="0 0 144 144" style={{ transform: 'rotate(-90deg)' }}>
        <circle cx="72" cy="72" r={radius} fill="none" stroke="var(--subtle)" strokeWidth="8" />
        <circle
          cx="72"
          cy="72"
          r={radius}
          fill="none"
          stroke="var(--emerald)"
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 0.35s linear' }}
        />
      </svg>
      <div style={{ position: 'absolute', textAlign: 'center' }}>
        <div className="num" style={{ fontSize: '2rem', fontWeight: 700, lineHeight: 1.1 }}>
          {mins}:{secs}
        </div>
        {label && <div className="q-quiet" style={{ fontSize: '0.74rem', marginTop: 2 }}>{label}</div>}
      </div>
    </div>
  );
}

/**
 * Full-screen Guided Mobile Session Player (inspired by NTC, Hevy, Fitbod & Kaia Health).
 * Supports TWO modes:
 *  - mode="workout": Pre-Check -> Warm-Up Flow -> Exercise-by-Exercise Flow -> Rest & Next-Up -> Summary
 *  - mode="back": 4-step Guided 5-Minute Back Decompression Flow -> Summary
 */
export default function GuidedSessionFlow({
  open,
  mode = 'workout', // 'workout' | 'back'
  dayNumber = 1,
  phaseId = 1,
  state,
  onClose,
  onUpdateDaily,
  onSaveExercise,
  onSwitchToBackFlow,
  onShowToast,
}) {
  const { EMERGENCY_BACK_ROUTINE, EXERCISE_SCIENCE, USER_PROFILE, WARMUP_DRILLS, WORKOUT_DAYS } = usePlan();

  const day = useMemo(
    () => WORKOUT_DAYS.find((d) => d.dayNumber === dayNumber) || WORKOUT_DAYS[0],
    [dayNumber, WORKOUT_DAYS]
  );

  // Build ordered flow stages
  // Workout stages: 'precheck' -> 'warmup' (optional) -> 'exercise' <-> 'rest' -> 'summary'
  // Back stages: 'back-step' -> 'summary'
  const [stage, setStage] = useState(mode === 'back' ? 'back-step' : 'precheck');
  const [warmupIdx, setWarmupIdx] = useState(0);
  const [exIdx, setExIdx] = useState(0);
  const [setIdx, setSetIdx] = useState(0);
  const [backIdx, setBackIdx] = useState(0);

  // Elapsed session clock
  const [elapsedSec, setElapsedSec] = useState(0);

  // Pre-check joint state
  const [preShoulder, setPreShoulder] = useState(1);
  const [preBack, setPreBack] = useState(1);

  // Active set controls (hands-busy steppers)
  const [weight, setWeight] = useState(0);
  const [reps, setReps] = useState(10);
  const [setPain, setSetPain] = useState(0);
  const [sessionSetsLog, setSessionSetsLog] = useState({}); // { exId: [{weight, reps, pain, done}] }
  const [totalSetsCompleted, setTotalSetsCompleted] = useState(0);

  // Countdown timer shared for timed drills, warm-ups, back steps, and rest screens
  const [timerSec, setTimerSec] = useState(0);
  const [timerTotal, setTimerTotal] = useState(60);
  const [timerRunning, setTimerRunning] = useState(false);

  // Info drawer inside active exercise
  const [infoOpen, setInfoOpen] = useState(false);

  const timerRef = useRef(null);
  const clockRef = useRef(null);

  // Reset or resume in-progress workout cleanly when opened
  useEffect(() => {
    if (!open) return;
    setElapsedSec(0);
    setWarmupIdx(0);
    setBackIdx(0);
    setInfoOpen(false);
    const todayLog = getDailyLog(state);
    setPreShoulder(todayLog.shoulderPain ?? 1);
    setPreBack(todayLog.backTightness ?? 1);

    if (mode === 'back') {
      setExIdx(0);
      setSetIdx(0);
      setSessionSetsLog({});
      setTotalSetsCompleted(0);
      setStage('back-step');
      const firstDur = EMERGENCY_BACK_ROUTINE[0].durationSec;
      setTimerSec(firstDur);
      setTimerTotal(firstDur);
      setTimerRunning(false);
      return;
    }

    const todayKey = getTodayKey();
    const prog = getDayWorkoutProgress(day, phaseId, state.exerciseHistory, todayLog, todayKey);

    if (prog.inProgress) {
      // Resume from the first incomplete exercise/set without losing already completed sets
      const hydrated = {};
      let resumeExIdx = 0;
      let resumeSetIdx = 0;
      let foundResume = false;
      let alreadyDoneSets = 0;

      day.exercises.forEach((ex, idx) => {
        const reqSets = ex.setsByPhase?.[phaseId] || 3;
        const todayEntry = (state.exerciseHistory?.[ex.id] || []).find((e) => e.date === todayKey);
        const saved = Array.isArray(todayEntry?.sets) ? todayEntry.sets : [];
        const doneList = saved.filter((s) => isSetDone(s)).map((s) => ({ ...s, done: true }));
        if (doneList.length > 0) {
          hydrated[ex.id] = doneList;
          alreadyDoneSets += doneList.length;
        }
        if (!foundResume && doneList.length < reqSets) {
          resumeExIdx = idx;
          resumeSetIdx = doneList.length;
          foundResume = true;
        }
      });

      setSessionSetsLog(hydrated);
      setTotalSetsCompleted(alreadyDoneSets);
      setExIdx(resumeExIdx);
      setSetIdx(resumeSetIdx);
      setStage('exercise');
      setTimerRunning(false);
    } else {
      setSessionSetsLog({});
      setTotalSetsCompleted(0);
      setExIdx(0);
      setSetIdx(0);
      setStage('precheck');
      setTimerRunning(false);
    }
  }, [open, mode, dayNumber, phaseId]);

  // Session elapsed clock
  useEffect(() => {
    if (!open || stage === 'summary') return undefined;
    clockRef.current = setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => clearInterval(clockRef.current);
  }, [open, stage]);

  // Keep phone screen awake during active workout / back release flow (Wake Lock API)
  useEffect(() => {
    if (!open || typeof navigator === 'undefined' || !('wakeLock' in navigator)) return undefined;
    let sentinel = null;
    let active = true;

    const acquireWakeLock = async () => {
      try {
        if (!active || document.visibilityState !== 'visible') return;
        sentinel = await navigator.wakeLock.request('screen');
      } catch {
        // Silently ignore on unsupported browsers / low-battery mode
      }
    };

    acquireWakeLock();
    const onVis = () => {
      if (document.visibilityState === 'visible') acquireWakeLock();
    };
    document.addEventListener('visibilitychange', onVis);

    return () => {
      active = false;
      document.removeEventListener('visibilitychange', onVis);
      if (sentinel) {
        sentinel.release().catch(() => {});
      }
    };
  }, [open]);

  // Allow Escape key to exit session flow cleanly on desktop
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  // Countdown ticker
  useEffect(() => {
    if (!timerRunning) return undefined;
    timerRef.current = setInterval(() => {
      setTimerSec((prev) => {
        if (prev <= 1) {
          clearInterval(timerRef.current);
          setTimerRunning(false);
          playSoftChime();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timerRef.current);
  }, [timerRunning]);

  // Load weight/reps defaults whenever active exercise or set changes
  const currentExercise = day.exercises[exIdx] || day.exercises[0];
  const currentNumSets = currentExercise?.setsByPhase?.[phaseId] || 3;

  useEffect(() => {
    if (!open || stage !== 'exercise' || !currentExercise) return;
    const last = getExerciseLastSession(state.exerciseHistory, currentExercise.id);
    const prevSet = sessionSetsLog[currentExercise.id]?.[setIdx - 1] || last?.sets?.[setIdx] || last?.sets?.[0];
    const defaultW = prevSet?.weight !== undefined && prevSet?.weight !== '' ? Number(prevSet.weight) : 0;
    const defaultR =
      prevSet?.reps ||
      (currentExercise.isTimed
        ? currentExercise.durationSec
        : currentExercise.targetTopRep
        ? currentExercise.targetTopRep - 2
        : 10);

    setWeight(defaultW);
    setReps(defaultR);
    setSetPain(0);

    if (currentExercise.isTimed) {
      setTimerSec(currentExercise.durationSec || 30);
      setTimerTotal(currentExercise.durationSec || 30);
      setTimerRunning(false);
    }
  }, [open, stage, exIdx, setIdx, currentExercise?.id]);

  if (!open) return null;

  const formatClock = (s) => {
    const m = String(Math.floor(s / 60)).padStart(2, '0');
    const sec = String(s % 60).padStart(2, '0');
    return `${m}:${sec}`;
  };

  // Progress percentage across the flow
  const totalWorkoutSteps = (day.needsWarmup ? WARMUP_DRILLS.length : 0) + day.exercises.length;
  const currentWorkoutStep =
    stage === 'precheck'
      ? 0
      : stage === 'warmup'
      ? warmupIdx + 1
      : stage === 'summary'
      ? totalWorkoutSteps
      : (day.needsWarmup ? WARMUP_DRILLS.length : 0) + exIdx + 1;

  const progressPct =
    mode === 'back'
      ? stage === 'summary'
        ? 100
        : Math.round(((backIdx + 1) / EMERGENCY_BACK_ROUTINE.length) * 100)
      : Math.round((currentWorkoutStep / Math.max(1, totalWorkoutSteps)) * 100);

  // Handlers
  const startWarmupAt = (idx) => {
    setWarmupIdx(idx);
    setStage('warmup');
    const dur = WARMUP_DRILLS[idx].durationSec;
    setTimerSec(dur);
    setTimerTotal(dur);
    setTimerRunning(false);
  };

  const handleBeginFromPrecheck = (skipWarmup = false) => {
    onUpdateDaily({ shoulderPain: preShoulder, backTightness: preBack });
    if (day.needsWarmup && !skipWarmup) {
      startWarmupAt(0);
    } else {
      setExIdx(0);
      setSetIdx(0);
      setStage('exercise');
    }
  };

  const handleNextWarmup = () => {
    setTimerRunning(false);
    if (warmupIdx + 1 < WARMUP_DRILLS.length) {
      startWarmupAt(warmupIdx + 1);
    } else {
      onUpdateDaily({ warmupDoneIds: WARMUP_DRILLS.map((w) => w.id) });
      setExIdx(0);
      setSetIdx(0);
      setStage('exercise');
    }
  };

  const handleCompleteSet = () => {
    setTimerRunning(false);
    const entry = {
      weight: weight > 0 ? weight : '',
      reps: currentExercise.isTimed ? currentExercise.durationSec : reps,
      pain: setPain,
      done: true,
    };
    const prevLogged = sessionSetsLog[currentExercise.id] || [];
    const updatedSets = [...prevLogged];
    const isNewSet = !updatedSets[setIdx];
    updatedSets[setIdx] = entry;
    const nextLog = { ...sessionSetsLog, [currentExercise.id]: updatedSets };
    setSessionSetsLog(nextLog);
    if (isNewSet) setTotalSetsCompleted((c) => c + 1);

    // Persist immediately to storage with dayNumber so WorkoutsTab & TodayTab stay in sync
    onSaveExercise(currentExercise.id, updatedSets, phaseId, day.dayNumber);

    const isLastSetOfEx = setIdx + 1 >= currentNumSets;
    const isLastEx = exIdx + 1 >= day.exercises.length;

    if (isLastSetOfEx && isLastEx) {
      const todayLog = getDailyLog(state);
      onUpdateDaily(buildWorkoutDonePatch(todayLog, day.dayNumber, true));
      setStage('summary');
      playSoftChime();
      return;
    }

    // Move to Rest & Next-Up screen
    const restDur = currentExercise.restSec > 0 ? currentExercise.restSec : 30;
    setTimerSec(restDur);
    setTimerTotal(restDur);
    setTimerRunning(true);
    setStage('rest');
  };

  const handleAdvanceAfterRest = () => {
    setTimerRunning(false);
    // Update the pain rating on the just-completed set if changed during rest
    if (setPain > 0 && sessionSetsLog[currentExercise.id]?.length) {
      const list = [...sessionSetsLog[currentExercise.id]];
      const targetIdx = Math.min(setIdx, list.length - 1);
      list[targetIdx] = { ...list[targetIdx], pain: setPain, done: true };
      setSessionSetsLog((prev) => ({ ...prev, [currentExercise.id]: list }));
      onSaveExercise(currentExercise.id, list, phaseId, day.dayNumber);
    }

    if (setIdx + 1 < currentNumSets) {
      setSetIdx((s) => s + 1);
    } else {
      setExIdx((e) => e + 1);
      setSetIdx(0);
    }
    setStage('exercise');
  };

  const handleNextBackStep = () => {
    setTimerRunning(false);
    if (backIdx + 1 < EMERGENCY_BACK_ROUTINE.length) {
      const next = backIdx + 1;
      setBackIdx(next);
      const dur = EMERGENCY_BACK_ROUTINE[next].durationSec;
      setTimerSec(dur);
      setTimerTotal(dur);
    } else {
      onUpdateDaily({ backReleaseDone: true });
      setStage('summary');
      playSoftChime();
    }
  };

  // Next up metadata for Rest screen
  const nextUpIsSameEx = setIdx + 1 < currentNumSets;
  const nextExObj = nextUpIsSameEx ? currentExercise : day.exercises[exIdx + 1];
  const currentScience = currentExercise ? EXERCISE_SCIENCE[currentExercise.id] : null;
  const readyToProgress = currentExercise
    ? shouldIncreaseWeight(getExerciseLastSession(state.exerciseHistory, currentExercise.id), currentExercise.targetTopRep)
    : false;

  return (
    <div className="q-flow-overlay" role="dialog" aria-modal="true" aria-label="وضع الجلسة الموجّهة">
      {/* Top Flow Bar */}
      <header className="q-flow-header">
        <button type="button" className="q-icon-btn" aria-label="خروج من الجلسة" onClick={onClose}>
          <X size={17} />
        </button>

        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', fontWeight: 600, marginBottom: 5 }}>
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {mode === 'back' ? 'فكّ الضهر السريع (٥ دقايق)' : `${day.egyptDay} · ${day.title}`}
            </span>
            <span className="num" style={{ color: 'var(--emerald)', flexShrink: 0, marginRight: 8 }}>
              {formatClock(elapsedSec)}
            </span>
          </div>
          <div className="q-bar-track">
            <div className="q-bar-fill" style={{ width: `${progressPct}%` }} />
          </div>
        </div>
      </header>

      {/* Main Scrollable Stage */}
      <div className="q-flow-body">
        {/* === STAGE 0: PRE-SESSION JOINT CHECK === */}
        {mode === 'workout' && stage === 'precheck' && (
          <div className="q-flow-center">
            <span className="q-pill q-pill-emerald">تجهيز الجلسة · ١٠ ثواني</span>
            <h2 className="q-page-title" style={{ textAlign: 'center' }}>
              مفاصلك عاملة إيه قبل ما نبدأ؟
            </h2>
            <p className="q-quiet" style={{ textAlign: 'center', maxWidth: 380 }}>
              بنطّمن على {USER_PROFILE.joint1Label} و{USER_PROFILE.joint2Label} عشان نظبّط حمل الجلسة النهاردة بأمان.
            </p>

            <div className="q-card" style={{ width: '100%' }}>
              <div className="q-list">
                <div className="q-list-row" style={{ flexWrap: 'wrap' }}>
                  <span style={{ fontWeight: 700, fontSize: '0.9rem' }}>{USER_PROFILE.joint1Label}</span>
                  <div style={{ display: 'flex', gap: 6 }}>
                    {[
                      { v: 1, lbl: 'مرتاح', cls: 'q-pill-emerald' },
                      { v: 3, lbl: 'خفيف', cls: 'q-pill-amber' },
                      { v: 5, lbl: 'شدّاد', cls: 'q-pill-red' },
                    ].map((opt) => (
                      <button
                        key={opt.v}
                        type="button"
                        className={`q-pill ${preShoulder === opt.v ? opt.cls : 'q-pill-subtle'}`}
                        style={{ padding: '7px 13px', fontSize: '0.8rem' }}
                        onClick={() => setPreShoulder(opt.v)}
                      >
                        {opt.lbl}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="q-list-row" style={{ flexWrap: 'wrap' }}>
                  <span style={{ fontWeight: 700, fontSize: '0.9rem' }}>{USER_PROFILE.joint2Label}</span>
                  <div style={{ display: 'flex', gap: 6 }}>
                    {[
                      { v: 1, lbl: 'مرتاح', cls: 'q-pill-emerald' },
                      { v: 3, lbl: 'خفيف', cls: 'q-pill-amber' },
                      { v: 5, lbl: 'شدّاد', cls: 'q-pill-red' },
                    ].map((opt) => (
                      <button
                        key={opt.v}
                        type="button"
                        className={`q-pill ${preBack === opt.v ? opt.cls : 'q-pill-subtle'}`}
                        style={{ padding: '7px 13px', fontSize: '0.8rem' }}
                        onClick={() => setPreBack(opt.v)}
                      >
                        {opt.lbl}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {(preShoulder >= 4 || preBack >= 4) && (
              <div className="q-card" style={{ width: '100%', borderColor: 'var(--amber)' }}>
                <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start', fontSize: '0.85rem' }}>
                  <ShieldAlert size={18} color="var(--amber)" style={{ flexShrink: 0, marginTop: 2 }} />
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <span>
                      بما إن فيه شد النهاردة، الأفضل تبدأ بجلسة <strong>فكّ الضهر (٥ دقايق)</strong> أو تتمرن بأخف وزن وبدون أي ألم.
                    </span>
                    <button
                      type="button"
                      className="q-btn q-btn-subtle q-btn-sm"
                      style={{ alignSelf: 'flex-start' }}
                      onClick={onSwitchToBackFlow}
                    >
                      ابدأ بفكّ الضهر (٥ دقايق) الأول ←
                    </button>
                  </div>
                </div>
              </div>
            )}

            <div className="q-quiet" style={{ textAlign: 'center' }}>
              الجلسة فيها: {day.needsWarmup ? `${WARMUP_DRILLS.length} إحماء + ` : ''}{day.exercises.length} تمارين ({day.durationByPhase[phaseId]})
            </div>
          </div>
        )}

        {/* === STAGE 1: GUIDED WARM-UP STEP === */}
        {mode === 'workout' && stage === 'warmup' && (() => {
          const drill = WARMUP_DRILLS[warmupIdx];
          const sci = EXERCISE_SCIENCE[drill.id];
          return (
            <div className="q-flow-center">
              <span className="q-pill q-pill-emerald">
                الإحماء · {warmupIdx + 1} من {WARMUP_DRILLS.length}
              </span>
              <h2 className="q-page-title" style={{ textAlign: 'center' }}>
                {drill.nameAr}
              </h2>
              <p className="q-quiet" style={{ textAlign: 'center' }}>
                {drill.reps}
              </p>

              <ExerciseIllustration type={drill.illustration} animated />

              <CountdownRing seconds={timerSec} total={timerTotal} label="وقت الإحماء" />

              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className="q-btn q-btn-subtle q-btn-sm"
                  onClick={() => {
                    if (timerSec === 0) setTimerSec(drill.durationSec);
                    setTimerRunning((r) => !r);
                  }}
                >
                  {timerRunning ? <Pause size={15} /> : <Play size={15} />}
                  {timerRunning ? 'إيقاف' : 'شغّل العد التنازلي'}
                </button>
                <button
                  type="button"
                  className="q-btn q-btn-ghost q-btn-sm"
                  onClick={() => {
                    setTimerRunning(false);
                    setTimerSec(drill.durationSec);
                  }}
                >
                  <RotateCcw size={14} />
                </button>
              </div>

              <div className="q-note-line" style={{ width: '100%' }}>
                {drill.steps[0]} {sci?.breathing ? `· ${sci.breathing}` : ''}
              </div>
            </div>
          );
        })()}

        {/* === STAGE 2: ACTIVE EXERCISE STEP === */}
        {mode === 'workout' && stage === 'exercise' && currentExercise && (
          <div className="q-flow-center" style={{ gap: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', justifyContent: 'center' }}>
              <span className="q-pill q-pill-subtle">
                تمرين {exIdx + 1} من {day.exercises.length}
              </span>
              <span className="q-pill q-pill-emerald">
                المجموعة {setIdx + 1} من {currentNumSets}
              </span>
              {currentExercise.startSide && (
                <span className="q-pill q-pill-amber">{currentExercise.startSide}</span>
              )}
            </div>

            <div style={{ textAlign: 'center' }}>
              <h2 className="q-page-title">{currentExercise.nameAr}</h2>
              <p className="q-quiet">
                المطلوب: <strong>{currentExercise.reps}</strong>
                {currentScience?.tempo ? ` · ${currentScience.tempo}` : ''}
              </p>
            </div>

            {/* Hero Live Animated GIF */}
            <ExerciseIllustration type={currentExercise.illustration} animated />

            {readyToProgress && (
              <span className="q-pill q-pill-emerald">
                <Sparkles size={12} /> جاهز تزوّد الوزن ١–٢.٥ كجم النهاردة!
              </span>
            )}

            {/* Hands-Busy Controls: Either Timed Countdown OR Big Weight/Reps Steppers */}
            {currentExercise.isTimed ? (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, width: '100%' }}>
                <CountdownRing seconds={timerSec} total={timerTotal} label="ثبات / حركة" />
                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    type="button"
                    className="q-btn q-btn-subtle q-btn-sm"
                    onClick={() => {
                      if (timerSec === 0) setTimerSec(currentExercise.durationSec || 30);
                      setTimerRunning((r) => !r);
                    }}
                  >
                    {timerRunning ? <Pause size={15} /> : <Play size={15} />}
                    {timerRunning ? 'إيقاف' : 'ابدأ المؤقّت'}
                  </button>
                  <button
                    type="button"
                    className="q-btn q-btn-ghost q-btn-sm"
                    onClick={() => {
                      setTimerRunning(false);
                      setTimerSec(currentExercise.durationSec || 30);
                    }}
                  >
                    <RotateCcw size={14} />
                  </button>
                </div>
              </div>
            ) : (
              <div className="q-stepper-grid">
                <div className="q-stepper-box">
                  <span className="q-quiet">الوزن (كجم)</span>
                  <div className="q-stepper-row">
                    <button
                      type="button"
                      className="q-step-circle"
                      aria-label="تقليل الوزن"
                      onClick={() => setWeight((w) => Math.max(0, Number((w - 1).toFixed(1))))}
                    >
                      <Minus size={16} />
                    </button>
                    <span className="num" style={{ fontSize: '1.3rem', fontWeight: 700, minWidth: 52, textAlign: 'center' }}>
                      {weight === 0 ? 'جسم' : weight}
                    </span>
                    <button
                      type="button"
                      className="q-step-circle"
                      aria-label="زيادة الوزن"
                      onClick={() => setWeight((w) => Number((w + 1).toFixed(1)))}
                    >
                      <Plus size={16} />
                    </button>
                  </div>
                </div>

                <div className="q-stepper-box">
                  <span className="q-quiet">العدّات</span>
                  <div className="q-stepper-row">
                    <button
                      type="button"
                      className="q-step-circle"
                      aria-label="تقليل العدات"
                      onClick={() => setReps((r) => Math.max(1, r - 1))}
                    >
                      <Minus size={16} />
                    </button>
                    <span className="num" style={{ fontSize: '1.3rem', fontWeight: 700, minWidth: 44, textAlign: 'center' }}>
                      {reps}
                    </span>
                    <button
                      type="button"
                      className="q-step-circle"
                      aria-label="زيادة العدات"
                      onClick={() => setReps((r) => r + 1)}
                    >
                      <Plus size={16} />
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Quick Coaching Cue + Expandable Science Sheet Trigger */}
            <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div className="q-note-line">
                <strong>التركيز:</strong> {currentExercise.jointNote}
              </div>

              <button
                type="button"
                className="q-btn q-btn-subtle q-btn-sm"
                style={{ alignSelf: 'center' }}
                onClick={() => setInfoOpen((o) => !o)}
              >
                <FlaskConical size={14} />
                {infoOpen ? 'إخفاء الشرح العلمي' : 'الخطوات والأساس العلمي والتنفس'}
              </button>

              {infoOpen && (
                <div className="q-guide-box">
                  <ol className="q-steps">
                    {currentExercise.steps.map((s, i) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ol>
                  {currentScience && (
                    <>
                      <div className="q-note-line">
                        <strong>التنفس:</strong> {currentScience.breathing}
                      </div>
                      <div className="q-note-line">
                        <strong>العضلات:</strong> {currentScience.musclesPrimary}
                      </div>
                      <div className="q-note-line">
                        <strong>ليه علمياً؟</strong> {currentScience.scienceWhy}
                      </div>
                    </>
                  )}
                  <a
                    href={`https://www.youtube.com/results?search_query=${encodeURIComponent(currentExercise.youtubeQuery)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="q-btn q-btn-subtle q-btn-sm"
                    style={{ alignSelf: 'flex-start' }}
                  >
                    <ExternalLink size={13} /> فيديو يوتيوب
                  </a>
                </div>
              )}
            </div>
          </div>
        )}

        {/* === STAGE 3: FULL-SCREEN REST & NEXT-UP === */}
        {mode === 'workout' && stage === 'rest' && (
          <div className="q-flow-center" style={{ gap: 18 }}>
            <span className="q-pill q-pill-emerald">راحة واستشفاء — خد نفس عميق</span>
            <CountdownRing seconds={timerSec} total={timerTotal} label={timerSec === 0 ? 'جاهز!' : 'ثانية راحة'} />

            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                className="q-btn q-btn-subtle q-btn-sm"
                onClick={() => setTimerSec((s) => Math.max(0, s - 15))}
              >
                <span dir="ltr">-15</span> ث
              </button>
              <button
                type="button"
                className="q-btn q-btn-subtle q-btn-sm"
                onClick={() => setTimerSec((s) => s + 15)}
              >
                <span dir="ltr">+15</span> ث
              </button>
            </div>

            {/* 1-Tap Comfort Feedback during Rest */}
            <div className="q-card q-card-tight" style={{ width: '100%' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <span style={{ fontSize: '0.84rem', fontWeight: 700 }}>إحساس مفاصلك في المجموعة دي؟</span>
                <div style={{ display: 'flex', gap: 6 }}>
                  {[
                    { v: 0, lbl: 'مرتاح', cls: 'q-pill-emerald' },
                    { v: 3, lbl: 'خفيف', cls: 'q-pill-amber' },
                    { v: 5, lbl: 'ألم', cls: 'q-pill-red' },
                  ].map((opt) => (
                    <button
                      key={opt.v}
                      type="button"
                      className={`q-pill ${setPain === opt.v ? opt.cls : 'q-pill-subtle'}`}
                      onClick={() => setSetPain(opt.v)}
                    >
                      {opt.lbl}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Next Up Preview Card */}
            {nextExObj && (
              <div className="q-card q-card-tight" style={{ width: '100%' }}>
                <div className="q-quiet" style={{ marginBottom: 8 }}>الجاي بعد الراحة:</div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div className="q-ex-thumb">
                    <ExerciseIllustration type={nextExObj.illustration} compact />
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 700, fontSize: '0.94rem' }}>{nextExObj.nameAr}</div>
                    <div className="q-quiet">
                      {nextUpIsSameEx
                        ? `المجموعة ${setIdx + 2} من ${currentNumSets} · ${nextExObj.reps}`
                        : `التمرين التالي · ${nextExObj.reps}`}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* === MODE BACK: GUIDED 5-MIN BACK RELEASE STEP === */}
        {mode === 'back' && stage === 'back-step' && (() => {
          const step = EMERGENCY_BACK_ROUTINE[backIdx];
          return (
            <div className="q-flow-center" style={{ gap: 16 }}>
              <span className="q-pill q-pill-emerald">
                فكّ الضهر · خطوة {backIdx + 1} من {EMERGENCY_BACK_ROUTINE.length}
              </span>
              <h2 className="q-page-title" style={{ textAlign: 'center' }}>
                {step.nameAr}
              </h2>

              <ExerciseIllustration type={step.illustration} animated />

              <CountdownRing seconds={timerSec} total={timerTotal} label="ثانية" />

              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className="q-btn q-btn-subtle q-btn-sm"
                  onClick={() => {
                    if (timerSec === 0) setTimerSec(step.durationSec);
                    setTimerRunning((r) => !r);
                  }}
                >
                  {timerRunning ? <Pause size={15} /> : <Play size={15} />}
                  {timerRunning ? 'إيقاف' : 'ابدأ العد التنازلي'}
                </button>
                <button
                  type="button"
                  className="q-btn q-btn-ghost q-btn-sm"
                  onClick={() => {
                    setTimerRunning(false);
                    setTimerSec(step.durationSec);
                  }}
                >
                  <RotateCcw size={14} />
                </button>
              </div>

              <div className="q-note-line" style={{ width: '100%' }}>
                {step.cue}
              </div>
            </div>
          );
        })()}

        {/* === FINAL STAGE: CELEBRATION SUMMARY === */}
        {stage === 'summary' && (
          <div className="q-flow-center" style={{ gap: 18 }}>
            <div
              style={{
                width: 68,
                height: 68,
                borderRadius: 999,
                background: 'var(--emerald-soft)',
                color: 'var(--emerald)',
                display: 'grid',
                placeItems: 'center',
              }}
            >
              <CheckCircle2 size={36} />
            </div>

            <div style={{ textAlign: 'center' }}>
              <h2 className="q-page-title">
                {mode === 'back' ? 'ضهرك أخف دلوقتي!' : 'عاش يا بطل! خلّصت الجلسة'}
              </h2>
              <p className="q-quiet" style={{ marginTop: 4 }}>
                {mode === 'back'
                  ? 'خلّصت روتين فكّ الضهر بالكامل — اشرب كوباية مية واتحرك بهدوء.'
                  : `اتسجّلت تمرينة اليوم ${day.dayNumber} (${day.title}) وكل أوزانك اتحفظت.`}
              </p>
            </div>

            <div className="q-grid-3" style={{ width: '100%' }}>
              <div className="q-card q-card-tight" style={{ textAlign: 'center' }}>
                <div className="q-quiet">المدة</div>
                <div className="num" style={{ fontSize: '1.25rem', fontWeight: 700, marginTop: 2 }}>
                  {formatClock(elapsedSec)}
                </div>
              </div>
              <div className="q-card q-card-tight" style={{ textAlign: 'center' }}>
                <div className="q-quiet">{mode === 'back' ? 'الخطوات' : 'المجموعات'}</div>
                <div className="num" style={{ fontSize: '1.25rem', fontWeight: 700, marginTop: 2, color: 'var(--emerald)' }}>
                  {mode === 'back' ? EMERGENCY_BACK_ROUTINE.length : totalSetsCompleted}
                </div>
              </div>
              <div className="q-card q-card-tight" style={{ textAlign: 'center' }}>
                <div className="q-quiet">الالتزام</div>
                <div style={{ fontSize: '1.25rem', fontWeight: 700, marginTop: 2 }}>✓ تم</div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Giant Thumb-Zone Bottom Action Bar */}
      <footer className="q-flow-footer">
        {mode === 'workout' && stage === 'precheck' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, width: '100%' }}>
            <button
              type="button"
              className="q-btn q-btn-primary q-btn-full"
              onClick={() => handleBeginFromPrecheck(false)}
            >
              <span>{day.needsWarmup ? 'ابدأ الإحماء (٤ دقايق)' : 'ابدأ أول تمرين'}</span>
              <ArrowLeft size={17} />
            </button>
            {day.needsWarmup && (
              <button
                type="button"
                className="q-btn q-btn-ghost q-btn-sm"
                onClick={() => handleBeginFromPrecheck(true)}
              >
                تخطي الإحماء والدخول للتمارين مباشرة
              </button>
            )}
          </div>
        )}

        {mode === 'workout' && stage === 'warmup' && (
          <div style={{ display: 'flex', gap: 8, width: '100%' }}>
            {warmupIdx > 0 && (
              <button
                type="button"
                className="q-btn q-btn-subtle"
                onClick={() => startWarmupAt(warmupIdx - 1)}
              >
                <ArrowRight size={17} />
              </button>
            )}
            <button type="button" className="q-btn q-btn-primary" style={{ flex: 1 }} onClick={handleNextWarmup}>
              <span>
                {warmupIdx + 1 < WARMUP_DRILLS.length ? 'تم — الإحماء التالي' : 'خلصت الإحماء ← ابدأ التمرين'}
              </span>
              <ArrowLeft size={17} />
            </button>
          </div>
        )}

        {mode === 'workout' && stage === 'exercise' && (
          <div style={{ display: 'flex', gap: 8, width: '100%' }}>
            {(exIdx > 0 || setIdx > 0) && (
              <button
                type="button"
                className="q-btn q-btn-subtle"
                aria-label="الخطوة السابقة"
                onClick={() => {
                  setTimerRunning(false);
                  if (setIdx > 0) setSetIdx((s) => s - 1);
                  else if (exIdx > 0) {
                    setExIdx((e) => e - 1);
                    setSetIdx(0);
                  }
                }}
              >
                <ArrowRight size={17} />
              </button>
            )}
            <button type="button" className="q-btn q-btn-emerald" style={{ flex: 1 }} onClick={handleCompleteSet}>
              <Check size={18} />
              <span>
                {setIdx + 1 < currentNumSets
                  ? `تمّت المجموعة ${setIdx + 1} ← راحة`
                  : exIdx + 1 < day.exercises.length
                  ? 'تمّ التمرين ← التالي'
                  : 'إنهاء الجلسة 🎉'}
              </span>
            </button>
          </div>
        )}

        {mode === 'workout' && stage === 'rest' && (
          <button
            type="button"
            className="q-btn q-btn-primary q-btn-full"
            onClick={handleAdvanceAfterRest}
          >
            <span>{timerSec === 0 ? 'ابدأ الآن' : 'تخطي الراحة والبدء الآن'}</span>
            <ArrowLeft size={17} />
          </button>
        )}

        {mode === 'back' && stage === 'back-step' && (
          <button
            type="button"
            className="q-btn q-btn-primary q-btn-full"
            onClick={handleNextBackStep}
          >
            <span>
              {backIdx + 1 < EMERGENCY_BACK_ROUTINE.length ? 'تم — الخطوة التالية' : 'إنهاء روتين فكّ الضهر ✓'}
            </span>
            <ArrowLeft size={17} />
          </button>
        )}

        {stage === 'summary' && (
          <button
            type="button"
            className="q-btn q-btn-primary q-btn-full"
            onClick={() => {
              onShowToast(mode === 'back' ? 'عاش! روتين فك الضهر تم ✓' : 'أحلى تمرينة يا بطل 💪');
              onClose();
            }}
          >
            حفظ والعودة للرئيسية
          </button>
        )}
      </footer>
    </div>
  );
}
