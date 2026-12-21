import { getTodayKey } from './storage.js';

/**
 * Treat a stored set as completed unless explicitly marked `done: false`.
 * Preserves backward compatibility with older saved history entries that
 * didn't store a boolean `done` flag.
 */
export function isSetDone(setItem) {
  return Boolean(setItem && setItem.done !== false);
}

/**
 * Returns today's completion stats for a single exercise.
 */
export function getExerciseCompletionToday(
  exercise,
  phaseId = 1,
  exerciseHistory = {},
  dateKey = getTodayKey()
) {
  const requiredSets = Math.max(1, Number(exercise?.setsByPhase?.[phaseId]) || 3);
  const list = exerciseHistory?.[exercise?.id];
  const todayEntry = Array.isArray(list)
    ? list.find((item) => item && item.date === dateKey) || null
    : null;
  const doneSets = todayEntry && Array.isArray(todayEntry.sets)
    ? todayEntry.sets.filter((s) => isSetDone(s)).length
    : 0;
  return {
    requiredSets,
    doneSets,
    isComplete: doneSets >= requiredSets,
    todayEntry,
  };
}

/**
 * Extracts the normalized list of workout day numbers marked done on a daily log.
 */
export function getDoneWorkoutDays(dailyLog) {
  if (!dailyLog) return [];
  if (Array.isArray(dailyLog.workoutDoneDays) && dailyLog.workoutDoneDays.length > 0) {
    return [...new Set(dailyLog.workoutDoneDays.map((n) => Number(n)).filter(Boolean))];
  }
  if (dailyLog.workoutDone && dailyLog.workoutDay) {
    return [Number(dailyLog.workoutDay)];
  }
  return [];
}

/**
 * Single source of truth for whether a workout day is completed or in progress today.
 * Bridges both manual checkboxes in WorkoutsTab and GuidedSessionFlow completion.
 */
export function getDayWorkoutProgress(
  day,
  phaseId = 1,
  exerciseHistory = {},
  dailyLog = null,
  dateKey = getTodayKey()
) {
  const exercises = Array.isArray(day?.exercises) ? day.exercises : [];
  let completedExercises = 0;
  let completedSets = 0;
  let totalSets = 0;

  exercises.forEach((ex) => {
    const stat = getExerciseCompletionToday(ex, phaseId, exerciseHistory, dateKey);
    totalSets += stat.requiredSets;
    completedSets += Math.min(stat.doneSets, stat.requiredSets);
    if (stat.isComplete) completedExercises += 1;
  });

  const totalExercises = exercises.length;
  const allExercisesDone = totalExercises > 0 && completedExercises === totalExercises;
  const doneDays = getDoneWorkoutDays(dailyLog);
  const isMarkedDone = Boolean(
    day && (doneDays.includes(day.dayNumber) || (dailyLog?.workoutDone && doneDays.length === 0))
  );
  const isCompleted = isMarkedDone || allExercisesDone;
  const inProgress = !isCompleted && completedSets > 0;

  return {
    totalExercises,
    completedExercises,
    totalSets,
    completedSets,
    allExercisesDone,
    isMarkedDone,
    isCompleted,
    inProgress,
  };
}

/**
 * Returns a dailyLog patch that cleanly adds or removes a completed workout day.
 */
export function buildWorkoutDonePatch(dailyLog, dayNumber, markDone) {
  const current = getDoneWorkoutDays(dailyLog);
  const dayNum = Number(dayNumber);
  const nextDays = markDone
    ? [...new Set([...current, dayNum])]
    : current.filter((d) => d !== dayNum);
  const nextDone = nextDays.length > 0;
  return {
    workoutDone: nextDone,
    workoutDay: markDone ? dayNum : nextDays[nextDays.length - 1] ?? dayNum,
    workoutDoneDays: nextDays,
  };
}

/**
 * Returns true if ANY workout day is effectively completed today (either marked done
 * in dailyLog or all exercises of today's suggested day / any day in WORKOUT_DAYS are completed).
 */
export function isAnyWorkoutDoneToday(
  workoutDays = [],
  phaseId = 1,
  exerciseHistory = {},
  dailyLog = null,
  dateKey = getTodayKey()
) {
  if (dailyLog?.workoutDone) return true;
  return workoutDays.some((day) => {
    const progress = getDayWorkoutProgress(day, phaseId, exerciseHistory, dailyLog, dateKey);
    return progress.allExercisesDone;
  });
}
