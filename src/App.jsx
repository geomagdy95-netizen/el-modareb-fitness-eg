import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CalendarCheck,
  Dumbbell,
  LineChart,
  ListChecks,
  Moon,
  SlidersHorizontal,
  Sun,
  Utensils,
} from 'lucide-react';
import {
  getDailyLog,
  getPhaseFromWeek,
  getSuggestedDayNumber,
  getTodayKey,
  loadState,
  normalizeState,
  saveState,
} from './utils/storage';
import {
  fetchCloudState,
  fetchHouseholdState,
  fetchMe,
  logout,
  saveCloudState,
  saveHouseholdState,
} from './utils/api';
import { getPlanById, PlanProvider } from './data/plansRegistry';
import { getScaledRecipeStockUsage } from './data/pantryCatalog';
import { mergeHealthRecordsIntoState } from './utils/deviceSync';
import AuthGate from './components/AuthGate';
import TodayTab from './components/TodayTab';
import TodosTab, { countPendingTodosForDate } from './components/TodosTab';
import WorkoutsTab from './components/WorkoutsTab';
import NutritionTab from './components/NutritionTab';
import ProgressTab from './components/ProgressTab';
import CoachSheet from './components/CoachSheet';
import TimerBar from './components/TimerBar';
import GuidedSessionFlow from './components/GuidedSessionFlow';
import MorningCheckinFlow from './components/MorningCheckinFlow';

const NAV_ITEMS = [
  { id: 'today', label: 'اليوم', icon: CalendarCheck },
  { id: 'todos', label: 'المهام', icon: ListChecks },
  { id: 'workouts', label: 'التمرين', icon: Dumbbell },
  { id: 'nutrition', label: 'الأكل', icon: Utensils },
  { id: 'progress', label: 'التقدّم', icon: LineChart },
];

function QawamLogoMark() {
  return (
    <svg width="20" height="20" viewBox="0 0 28 28" fill="none" aria-hidden="true">
      <rect x="4" y="9" width="3.4" height="10" rx="1.7" fill="currentColor" opacity="0.65" />
      <rect x="12.3" y="4" width="3.4" height="20" rx="1.7" fill="var(--emerald)" />
      <rect x="20.6" y="9" width="3.4" height="10" rx="1.7" fill="currentColor" opacity="0.65" />
      <line x1="7.4" y1="14" x2="20.6" y2="14" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

function AuthenticatedApp({ currentUser, onRefreshUser, onLogout }) {
  const [previewPlanId, setPreviewPlanId] = useState(null);
  const effectivePlanId =
    currentUser?.role === 'admin' && previewPlanId ? previewPlanId : currentUser?.planId || 'male_main';
  const plan = getPlanById(effectivePlanId);

  const [state, setState] = useState(() => loadState(currentUser.id, plan.USER_PROFILE));
  const [cloudReady, setCloudReady] = useState(false);

  // Shared Family Household state (when currentUser.householdId is set)
  const [household, setHousehold] = useState(currentUser.household || null);
  const [householdState, setHouseholdState] = useState(null); // { pantry, shoppingList, sharedMealsByDate }
  const householdReadyRef = useRef(false);
  const householdSyncTimerRef = useRef(null);

  const [activeTab, setActiveTab] = useState('today');
  const [selectedDay, setSelectedDay] = useState(() => getSuggestedDayNumber());
  const [toast, setToast] = useState('');

  const [coachSheetOpen, setCoachSheetOpen] = useState(false);
  const [coachSection, setCoachSection] = useState('back');
  const [sessionFlow, setSessionFlow] = useState({ open: false, mode: 'workout', dayNumber: 1, phaseId: 1 });
  const [morningFlowOpen, setMorningFlowOpen] = useState(false);
  const [timerState, setTimerState] = useState({ visible: false, key: 0, sec: 60, label: 'راحة' });
  const [installPrompt, setInstallPrompt] = useState(null);

  const syncTimerRef = useRef(null);
  const skipNextCloudSave = useRef(true);

  useEffect(() => {
    setHousehold(currentUser.household || null);
  }, [currentUser.household]);

  useEffect(() => {
    const onBeforeInstall = (e) => {
      e.preventDefault();
      setInstallPrompt(e);
    };
    const onInstalled = () => setInstallPrompt(null);
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  // Load personal cloud state from Cloudflare D1 on login
  useEffect(() => {
    let active = true;
    const ownPlan = getPlanById(currentUser.planId);
    const localInitial = loadState(currentUser.id, ownPlan.USER_PROFILE);
    skipNextCloudSave.current = true;
    setState(localInitial);

    fetchCloudState()
      .then((res) => {
        if (!active) return;
        if (res.ok && res.data?.state) {
          const normalized = normalizeState(res.data.state, ownPlan.USER_PROFILE);
          skipNextCloudSave.current = true;
          setState(normalized);
          saveState(normalized, currentUser.id);
        } else if (res.ok && res.data?.state === null) {
          saveCloudState(localInitial).catch(() => {});
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setCloudReady(true);
      });

    return () => {
      active = false;
    };
  }, [currentUser.id, currentUser.planId]);

  // Pull fresh watch/scale webhook data automatically when returning to the app
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState !== 'visible' || syncTimerRef.current) return;
      const ownPlan = getPlanById(currentUser.planId);
      fetchCloudState()
        .then((res) => {
          if (res.ok && res.data?.state && !syncTimerRef.current) {
            const normalized = normalizeState(res.data.state, ownPlan.USER_PROFILE);
            skipNextCloudSave.current = true;
            setState(normalized);
            saveState(normalized, currentUser.id);
          }
        })
        .catch(() => {});
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [currentUser.id, currentUser.planId]);

  // Fetch Shared Family Household state from Cloudflare D1
  const refreshHousehold = useCallback(
    async (silent = true) => {
      if (!currentUser.householdId) {
        setHousehold(null);
        setHouseholdState(null);
        householdReadyRef.current = false;
        return;
      }
      try {
        const res = await fetchHouseholdState();
        if (res.ok && res.data?.household) {
          setHousehold(res.data.household);
          setHouseholdState(
            res.data.state || { pantry: {}, shoppingList: {}, sharedMealsByDate: {} }
          );
          householdReadyRef.current = true;
          if (!silent) setToast('تم تحديث وجبات ومخزون العيلة ✓');
        }
      } catch {
        // ignore offline errors
      }
    },
    [currentUser.householdId]
  );

  useEffect(() => {
    refreshHousehold(true);
  }, [refreshHousehold]);

  // Refresh shared family data automatically when opening Nutrition or Today tab
  useEffect(() => {
    if (currentUser.householdId && (activeTab === 'nutrition' || activeTab === 'today')) {
      refreshHousehold(true);
    }
  }, [activeTab, currentUser.householdId, refreshHousehold]);

  // Persist personal state locally + debounced sync to Cloudflare D1
  useEffect(() => {
    saveState(state, currentUser.id);
    if (!cloudReady) return;
    if (skipNextCloudSave.current) {
      skipNextCloudSave.current = false;
      return;
    }
    clearTimeout(syncTimerRef.current);
    syncTimerRef.current = setTimeout(() => {
      syncTimerRef.current = null;
      saveCloudState(state).catch(() => {});
    }, 1000);
    return () => {
      clearTimeout(syncTimerRef.current);
      syncTimerRef.current = null;
    };
  }, [state, currentUser.id, cloudReady]);

  const queueHouseholdSave = useCallback(
    (nextHState) => {
      if (!currentUser.householdId) return;
      clearTimeout(householdSyncTimerRef.current);
      householdSyncTimerRef.current = setTimeout(() => {
        saveHouseholdState(nextHState).catch(() => {});
      }, 450);
    },
    [currentUser.householdId]
  );

  const mutateHouseholdState = useCallback(
    (updater) => {
      setHouseholdState((prev) => {
        const base = prev || {
          pantry: {},
          shoppingList: {},
          customShopping: [],
          shoppingMeta: {},
          familySize: null,
          sharedMealsByDate: {},
          sharedDeductedSlotsByDate: {},
        };
        const next = updater(base);
        queueHouseholdSave(next);
        return next;
      });
    },
    [queueHouseholdSave]
  );

  // Build effective merged state so TodayTab, NutritionTab, RecipeModal & ShoppingPantryPanel
  // seamlessly read shared family pantry, shoppingList, customShopping, familySize & daily meals!
  const effectiveState = useMemo(() => {
    if (!currentUser.householdId || !householdState) return state;
    const mergedDailyLogs = { ...state.dailyLogs };
    Object.entries(householdState.sharedMealsByDate || {}).forEach(([dk, sharedMeals]) => {
      const existing = mergedDailyLogs[dk] || {};
      mergedDailyLogs[dk] = {
        ...existing,
        mealsSelected: sharedMeals,
      };
    });
    Object.entries(householdState.sharedDeductedSlotsByDate || {}).forEach(([dk, sharedDeducted]) => {
      const existing = mergedDailyLogs[dk] || {};
      mergedDailyLogs[dk] = {
        ...existing,
        deductedSlots: {
          ...(existing.deductedSlots || {}),
          ...(sharedDeducted || {}),
        },
      };
    });
    return {
      ...state,
      pantry: householdState.pantry || {},
      shoppingList: householdState.shoppingList || {},
      customShopping: Array.isArray(householdState.customShopping)
        ? householdState.customShopping
        : [],
      shoppingMeta:
        householdState.shoppingMeta && typeof householdState.shoppingMeta === 'object'
          ? householdState.shoppingMeta
          : {},
      familySize: householdState.familySize || state.familySize || null,
      dailyLogs: mergedDailyLogs,
    };
  }, [state, currentUser.householdId, householdState]);

  const effectiveFamilySize = Math.max(
    1,
    Math.min(12, Number(effectiveState.familySize) || household?.members?.length || 1)
  );

  useEffect(() => {
    const theme = state.theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', theme);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', theme === 'dark' ? '#0E100F' : '#FAF9F6');
    }
    const appleStatus = document.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]');
    if (appleStatus) {
      appleStatus.setAttribute('content', theme === 'dark' ? 'black-translucent' : 'default');
    }
  }, [state.theme]);

  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(() => setToast(''), 2500);
    return () => clearTimeout(t);
  }, [toast]);

  const showToast = (msg) => setToast(msg);

  const handleInstallPwa = async () => {
    if (!installPrompt) return;
    installPrompt.prompt();
    const { outcome } = await installPrompt.userChoice;
    if (outcome === 'accepted') {
      setInstallPrompt(null);
      showToast('تم تثبيت قَوَام كتطبيق على موبايلك ✓');
    }
  };

  const openCoachSheet = (section = 'back') => {
    setCoachSection(section);
    setCoachSheetOpen(true);
  };

  const startTimer = (sec, label) => {
    setTimerState((prev) => ({ visible: true, key: prev.key + 1, sec, label }));
  };

  const phaseNum = getPhaseFromWeek(state.currentWeek);
  const currentTabLabel = NAV_ITEMS.find((n) => n.id === activeTab)?.label || 'اليوم';

  const startWorkoutFlow = (dayNum, phaseOverride = phaseNum) => {
    setTimerState((prev) => ({ ...prev, visible: false }));
    setCoachSheetOpen(false);
    setSessionFlow({ open: true, mode: 'workout', dayNumber: dayNum, phaseId: phaseOverride });
  };

  const startBackFlow = () => {
    setTimerState((prev) => ({ ...prev, visible: false }));
    setCoachSheetOpen(false);
    setSessionFlow({ open: true, mode: 'back', dayNumber: selectedDay, phaseId: phaseNum });
  };

  const handleUpdateDayLog = (dateKey, patch) => {
    // If user is in a shared family household and updated mealsSelected, sync it to shared family meals!
    if (currentUser.householdId && Object.prototype.hasOwnProperty.call(patch, 'mealsSelected')) {
      mutateHouseholdState((prev) => ({
        ...prev,
        sharedMealsByDate: {
          ...(prev.sharedMealsByDate || {}),
          [dateKey]: patch.mealsSelected || {},
        },
      }));
    }

    setState((prev) => {
      const current = getDailyLog(prev, dateKey);
      return {
        ...prev,
        dailyLogs: {
          ...prev.dailyLogs,
          [dateKey]: { ...current, ...patch },
        },
      };
    });
  };

  const handleUpdateDaily = (patch) => {
    handleUpdateDayLog(getTodayKey(), patch);
  };

  const handleUpdatePantry = (nextPantry) => {
    if (currentUser.householdId) {
      mutateHouseholdState((prev) => ({ ...prev, pantry: nextPantry }));
      return;
    }
    setState((prev) => ({ ...prev, pantry: nextPantry }));
  };

  const handleUpdateShoppingList = (nextShopping) => {
    if (currentUser.householdId) {
      mutateHouseholdState((prev) => ({ ...prev, shoppingList: nextShopping }));
      return;
    }
    setState((prev) => ({ ...prev, shoppingList: nextShopping }));
  };

  const handleUpdateShoppingExtras = (patch) => {
    if (currentUser.householdId) {
      mutateHouseholdState((prev) => ({ ...prev, ...patch }));
      return;
    }
    setState((prev) => ({ ...prev, ...patch }));
  };

  const handlePurchaseItems = (boughtMap, boughtCustomIds = []) => {
    const boughtCustomSet = new Set(boughtCustomIds || []);
    const applyPurchase = (curPantry, curShopping, curMeta, curCustom) => {
      const nextPantry = { ...(curPantry || {}) };
      const nextShopping = { ...(curShopping || {}) };
      const nextMeta = { ...(curMeta || {}) };
      Object.entries(boughtMap || {}).forEach(([id, qty]) => {
        const addVal = Number(qty) || 0;
        if (addVal <= 0) return;
        nextPantry[id] = Number(((Number(nextPantry[id]) || 0) + addVal).toFixed(2));
        delete nextShopping[id];
        delete nextMeta[id];
      });
      const nextCustom = Array.isArray(curCustom)
        ? curCustom.filter((item) => !boughtCustomSet.has(item.id))
        : [];
      return { nextPantry, nextShopping, nextMeta, nextCustom };
    };

    if (currentUser.householdId) {
      mutateHouseholdState((prev) => {
        const { nextPantry, nextShopping, nextMeta, nextCustom } = applyPurchase(
          prev.pantry,
          prev.shoppingList,
          prev.shoppingMeta,
          prev.customShopping
        );
        return {
          ...prev,
          pantry: nextPantry,
          shoppingList: nextShopping,
          shoppingMeta: nextMeta,
          customShopping: nextCustom,
        };
      });
      return;
    }

    setState((prev) => {
      const { nextPantry, nextShopping, nextMeta, nextCustom } = applyPurchase(
        prev.pantry,
        prev.shoppingList,
        prev.shoppingMeta,
        prev.customShopping
      );
      return {
        ...prev,
        pantry: nextPantry,
        shoppingList: nextShopping,
        shoppingMeta: nextMeta,
        customShopping: nextCustom,
      };
    });
  };

  const handleAddMissingToShopping = (missingMap) => {
    const applyMissing = (curShopping) => {
      const nextShopping = { ...(curShopping || {}) };
      Object.entries(missingMap || {}).forEach(([id, qty]) => {
        const need = Number(qty) || 0;
        if (need <= 0) return;
        nextShopping[id] = Number(Math.max(Number(nextShopping[id]) || 0, need).toFixed(2));
      });
      return nextShopping;
    };

    if (currentUser.householdId) {
      mutateHouseholdState((prev) => ({
        ...prev,
        shoppingList: applyMissing(prev.shoppingList),
      }));
      return;
    }

    setState((prev) => ({ ...prev, shoppingList: applyMissing(prev.shoppingList) }));
  };

  const handleUpdateFamilySize = (nextSize) => {
    const cleanSize = Math.max(1, Math.min(12, Math.round(Number(nextSize) || 1)));
    if (currentUser.householdId) {
      mutateHouseholdState((prev) => ({ ...prev, familySize: cleanSize }));
    }
    setState((prev) => ({ ...prev, familySize: cleanSize }));
  };

  const handleToggleMealDeduct = (dateKey, slotId, recipeId, servingsOverride = null) => {
    const currentLog = getDailyLog(effectiveState, dateKey);
    const existingDeduction = currentLog.deductedSlots?.[slotId];

    if (existingDeduction) {
      // Refund exact previously deducted amounts back into shared or personal pantry
      const refundPantry = (curPantry) => {
        const nextPantry = { ...(curPantry || {}) };
        Object.entries(existingDeduction).forEach(([itemId, qty]) => {
          nextPantry[itemId] = Number(((Number(nextPantry[itemId]) || 0) + Number(qty || 0)).toFixed(2));
        });
        return nextPantry;
      };

      if (currentUser.householdId) {
        mutateHouseholdState((prev) => {
          const nextSharedDeducted = { ...(prev.sharedDeductedSlotsByDate || {}) };
          const dayMap = { ...(nextSharedDeducted[dateKey] || {}) };
          delete dayMap[slotId];
          nextSharedDeducted[dateKey] = dayMap;
          return {
            ...prev,
            pantry: refundPantry(prev.pantry),
            sharedDeductedSlotsByDate: nextSharedDeducted,
          };
        });
      }
      setState((prev) => {
        const log = getDailyLog(prev, dateKey);
        const nextDeducted = { ...(log.deductedSlots || {}) };
        delete nextDeducted[slotId];
        return {
          ...prev,
          pantry: currentUser.householdId ? prev.pantry : refundPantry(prev.pantry),
          dailyLogs: {
            ...prev.dailyLogs,
            [dateKey]: { ...log, deductedSlots: nextDeducted },
          },
        };
      });
      showToast('تم استرجاع مكونات الوجبة للرصيد ✓');
      return;
    }

    // Deduct full household servings (or override count) from shared or personal pantry
    const activePantry = effectiveState.pantry || {};
    const targetServings = Math.max(
      1,
      Math.min(12, Math.round(Number(servingsOverride) || effectiveFamilySize))
    );
    const usage = getScaledRecipeStockUsage(
      recipeId,
      effectivePlanId,
      targetServings,
      household?.members || null
    );
    const deductedRecord = {};
    const nextPantry = { ...activePantry };
    usage.forEach((u) => {
      const cur = Math.max(0, Number(nextPantry[u.itemId]) || 0);
      const taken = Math.min(cur, u.qty);
      deductedRecord[u.itemId] = taken;
      const rem = Number((cur - taken).toFixed(2));
      if (rem <= 0) delete nextPantry[u.itemId];
      else nextPantry[u.itemId] = rem;
    });

    if (currentUser.householdId) {
      mutateHouseholdState((prev) => {
        const nextSharedDeducted = { ...(prev.sharedDeductedSlotsByDate || {}) };
        nextSharedDeducted[dateKey] = {
          ...(nextSharedDeducted[dateKey] || {}),
          [slotId]: deductedRecord,
        };
        return {
          ...prev,
          pantry: nextPantry,
          sharedDeductedSlotsByDate: nextSharedDeducted,
        };
      });
    }
    setState((prev) => {
      const log = getDailyLog(prev, dateKey);
      return {
        ...prev,
        pantry: currentUser.householdId ? prev.pantry : nextPantry,
        dailyLogs: {
          ...prev.dailyLogs,
          [dateKey]: {
            ...log,
            deductedSlots: { ...(log.deductedSlots || {}), [slotId]: deductedRecord },
          },
        },
      };
    });
    showToast(
      targetServings > 1
        ? `تم خصم مكونات الوجبة للأسرة (${targetServings} أفراد) من الرصيد ✓`
        : 'تم خصم مكونات الوجبة من رصيد المطبخ ✓'
    );
  };

  const handleSaveExercise = (exerciseId, sets, phaseId) => {
    const todayKey = getTodayKey();
    setState((prev) => {
      const existingList = prev.exerciseHistory[exerciseId] || [];
      const filtered = existingList.filter((item) => item.date !== todayKey);
      const entry = {
        date: todayKey,
        week: prev.currentWeek,
        phase: phaseId,
        sets: sets.map((s) => ({
          weight: s.weight === '' ? '' : Number(s.weight),
          reps: Number(s.reps) || 0,
          pain: Number(s.pain) || 0,
        })),
      };
      return {
        ...prev,
        exerciseHistory: {
          ...prev.exerciseHistory,
          [exerciseId]: [...filtered, entry],
        },
      };
    });
  };

  const handleGoToWorkoutDay = (dayNum) => {
    setSelectedDay(dayNum);
    setActiveTab('workouts');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const toggleTheme = () => {
    setState((prev) => ({ ...prev, theme: prev.theme === 'dark' ? 'light' : 'dark' }));
  };

  const isPreviewingOther =
    currentUser?.role === 'admin' && previewPlanId && previewPlanId !== currentUser.planId;

  return (
    <PlanProvider planId={effectivePlanId}>
      <div className="q-app-shell">
        {/* Desktop-Only Minimal Glass Header */}
        <header className="q-header">
          <div className="q-header-inner">
            <div className="q-brand">
              <div className="q-brand-mark">
                <QawamLogoMark />
              </div>
              <div>
                <div className="q-brand-name">قَوَام · {currentUser.name}</div>
                <div className="q-brand-meta">أسبوع {state.currentWeek} · م{phaseNum}</div>
              </div>
            </div>

            <div className="q-header-actions">
              <button
                type="button"
                className="q-icon-btn"
                aria-label="تبديل الوضع الداكن والفاتح"
                onClick={toggleTheme}
              >
                {state.theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
              </button>

              <button
                type="button"
                className="q-icon-btn"
                onClick={() => openCoachSheet(currentUser?.role === 'admin' ? 'users' : 'back')}
              >
                <SlidersHorizontal size={15} />
                <span>المفاصل والإعدادات</span>
              </button>
            </div>
          </div>
        </header>

        {/* Clean Centered Desktop 5-Tab Pill */}
        <nav className="q-desktop-nav" aria-label="التنقل الرئيسي">
          <div className="q-nav-track">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const badgeCount = item.id === 'todos' ? countPendingTodosForDate(state.todos) : 0;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`q-nav-tab ${activeTab === item.id ? 'active' : ''}`}
                  onClick={() => setActiveTab(item.id)}
                >
                  <Icon size={16} />
                  <span>{item.label}</span>
                  {badgeCount > 0 && (
                    <span className="q-nav-badge num">{badgeCount > 9 ? '9+' : badgeCount}</span>
                  )}
                </button>
              );
            })}
          </div>
        </nav>

        {/* Centered Single-Column Content */}
        <main className="q-main">
          {/* Native Borderless Mobile Large-Title Row */}
          <div className="q-mob-screen-head">
            <div className="q-mob-title-wrap">
              <span className="q-mob-screen-title">{currentTabLabel}</span>
              <span className="q-mob-week-chip num">
                {currentUser.name} · أسبوع {state.currentWeek}
              </span>
            </div>
            <div className="q-header-actions">
              {installPrompt && (
                <button
                  type="button"
                  className="q-pill q-pill-emerald"
                  onClick={handleInstallPwa}
                >
                  تثبيت كتطبيق
                </button>
              )}
              <button
                type="button"
                className="q-icon-circle"
                aria-label="تبديل الوضع الداكن والفاتح"
                onClick={toggleTheme}
              >
                {state.theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
              </button>
              <button
                type="button"
                className="q-icon-circle"
                aria-label="المفاصل والإعدادات"
                onClick={() => openCoachSheet('back')}
              >
                <SlidersHorizontal size={16} />
              </button>
            </div>
          </div>

          {isPreviewingOther && (
            <div
              className="q-note-line"
              style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}
            >
              <span>
                وضع معاينة المدير: <strong>{plan.shortLabel}</strong>
              </span>
              <button
                type="button"
                className="q-btn q-btn-subtle q-btn-sm"
                onClick={() => setPreviewPlanId(null)}
              >
                رجوع لخطتي
              </button>
            </div>
          )}

          {activeTab === 'today' && (
            <TodayTab
              state={effectiveState}
              onUpdateDaily={handleUpdateDaily}
              onGoToWorkoutDay={handleGoToWorkoutDay}
              onStartWorkoutFlow={startWorkoutFlow}
              onStartBackFlow={startBackFlow}
              onStartMorningCheckin={() => setMorningFlowOpen(true)}
              onOpenDevices={() => openCoachSheet('devices')}
              onNavigate={(tab) => {
                setActiveTab(tab);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onShowToast={showToast}
            />
          )}

          {activeTab === 'todos' && (
            <TodosTab
              state={state}
              onChangeTodos={(nextTodos) =>
                setState((prev) => ({
                  ...prev,
                  todos: nextTodos,
                }))
              }
              onShowToast={showToast}
            />
          )}

          {activeTab === 'workouts' && (
            <WorkoutsTab
              state={effectiveState}
              selectedDay={selectedDay}
              onSelectDay={setSelectedDay}
              onUpdateDaily={handleUpdateDaily}
              onSaveExercise={handleSaveExercise}
              onChangeWeek={(w) => setState((prev) => ({ ...prev, currentWeek: w }))}
              onStartTimer={startTimer}
              onStartWorkoutFlow={startWorkoutFlow}
              onShowToast={showToast}
            />
          )}

          {activeTab === 'nutrition' && (
            <NutritionTab
              state={effectiveState}
              household={household}
              familySize={effectiveFamilySize}
              onChangeFamilySize={handleUpdateFamilySize}
              sharedMealsByDate={householdState?.sharedMealsByDate || null}
              onRefreshHousehold={() => refreshHousehold(false)}
              onUpdateDayLog={handleUpdateDayLog}
              onUpdatePantry={handleUpdatePantry}
              onUpdateShoppingList={handleUpdateShoppingList}
              onUpdateShoppingExtras={handleUpdateShoppingExtras}
              onPurchaseItems={handlePurchaseItems}
              onAddMissingToShopping={handleAddMissingToShopping}
              onToggleMealDeduct={handleToggleMealDeduct}
              onToggleRamadan={() =>
                setState((prev) => ({ ...prev, ramadanMode: !prev.ramadanMode }))
              }
              onToggleBreastfeeding={() =>
                setState((prev) => ({ ...prev, breastfeedingMode: !prev.breastfeedingMode }))
              }
              onShowToast={showToast}
            />
          )}

          {activeTab === 'progress' && (
            <ProgressTab
              state={effectiveState}
              onAddBodyEntry={(entry) =>
                setState((prev) => ({ ...prev, bodyEntries: [...prev.bodyEntries, entry] }))
              }
              onDeleteBodyEntry={(id) => {
                setState((prev) => ({
                  ...prev,
                  bodyEntries: prev.bodyEntries.filter((e) => e.id !== id),
                }));
                showToast('تم حذف القياس');
              }}
              onOpenSettings={() => openCoachSheet('settings')}
              onOpenDevices={() => openCoachSheet('devices')}
              onShowToast={showToast}
            />
          )}
        </main>

        {/* Clean 5-Tab Mobile Bottom Nav */}
        <nav className="q-mobile-nav" aria-label="التنقل السريع">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            const badgeCount = item.id === 'todos' ? countPendingTodosForDate(state.todos) : 0;
            return (
              <button
                key={item.id}
                type="button"
                className={`q-mob-tab ${active ? 'active' : ''}`}
                onClick={() => {
                  setActiveTab(item.id);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              >
                <Icon size={20} />
                {badgeCount > 0 && (
                  <span className="q-mob-tab-badge num">{badgeCount > 9 ? '9+' : badgeCount}</span>
                )}
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Global Slim Floating Rest / Hold Timer */}
        {timerState.visible && !sessionFlow.open && (
          <TimerBar
            initialSec={timerState.sec}
            label={timerState.label}
            autoStartKey={timerState.key}
            onClose={() => setTimerState((prev) => ({ ...prev, visible: false }))}
          />
        )}

        {/* Full-Screen Guided Session Flow Player */}
        <GuidedSessionFlow
          open={sessionFlow.open}
          mode={sessionFlow.mode}
          dayNumber={sessionFlow.dayNumber}
          phaseId={sessionFlow.phaseId}
          state={effectiveState}
          onClose={() => setSessionFlow((prev) => ({ ...prev, open: false }))}
          onUpdateDaily={handleUpdateDaily}
          onSaveExercise={handleSaveExercise}
          onSwitchToBackFlow={startBackFlow}
          onShowToast={showToast}
        />

        {/* 15-Second Guided Morning Check-In Flow */}
        <MorningCheckinFlow
          open={morningFlowOpen}
          state={effectiveState}
          onClose={() => setMorningFlowOpen(false)}
          onSaveCheckin={(entry) => {
            setState((prev) => ({ ...prev, bodyEntries: [...prev.bodyEntries, entry] }));
            handleUpdateDaily({
              shoulderPain: entry.shoulderPain,
              backTightness: entry.backTightness,
            });
          }}
          onShowToast={showToast}
        />

        {/* Global Slide-Over Sheet for Joints, Back Release, Devices, Settings & Admin Users */}
        <CoachSheet
          open={coachSheetOpen}
          initialSection={coachSection}
          state={effectiveState}
          currentUser={currentUser}
          previewPlanId={previewPlanId}
          onChangePreviewPlan={setPreviewPlanId}
          onHouseholdChanged={async () => {
            await onRefreshUser();
            await refreshHousehold(true);
          }}
          onMergeDeviceRecords={(records) => {
            setState((prev) => mergeHealthRecordsIntoState(prev, records));
          }}
          onReloadCloudState={(nextRawState) => {
            const ownPlan = getPlanById(currentUser.planId);
            const normalized = normalizeState(nextRawState, ownPlan.USER_PROFILE);
            skipNextCloudSave.current = true;
            setState(normalized);
            saveState(normalized, currentUser.id);
          }}
          onLogout={onLogout}
          onClose={() => setCoachSheetOpen(false)}
          onToggleTheme={toggleTheme}
          onToggleRamadan={() =>
            setState((prev) => ({ ...prev, ramadanMode: !prev.ramadanMode }))
          }
          onChangeWeek={(w) => setState((prev) => ({ ...prev, currentWeek: w }))}
          onUpdateEquipment={(eq) => setState((prev) => ({ ...prev, equipment: eq }))}
          onImportState={(imported) => setState(imported)}
          onStartTimer={startTimer}
          onStartBackFlow={startBackFlow}
          onShowToast={showToast}
        />

        {toast && (
          <div className="q-toast" role="status" aria-live="polite">
            {toast}
          </div>
        )}
      </div>
    </PlanProvider>
  );
}

export default function App() {
  const [authStatus, setAuthStatus] = useState('loading');
  const [currentUser, setCurrentUser] = useState(null);

  const checkSession = useCallback(async (silent = false) => {
    if (!silent) setAuthStatus('loading');
    try {
      const res = await fetchMe();
      if (res.status === 503 && res.data?.error === 'db_not_bound') {
        setAuthStatus('db_not_bound');
        setCurrentUser(null);
        return;
      }
      if (res.ok && res.data?.authenticated && res.data?.user) {
        setCurrentUser(res.data.user);
        setAuthStatus('authenticated');
        return;
      }
      if (res.ok && res.data?.needsSetup) {
        setCurrentUser(null);
        setAuthStatus('needs_setup');
        return;
      }
      setCurrentUser(null);
      setAuthStatus('unauthenticated');
    } catch {
      if (!silent) {
        setCurrentUser(null);
        setAuthStatus('unauthenticated');
      }
    }
  }, []);

  useEffect(() => {
    checkSession(false);
  }, [checkSession]);

  const handleLogout = async () => {
    try {
      await logout();
    } catch {
      // ignore
    }
    setCurrentUser(null);
    setAuthStatus('unauthenticated');
  };

  if (authStatus !== 'authenticated' || !currentUser) {
    return (
      <AuthGate
        status={authStatus}
        onAuthenticated={(user) => {
          setCurrentUser(user);
          setAuthStatus('authenticated');
        }}
        onRetry={() => checkSession(false)}
      />
    );
  }

  return (
    <AuthenticatedApp
      currentUser={currentUser}
      onRefreshUser={() => checkSession(true)}
      onLogout={handleLogout}
    />
  );
}
