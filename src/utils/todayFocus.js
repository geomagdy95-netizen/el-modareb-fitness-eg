import { getTodayKey } from './storage.js';

/**
 * Returns pending personal todos for a given date, sorted by priority (high first) then time.
 */
export function getPendingTodosForDate(todos, dateKey = getTodayKey()) {
  if (!Array.isArray(todos)) return [];
  const prioRank = { high: 0, medium: 1, low: 2 };
  return todos
    .filter((t) => {
      if (!t) return false;
      const active = t.repeatDaily ? !t.startDate || t.startDate <= dateKey : t.date === dateKey;
      if (!active) return false;
      const done = t.repeatDaily
        ? Boolean(t.completedDates && t.completedDates[dateKey])
        : Boolean(t.completed);
      return !done;
    })
    .sort((a, b) => {
      const pa = prioRank[a.priority] ?? 1;
      const pb = prioRank[b.priority] ?? 1;
      if (pa !== pb) return pa - pb;
      if (a.time && b.time) return String(a.time).localeCompare(String(b.time));
      if (a.time) return -1;
      if (b.time) return 1;
      return 0;
    });
}

function formatArabicCups(count) {
  if (count <= 1) return 'كوباية واحدة';
  if (count === 2) return 'كوبايتين';
  if (count <= 10) return `${count} كوبايات`;
  return `${count} كوباية`;
}

function getDueMealSlot(hour, ramadanMode, activeMealSlots, mealsSelected = {}) {
  const slots = Array.isArray(activeMealSlots) ? activeMealSlots : [];
  const findUnselected = (ids) =>
    slots.find((s) => {
      const key = s?.slotId || s?.id;
      return key && ids.includes(key) && !mealsSelected?.[key];
    }) || null;

  if (ramadanMode) {
    if (hour >= 17 && hour < 21) return findUnselected(['iftar']);
    if (hour >= 21 && hour < 23) return findUnselected(['snack', 'ramadan_snack', 'dinner']);
    if (hour >= 22 || hour < 5) return findUnselected(['suhoor']);
    return null;
  }

  if (hour >= 6 && hour < 12) return findUnselected(['breakfast']);
  if (hour >= 13 && hour < 17) return findUnselected(['lunch']);
  if (hour >= 17 && hour < 20) return findUnselected(['snack', 'snack1', 'afternoon_snack']);
  if (hour >= 20 || hour < 2) return findUnselected(['dinner']);
  return null;
}

/**
 * Computes the single most relevant task right now for the TodayTab Hero Focus Card.
 * Adapts smoothly across joint safety, in-progress workouts, time-of-day meals,
 * morning check-in, today's workout, personal todos, water, protein, steps, and all-done state.
 */
export function getActiveTodayTask({
  hour = new Date().getHours(),
  state,
  todayLog,
  todayWorkout,
  phase,
  phaseId,
  userProfile,
  activeMealSlots = [],
  todayProtein = 0,
  waterLiters = 0,
  waterTargetLiters = 2.5,
  workoutProgress,
  hasCheckedInToday = false,
  pendingTodos = [],
  maxJoint = 0,
}) {
  const workoutDone = Boolean(todayLog?.workoutDone || workoutProgress?.isCompleted);
  const waterDone = waterLiters >= waterTargetLiters;
  const stepsDone = (todayLog?.steps || 0) >= (phase?.stepsTarget || 6000);
  const proteinMin = Number(userProfile?.dailyProteinMin) || 120;
  const proteinDone = todayProtein >= proteinMin;
  const mealsSelected = todayLog?.mealsSelected || {};
  const isPostpartum = userProfile?.planId === 'doha_postpartum';

  // 1. Joint safety always comes first when pain/tightness >= 4 and back release hasn't been done today
  if (maxJoint >= 4 && !todayLog?.backReleaseDone) {
    return {
      id: 'back_release',
      eyebrow: 'أولوية المفاصل · ٥ دقايق',
      title: isPostpartum ? 'روتين راحة الضهر السريع' : 'روتين فكّ الضهر السريع',
      ctaLabel: 'ابدأ فكّ الضهر (٥ دقايق)',
      ctaTone: 'primary',
      action: 'back_flow',
    };
  }

  // 2. If user already started today's workout, keep focus on finishing it!
  if (workoutProgress?.inProgress) {
    return {
      id: 'workout_resume',
      eyebrow: `تمرين شغّال · ${workoutProgress.completedExercises} من ${workoutProgress.totalExercises} تمارين`,
      title: todayWorkout.title,
      ctaLabel: 'كمّل تمرينة النهاردة',
      ctaTone: 'emerald',
      action: 'workout_flow',
    };
  }

  // 3. Early morning check-in before starting the day (05:00 - 10:59)
  if (hour >= 5 && hour < 11 && !hasCheckedInToday && !workoutDone) {
    return {
      id: 'morning_checkin',
      eyebrow: `صباح الخير · ٣٠ ثانية · ${todayWorkout.egyptDay}`,
      title: 'تسجيل الصبح وحالة المفاصل',
      ctaLabel: 'ابدأ تسجيل الصبح',
      ctaTone: 'primary',
      action: 'morning_checkin',
    };
  }

  // 4. Time-of-day due meal (breakfast in morning, lunch in afternoon, dinner at night)
  const dueMeal = getDueMealSlot(hour, state?.ramadanMode, activeMealSlots, mealsSelected);
  const isPrimeWorkoutEvening = !state?.ramadanMode && hour >= 17 && hour < 20;

  // Between 17:00-19:59 prioritize today's workout before snack; during breakfast/lunch/dinner windows prioritize the due meal
  if (dueMeal && !(isPrimeWorkoutEvening && !workoutDone)) {
    const dueKey = dueMeal.slotId || dueMeal.id;
    const slotLabel = dueMeal.title || dueMeal.label || 'الوجبة';
    const remainingProtein = Math.max(0, proteinMin - todayProtein);
    return {
      id: `meal_${dueKey}`,
      eyebrow: `وقت ${slotLabel} · ${remainingProtein > 0 ? `باقي ${remainingProtein} جم بروتين` : 'حافظ على توازنك'}`,
      title: `اختار ${slotLabel} النهاردة`,
      ctaLabel: `اختار ${slotLabel}`,
      ctaTone: 'primary',
      action: 'open_nutrition',
    };
  }

  // 5. Today's scheduled workout (if not yet completed)
  if (!workoutDone) {
    return {
      id: 'workout',
      eyebrow: `الأسبوع ${state.currentWeek} · ${todayWorkout.egyptDay} · ${todayWorkout.durationByPhase[phaseId]}`,
      title: todayWorkout.title,
      ctaLabel: 'ابدأ تمرينة النهاردة',
      ctaTone: 'primary',
      action: 'workout_flow',
    };
  }

  // 6. Workout is done! Surface the most important remaining task right now:
  // 6a. High-priority personal todo due today
  const urgentTodo = pendingTodos.find((t) => t.priority === 'high') || null;
  if (urgentTodo) {
    return {
      id: 'todo_urgent',
      eyebrow: `مهمة أولوية عالية · باقي ${pendingTodos.length} ${pendingTodos.length === 1 ? 'مهمة' : 'مهام'}`,
      title: urgentTodo.title || urgentTodo.text || 'مهمة اليوم',
      ctaLabel: 'افتح مهام النهاردة',
      ctaTone: 'primary',
      action: 'open_todos',
    };
  }

  // 6b. Hydration gap
  if (!waterDone && waterLiters < waterTargetLiters * 0.75) {
    const remMl = Math.max(250, Math.round((waterTargetLiters - waterLiters) * 1000));
    const remCups = Math.ceil(remMl / 250);
    return {
      id: 'water',
      eyebrow: `الترطيب دلوقتي · ${waterLiters.toFixed(2)} من ${waterTargetLiters} لتر`,
      title: `اشرب مية — باقي ${formatArabicCups(remCups)}`,
      ctaLabel: 'سجّل كوباية مية (+٢٥٠ مل)',
      ctaTone: 'primary',
      action: 'add_water',
    };
  }

  // 6c. Protein / meal remaining
  if (!proteinDone) {
    const remProtein = Math.max(0, proteinMin - todayProtein);
    return {
      id: 'protein',
      eyebrow: `التغذية · ${todayProtein} من ${proteinMin} جم بروتين`,
      title: `كمّل باقي البروتين (${remProtein} جم)`,
      ctaLabel: 'اختار وجبة أو سناك',
      ctaTone: 'primary',
      action: 'open_nutrition',
    };
  }

  // 6d. Pending personal todo
  if (pendingTodos.length > 0) {
    return {
      id: 'todo',
      eyebrow: `مهمتك الجاية · باقي ${pendingTodos.length} ${pendingTodos.length === 1 ? 'مهمة' : 'مهام'}`,
      title: pendingTodos[0].title || pendingTodos[0].text || 'مهمة اليوم',
      ctaLabel: 'افتح مهام النهاردة',
      ctaTone: 'primary',
      action: 'open_todos',
    };
  }

  // 6e. Remaining water (last 25%)
  if (!waterDone) {
    const remMl = Math.max(250, Math.round((waterTargetLiters - waterLiters) * 1000));
    const remCups = Math.ceil(remMl / 250);
    return {
      id: 'water_finish',
      eyebrow: `قربت تخلّص المية · ${waterLiters.toFixed(2)} من ${waterTargetLiters} لتر`,
      title: `باقي ${formatArabicCups(remCups)} مية بس`,
      ctaLabel: 'سجّل كوباية مية (+٢٥٠ مل)',
      ctaTone: 'primary',
      action: 'add_water',
    };
  }

  // 6f. Daily steps remaining
  if (!stepsDone) {
    const remSteps = Math.max(0, (phase?.stepsTarget || 6000) - (todayLog?.steps || 0));
    return {
      id: 'steps',
      eyebrow: `المشي والخطوات · ${(todayLog?.steps || 0).toLocaleString('en-US')} من ${(phase?.stepsTarget || 6000).toLocaleString('en-US')}`,
      title: `كمّل مشيك — باقي ${remSteps.toLocaleString('en-US')} خطوة`,
      ctaLabel: 'سجّل +1,000 خطوة',
      ctaTone: 'primary',
      action: 'add_steps',
    };
  }

  // 7. Everything for today is 100% done!
  return {
    id: 'all_done',
    eyebrow: `يوم مثالي · ٤ من ٤ مكتمل ✓`,
    title: isPostpartum ? 'عاش يا بطلة! خلّصتي كل مهام النهاردة' : 'عاش يا بطل! خلّصت كل مهام النهاردة',
    ctaLabel: 'شوف تقدّمك وإنجازك',
    ctaTone: 'emerald',
    action: 'open_progress',
  };
}
