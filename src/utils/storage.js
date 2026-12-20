const LEGACY_STORAGE_KEY = 'el_modareb_eg_v1';

export function getStorageKeyForUser(userId) {
  return userId ? `qawam_user_${userId}_v1` : LEGACY_STORAGE_KEY;
}

export function getTodayKey() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getSuggestedDayNumber() {
  // Egypt week: Sun = Day 1, Mon = Day 2, Tue = Day 3, Wed = Day 4, Thu = Day 5, Fri = Day 6, Sat = Day 7
  const dow = new Date().getDay(); // 0=Sun..6=Sat
  return dow + 1;
}

export function getPhaseFromWeek(week) {
  if (week <= 8) return 1;
  if (week <= 16) return 2;
  return 3;
}

export function createDefaultState(planProfile = null) {
  const today = getTodayKey();
  const startWeight = planProfile?.startWeightKg ?? 112;
  const hasKb = planProfile?.hasKettlebell ?? true;
  return {
    version: 1,
    theme: 'light',
    startDate: today,
    currentWeek: 1,
    ramadanMode: false,
    breastfeedingMode: false,
    onboardingDismissed: false,
    equipment: {
      dbMinKg: hasKb ? 2 : 1,
      dbMaxKg: hasKb ? 15 : 6,
      kettlebellKg: hasKb ? 12 : 0,
    },
    dailyLogs: {},
    exerciseHistory: {},
    // Map of pantryItemId -> available quantity in kitchen stock
    pantry: {},
    // Map of pantryItemId -> quantity selected to buy in shopping list
    shoppingList: {},
    // Free-form custom shopping items outside the meal catalog
    customShopping: [],
    // Optional metadata per catalog shopping item ({ note, price, checked })
    shoppingMeta: {},
    // Number of household members to scale meal cooking quantities for (null = auto from linked family or 1)
    familySize: null,
    // Independent personal daily to-do list items
    todos: [],
    bodyEntries: [
      {
        id: 'baseline',
        date: today,
        weightKg: startWeight,
        waistCm: null,
        shoulderPain: 2,
        backTightness: 3,
        energy: 3,
        notes: 'نقطة البداية لخطة الـ ٦ شهور',
      },
    ],
  };
}

function pruneOldCompletedTodos(todos) {
  if (!Array.isArray(todos)) return [];
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - 90);
  const cutoffKey = `${cutoff.getFullYear()}-${String(cutoff.getMonth() + 1).padStart(2, '0')}-${String(cutoff.getDate()).padStart(2, '0')}`;
  return todos.filter((t) => {
    if (!t) return false;
    if (t.repeatDaily) return true;
    if (t.completed && t.date && t.date < cutoffKey) return false;
    return true;
  });
}

export function normalizeState(parsed, planProfile = null) {
  const def = createDefaultState(planProfile);
  if (!parsed || typeof parsed !== 'object') return def;
  return {
    ...def,
    ...parsed,
    onboardingDismissed: Boolean(parsed.onboardingDismissed),
    equipment: { ...def.equipment, ...(parsed.equipment || {}) },
    dailyLogs: parsed.dailyLogs || {},
    exerciseHistory: parsed.exerciseHistory || {},
    pantry: parsed.pantry && typeof parsed.pantry === 'object' ? parsed.pantry : {},
    shoppingList:
      parsed.shoppingList && typeof parsed.shoppingList === 'object' ? parsed.shoppingList : {},
    customShopping: Array.isArray(parsed.customShopping) ? parsed.customShopping : [],
    shoppingMeta:
      parsed.shoppingMeta && typeof parsed.shoppingMeta === 'object' ? parsed.shoppingMeta : {},
    familySize:
      parsed.familySize && Number(parsed.familySize) >= 1
        ? Math.min(12, Math.round(Number(parsed.familySize)))
        : null,
    todos: pruneOldCompletedTodos(parsed.todos),
    bodyEntries:
      Array.isArray(parsed.bodyEntries) && parsed.bodyEntries.length > 0
        ? parsed.bodyEntries
        : def.bodyEntries,
  };
}

export function countPendingTodosForDate(todos, dateKey = getTodayKey()) {
  if (!Array.isArray(todos)) return 0;
  return todos.filter((t) => {
    if (!t) return false;
    const active = t.repeatDaily ? !t.startDate || t.startDate <= dateKey : t.date === dateKey;
    if (!active) return false;
    const done = t.repeatDaily ? Boolean(t.completedDates && t.completedDates[dateKey]) : Boolean(t.completed);
    return !done;
  }).length;
}

export function markCloudDirty(userId, dirty) {
  if (!userId) return;
  try {
    const key = `qawam_dirty_${userId}`;
    if (dirty) localStorage.setItem(key, String(Date.now()));
    else localStorage.removeItem(key);
  } catch {
    // ignore storage quota errors
  }
}

export function isCloudDirty(userId) {
  if (!userId) return false;
  try {
    return Boolean(localStorage.getItem(`qawam_dirty_${userId}`));
  } catch {
    return false;
  }
}

const LAST_USER_KEY = 'qawam_last_auth_user_v1';

export function saveLastAuthUser(user) {
  if (!user || !user.id) return;
  try {
    const safeProfile = {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      planId: user.planId,
      householdId: user.householdId || null,
      household: user.household || null,
    };
    localStorage.setItem(LAST_USER_KEY, JSON.stringify(safeProfile));
  } catch {
    // ignore storage errors
  }
}

export function loadLastAuthUser() {
  try {
    const raw = localStorage.getItem(LAST_USER_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && parsed.id ? parsed : null;
  } catch {
    return null;
  }
}

export function clearLastAuthUser() {
  try {
    localStorage.removeItem(LAST_USER_KEY);
  } catch {
    // ignore
  }
}

export function saveHouseholdCache(householdId, hState) {
  if (!householdId || !hState) return;
  try {
    localStorage.setItem(`qawam_hh_cache_${householdId}`, JSON.stringify(hState));
  } catch {
    // ignore
  }
}

export function loadHouseholdCache(householdId) {
  if (!householdId) return null;
  try {
    const raw = localStorage.getItem(`qawam_hh_cache_${householdId}`);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function mergeHouseholdPatch(base, patch) {
  const next = { ...(base || {}) };
  Object.entries(patch || {}).forEach(([k, v]) => {
    if (
      (k === 'sharedMealsByDate' || k === 'sharedDeductedSlotsByDate') &&
      v &&
      typeof v === 'object'
    ) {
      next[k] = { ...(next[k] || {}), ...v };
    } else {
      next[k] = v;
    }
  });
  return next;
}

export function loadHouseholdOutbox(householdId) {
  if (!householdId) return null;
  try {
    const raw = localStorage.getItem(`qawam_hh_outbox_${householdId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && Object.keys(parsed).length > 0 ? parsed : null;
  } catch {
    return null;
  }
}

export function saveHouseholdOutbox(householdId, patch) {
  if (!householdId) return;
  try {
    const key = `qawam_hh_outbox_${householdId}`;
    if (!patch || Object.keys(patch).length === 0) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(patch));
  } catch {
    // ignore
  }
}

export function loadState(userId = null, planProfile = null) {
  try {
    const key = getStorageKeyForUser(userId);
    const raw = localStorage.getItem(key) || (userId === 'admin' ? localStorage.getItem(LEGACY_STORAGE_KEY) : null);
    if (!raw) return createDefaultState(planProfile);
    return normalizeState(JSON.parse(raw), planProfile);
  } catch {
    return createDefaultState(planProfile);
  }
}

export function saveState(state, userId = null) {
  try {
    const key = getStorageKeyForUser(userId);
    localStorage.setItem(key, JSON.stringify(state));
  } catch (e) {
    console.error('Failed to persist state', e);
  }
}

export function getDailyLog(state, dateKey = getTodayKey()) {
  const existing = state.dailyLogs[dateKey];
  return {
    workoutDone: false,
    workoutDay: getSuggestedDayNumber(),
    warmupDoneIds: [],
    waterMl: 0,
    steps: 0,
    shoulderPain: null,
    backTightness: null,
    mealsSelected: {},
    deductedSlots: {},
    quickFoods: [],
    ...existing,
  };
}

export function calculateStreak(dailyLogs) {
  let streak = 0;
  const cursor = new Date();
  for (let i = 0; i < 200; i++) {
    const y = cursor.getFullYear();
    const m = String(cursor.getMonth() + 1).padStart(2, '0');
    const d = String(cursor.getDate()).padStart(2, '0');
    const key = `${y}-${m}-${d}`;
    if (dailyLogs[key]?.workoutDone) {
      streak++;
    } else if (i > 0) {
      // Allow today to not be finished yet without breaking yesterday's streak
      break;
    }
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export function getWeeklyWorkoutsCount(dailyLogs) {
  let count = 0;
  const cursor = new Date();
  for (let i = 0; i < 7; i++) {
    const y = cursor.getFullYear();
    const m = String(cursor.getMonth() + 1).padStart(2, '0');
    const d = String(cursor.getDate()).padStart(2, '0');
    const key = `${y}-${m}-${d}`;
    if (dailyLogs[key]?.workoutDone) count++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return count;
}

export function getLatestWeightStats(bodyEntries, fallbackWeight = 112) {
  const valid = [...bodyEntries]
    .filter((e) => typeof e.weightKg === 'number' && !Number.isNaN(e.weightKg))
    .sort((a, b) => a.date.localeCompare(b.date));

  if (valid.length === 0) {
    return { current: fallbackWeight, weeklyAvg: fallbackWeight, deltaFromStart: 0, entries: [] };
  }

  const latest = valid[valid.length - 1].weightKg;
  const last7 = valid.slice(-7);
  const weeklyAvg = Number(
    (last7.reduce((sum, item) => sum + item.weightKg, 0) / last7.length).toFixed(1)
  );
  const start = valid[0].weightKg;
  const deltaFromStart = Number((latest - start).toFixed(1));
  return { current: latest, weeklyAvg, deltaFromStart, entries: valid };
}

export function getExerciseLastSession(exerciseHistory, exerciseId) {
  const list = exerciseHistory[exerciseId];
  if (!Array.isArray(list) || list.length === 0) return null;
  return list[list.length - 1];
}

export function shouldIncreaseWeight(lastSession, targetTopRep) {
  if (!lastSession || !targetTopRep || !Array.isArray(lastSession.sets) || lastSession.sets.length === 0) {
    return false;
  }
  const allHitTop = lastSession.sets.every(
    (s) => Number(s.reps) >= targetTopRep && Number(s.pain ?? 0) <= 2
  );
  return allHitTop;
}

export function getTrafficLight(score) {
  if (score === null || score === undefined || score === '') {
    return { level: 'none', label: 'لسه متسجّلش', colorClass: 'pill-neutral', advice: '' };
  }
  const n = Number(score);
  if (n <= 2) {
    return {
      level: 'green',
      label: `أخضر (${n}/١٠) — آمن`,
      colorClass: 'pill-green',
      advice: 'ممتاز! ده مدى آمن تماماً—تقدر تتمرن وتزود بالتدريج براحتك.',
    };
  }
  if (n === 3) {
    return {
      level: 'yellow',
      label: `أصفر (${n}/١٠) — خفّف شوية`,
      colorClass: 'pill-yellow',
      advice: 'عدم راحة بسيط. قلّل الوزن أو قصّر مدى الحركة أو اختار البديل الأخف ومتركّزش على الرقم.',
    };
  }
  return {
    level: 'red',
    label: `أحمر (${n}/١٠) — وقّف التمرين ده`,
    colorClass: 'pill-red',
    advice: 'ممنوع تضغط على الألم! وقّف التمرين المسبب للألم وبدّله بإطالة خفيفة، ولو الألم استمر أو صحّاك بالليل راجع أخصائي علاج طبيعي.',
  };
}

export function exportStateAsJson(state) {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `el-modareb-backup-${getTodayKey()}.json`;
  a.click();
  URL.revokeObjectURL(url);
}
