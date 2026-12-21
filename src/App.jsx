import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CalendarCheck,
  Dumbbell,
  ListChecks,
  Moon,
  Sun,
  User,
  Utensils,
} from 'lucide-react';
import {
  clearLastAuthUser,
  countPendingTodosForDate,
  getDailyLog,
  getPhaseFromWeek,
  getSuggestedDayNumber,
  getTodayKey,
  isCloudDirty,
  loadHouseholdCache,
  loadHouseholdOutbox,
  loadLastAuthUser,
  loadState,
  markCloudDirty,
  mergeHouseholdPatch,
  normalizeState,
  saveHouseholdCache,
  saveHouseholdOutbox,
  saveLastAuthUser,
  saveState,
} from './utils/storage';
import {
  fetchCloudState,
  fetchHouseholdState,
  fetchMe,
  logout,
  patchHouseholdState,
  saveCloudState,
} from './utils/api';
import { getPlanById, PlanProvider } from './data/plansRegistry';
import { getScaledRecipeStockUsage } from './data/pantryCatalog';
import { mergeHealthRecordsIntoState } from './utils/deviceSync';
import {
  buildWorkoutDonePatch,
  getDayWorkoutProgress,
  isSetDone,
} from './utils/workoutCompletion';
import AuthGate from './components/AuthGate';
import TodayTab from './components/TodayTab';
import TimerBar from './components/TimerBar';

// Code-split heavy tabs and overlays so initial mobile bundle stays ultra-fast
const TodosTab = lazy(() => import('./components/TodosTab'));
const WorkoutsTab = lazy(() => import('./components/WorkoutsTab'));
const NutritionTab = lazy(() => import('./components/NutritionTab'));
const ProfileTab = lazy(() => import('./components/ProfileTab'));
const GuidedSessionFlow = lazy(() => import('./components/GuidedSessionFlow'));
const MorningCheckinFlow = lazy(() => import('./components/MorningCheckinFlow'));

const NAV_ITEMS = [
  { id: 'today', label: 'اليوم', icon: CalendarCheck },
  { id: 'todos', label: 'المهام', icon: ListChecks },
  { id: 'workouts', label: 'التمرين', icon: Dumbbell },
  { id: 'nutrition', label: 'الأكل', icon: Utensils },
  { id: 'account', label: 'حسابي', icon: User },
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

function TabFallback() {
  return (
    <div className="q-card" style={{ textAlign: 'center', padding: '32px 18px' }}>
      <span className="q-quiet">جاري التحميل...</span>
    </div>
  );
}

class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidUpdate(prevProps) {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false });
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="q-card" style={{ textAlign: 'center', padding: '28px 18px', display: 'flex', flexDirection: 'column', gap: 12, alignItems: 'center' }}>
          <strong style={{ fontSize: '0.96rem' }}>تعذر تحميل القسم ده دلوقتي</strong>
          <p className="q-quiet" style={{ maxWidth: 320 }}>
            لو أنت أوفلاين لأول مرة بعد التحديث، وصّل النت ثواني واضغط إعادة المحاولة وهيتحفظ على جهازك بعدها.
          </p>
          <button
            type="button"
            className="q-btn q-btn-primary q-btn-sm"
            onClick={() => {
              this.setState({ hasError: false });
              if (this.props.onRetry) this.props.onRetry();
            }}
          >
            إعادة المحاولة
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

function AuthenticatedApp({ currentUser, onRefreshUser, onLogout }) {
  const [previewPlanId, setPreviewPlanId] = useState(null);
  const effectivePlanId =
    currentUser?.role === 'admin' && previewPlanId ? previewPlanId : currentUser?.planId || 'male_main';
  const plan = getPlanById(effectivePlanId);
  const isPreviewingOther =
    currentUser?.role === 'admin' && previewPlanId && previewPlanId !== currentUser.planId;

  const [state, setState] = useState(() => loadState(currentUser.id, plan.USER_PROFILE));
  const [cloudReady, setCloudReady] = useState(false);
  const [syncStatus, setSyncStatus] = useState(() =>
    typeof navigator !== 'undefined' && navigator.onLine === false ? 'offline' : 'synced'
  ); // 'synced' | 'saving' | 'offline'

  // Shared Family Household state (hydrated immediately from local cache for offline supermarkets!)
  const [household, setHousehold] = useState(currentUser.household || null);
  const [householdState, setHouseholdState] = useState(() =>
    currentUser.householdId ? loadHouseholdCache(currentUser.householdId) : null
  );
  const householdReadyRef = useRef(false);
  const householdSyncTimerRef = useRef(null);
  const stateRef = useRef(state);
  stateRef.current = state;

  const [activeTab, setActiveTab] = useState('today');
  const [accountSubView, setAccountSubView] = useState('hub'); // 'hub' | 'progress' | 'joints' | 'devices' | 'settings' | 'users'
  const [selectedDay, setSelectedDay] = useState(() => getSuggestedDayNumber());
  const [toast, setToast] = useState(null); // { msg, onUndo? }

  const [sessionFlow, setSessionFlow] = useState({ open: false, mode: 'workout', dayNumber: 1, phaseId: 1 });
  const [morningFlowOpen, setMorningFlowOpen] = useState(false);
  const [timerState, setTimerState] = useState({ visible: false, key: 0, sec: 60, label: 'راحة' });
  const [installPrompt, setInstallPrompt] = useState(null);

  const syncTimerRef = useRef(null);
  const skipNextCloudSave = useRef(true);
  const localMutatedRef = useRef(false);

  const showToast = useCallback((msg, onUndo = null) => {
    setToast(msg ? { msg, onUndo } : null);
  }, []);

  const guardPreviewWrite = useCallback(() => {
    if (!isPreviewingOther) return false;
    showToast('وضع معاينة فقط — اضغط "رجوع لخطتي" للتعديل');
    return true;
  }, [isPreviewingOther, showToast]);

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

  // Push local state safely to D1 (clearing dirty flag only on confirmed HTTP 200)
  const pushLocalStateToCloud = useCallback(
    async (snapshot) => {
      setSyncStatus('saving');
      try {
        const res = await saveCloudState(snapshot);
        if (res.ok) {
          markCloudDirty(currentUser.id, false);
          setSyncStatus('synced');
          return true;
        }
        markCloudDirty(currentUser.id, true);
        setSyncStatus('offline');
        return false;
      } catch {
        markCloudDirty(currentUser.id, true);
        setSyncStatus('offline');
        return false;
      }
    },
    [currentUser.id]
  );

  // Load personal cloud state from Cloudflare D1 on login (offline-safe: never overwrite local edits!)
  useEffect(() => {
    let active = true;
    localMutatedRef.current = false;
    const ownPlan = getPlanById(currentUser.planId);
    const localInitial = loadState(currentUser.id, ownPlan.USER_PROFILE);
    skipNextCloudSave.current = true;
    setState(localInitial);

    const bootstrap = async () => {
      try {
        if (isCloudDirty(currentUser.id) || localMutatedRef.current) {
          await pushLocalStateToCloud(stateRef.current);
          if (active) setCloudReady(true);
          return;
        }
        const res = await fetchCloudState();
        if (!active) return;
        // Re-check in case user tapped anything while fetchCloudState was in-flight
        if (localMutatedRef.current || isCloudDirty(currentUser.id)) {
          await pushLocalStateToCloud(stateRef.current);
          return;
        }
        if (res.ok && res.data?.state) {
          const normalized = normalizeState(res.data.state, ownPlan.USER_PROFILE);
          skipNextCloudSave.current = true;
          setState(normalized);
          saveState(normalized, currentUser.id);
          setSyncStatus('synced');
        } else if (res.ok && res.data?.state === null) {
          await pushLocalStateToCloud(stateRef.current);
        }
      } catch {
        if (active) setSyncStatus('offline');
      } finally {
        if (active) setCloudReady(true);
      }
    };

    bootstrap();
    return () => {
      active = false;
    };
  }, [currentUser.id, currentUser.planId, pushLocalStateToCloud]);

  // Flush any persisted offline household outbox patches to Cloudflare D1
  const flushHouseholdOutbox = useCallback(async () => {
    const hId = currentUser.householdId;
    if (!hId) return true;
    const queued = loadHouseholdOutbox(hId);
    if (!queued) return true;
    setSyncStatus('saving');
    try {
      const res = await patchHouseholdState(queued);
      if (res.ok && res.data?.state) {
        saveHouseholdOutbox(hId, null);
        saveHouseholdCache(hId, res.data.state);
        setHouseholdState(res.data.state);
        setSyncStatus('synced');
        return true;
      }
      setSyncStatus('offline');
      return false;
    } catch {
      setSyncStatus('offline');
      return false;
    }
  }, [currentUser.householdId]);

  // Pull fresh watch/scale webhook data when returning to app — OR flush pending offline edits first!
  useEffect(() => {
    const syncOnReturn = async () => {
      if (document.visibilityState !== 'visible') return;
      if (currentUser.householdId && loadHouseholdOutbox(currentUser.householdId)) {
        await flushHouseholdOutbox();
      }
      if (syncTimerRef.current) return;
      if (isCloudDirty(currentUser.id)) {
        await pushLocalStateToCloud(stateRef.current);
        return;
      }
      const ownPlan = getPlanById(currentUser.planId);
      try {
        const res = await fetchCloudState();
        if (res.ok && res.data?.state && !syncTimerRef.current && !isCloudDirty(currentUser.id)) {
          const normalized = normalizeState(res.data.state, ownPlan.USER_PROFILE);
          skipNextCloudSave.current = true;
          setState(normalized);
          saveState(normalized, currentUser.id);
          setSyncStatus('synced');
        }
      } catch {
        setSyncStatus('offline');
      }
    };

    const onOnline = () => {
      syncOnReturn();
    };
    const onOffline = () => setSyncStatus('offline');

    document.addEventListener('visibilitychange', syncOnReturn);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      document.removeEventListener('visibilitychange', syncOnReturn);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [currentUser.id, currentUser.planId, currentUser.householdId, pushLocalStateToCloud, flushHouseholdOutbox]);

  // Fetch Shared Family Household state from Cloudflare D1 (flushing offline outbox first!)
  const refreshHousehold = useCallback(
    async (silent = true) => {
      const hId = currentUser.householdId;
      if (!hId) {
        setHousehold(null);
        setHouseholdState(null);
        householdReadyRef.current = false;
        return;
      }
      if (householdSyncTimerRef.current) return;
      if (loadHouseholdOutbox(hId)) {
        const flushed = await flushHouseholdOutbox();
        if (!flushed) return;
      }
      try {
        const res = await fetchHouseholdState();
        if (res.ok && res.data?.household) {
          const freshState = res.data.state || { pantry: {}, shoppingList: {}, sharedMealsByDate: {} };
          setHousehold(res.data.household);
          setHouseholdState(freshState);
          saveHouseholdCache(hId, freshState);
          householdReadyRef.current = true;
          if (!silent) showToast('تم تحديث وجبات ومخزون العيلة ✓');
        }
      } catch {
        // Stay cleanly on cached household state while offline
      }
    },
    [currentUser.householdId, flushHouseholdOutbox, showToast]
  );

  useEffect(() => {
    refreshHousehold(true);
  }, [refreshHousehold]);

  const isViewingFamilyFood =
    activeTab === 'nutrition' ||
    (activeTab === 'account' && (accountSubView === 'shopping' || accountSubView === 'recipes'));

  // Refresh shared family data automatically when opening Nutrition, Today, Shopping, or Recipes
  useEffect(() => {
    if (currentUser.householdId && (isViewingFamilyFood || activeTab === 'today')) {
      refreshHousehold(true);
    }
  }, [activeTab, isViewingFamilyFood, currentUser.householdId, refreshHousehold]);

  // Gentle 30-second live household poll while actively viewing Nutrition, Shopping, or Recipes
  useEffect(() => {
    if (!currentUser.householdId || !isViewingFamilyFood) return undefined;
    const interval = setInterval(() => {
      if (document.visibilityState === 'visible') {
        refreshHousehold(true);
      }
    }, 30000);
    return () => clearInterval(interval);
  }, [currentUser.householdId, isViewingFamilyFood, refreshHousehold]);

  // Persist personal state locally + debounced offline-safe sync to Cloudflare D1
  useEffect(() => {
    saveState(state, currentUser.id);
    if (skipNextCloudSave.current) {
      skipNextCloudSave.current = false;
      return;
    }
    localMutatedRef.current = true;
    markCloudDirty(currentUser.id, true);
    if (!cloudReady) return;
    setSyncStatus('saving');
    clearTimeout(syncTimerRef.current);
    syncTimerRef.current = setTimeout(() => {
      syncTimerRef.current = null;
      pushLocalStateToCloud(state);
    }, 650);
    return () => {
      clearTimeout(syncTimerRef.current);
      syncTimerRef.current = null;
    };
  }, [state, currentUser.id, cloudReady, pushLocalStateToCloud]);

  // Flush any dirty personal state with keepalive when user leaves/closes the PWA tab
  useEffect(() => {
    const onPageHide = () => {
      if (!isCloudDirty(currentUser.id)) return;
      try {
        fetch('/api/state', {
          method: 'PUT',
          credentials: 'same-origin',
          keepalive: true,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ state: stateRef.current }),
        }).catch(() => {});
      } catch {
        // localStorage already has the latest snapshot + dirty flag for next load
      }
    };
    window.addEventListener('pagehide', onPageHide);
    return () => window.removeEventListener('pagehide', onPageHide);
  }, [currentUser.id]);

  // Conflict-free granular PATCH accumulator persisted to localStorage Outbox (safe in offline supermarkets!)
  const queueHouseholdPatch = useCallback(
    (patch) => {
      const hId = currentUser.householdId;
      if (!hId || !patch) return;
      const mergedOutbox = mergeHouseholdPatch(loadHouseholdOutbox(hId), patch);
      saveHouseholdOutbox(hId, mergedOutbox);

      setSyncStatus('saving');
      clearTimeout(householdSyncTimerRef.current);
      householdSyncTimerRef.current = setTimeout(() => {
        householdSyncTimerRef.current = null;
        flushHouseholdOutbox();
      }, 400);
    },
    [currentUser.householdId, flushHouseholdOutbox]
  );

  const mutateHouseholdState = useCallback(
    (updater, patchBuilder = null) => {
      const hId = currentUser.householdId;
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
        if (hId) saveHouseholdCache(hId, next);
        const patch = patchBuilder ? patchBuilder(next, base) : next;
        queueHouseholdPatch(patch);
        return next;
      });
    },
    [currentUser.householdId, queueHouseholdPatch]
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
    const t = setTimeout(() => setToast(null), toast.onUndo ? 4500 : 2500);
    return () => clearTimeout(t);
  }, [toast]);

  const handleInstallPwa = async () => {
    if (!installPrompt) return;
    installPrompt.prompt();
    const { outcome } = await installPrompt.userChoice;
    if (outcome === 'accepted') {
      setInstallPrompt(null);
      showToast('تم تثبيت قَوَام كتطبيق على موبايلك ✓');
    }
  };

  const openAccountSection = (section = 'hub') => {
    setAccountSubView(section);
    setActiveTab('account');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectTab = (tabId) => {
    if (tabId === 'account' && activeTab === 'account') {
      setAccountSubView('hub');
    } else if (tabId === 'account') {
      setAccountSubView('hub');
      setActiveTab('account');
    } else {
      setActiveTab(tabId);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const startTimer = (sec, label) => {
    setTimerState((prev) => ({ visible: true, key: prev.key + 1, sec, label }));
  };

  const phaseNum = getPhaseFromWeek(state.currentWeek);
  const currentTabLabel = NAV_ITEMS.find((n) => n.id === activeTab)?.label || 'اليوم';
  const pendingTodosToday = countPendingTodosForDate(state.todos);

  const startWorkoutFlow = (dayNum, phaseOverride = phaseNum) => {
    setTimerState((prev) => ({ ...prev, visible: false }));
    setSessionFlow({ open: true, mode: 'workout', dayNumber: dayNum, phaseId: phaseOverride });
  };

  const startBackFlow = () => {
    setTimerState((prev) => ({ ...prev, visible: false }));
    setSessionFlow({ open: true, mode: 'back', dayNumber: selectedDay, phaseId: phaseNum });
  };

  const handleUpdateDayLog = (dateKey, patch) => {
    if (guardPreviewWrite()) return;
    // If user is in a shared family household and updated mealsSelected, PATCH only that date!
    if (currentUser.householdId && Object.prototype.hasOwnProperty.call(patch, 'mealsSelected')) {
      const mealMap = patch.mealsSelected || {};
      mutateHouseholdState(
        (prev) => ({
          ...prev,
          sharedMealsByDate: {
            ...(prev.sharedMealsByDate || {}),
            [dateKey]: mealMap,
          },
        }),
        () => ({ sharedMealsByDate: { [dateKey]: mealMap } })
      );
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
    if (guardPreviewWrite()) return;
    if (currentUser.householdId) {
      mutateHouseholdState(
        (prev) => ({ ...prev, pantry: nextPantry }),
        () => ({ pantry: nextPantry })
      );
      return;
    }
    setState((prev) => ({ ...prev, pantry: nextPantry }));
  };

  const handleUpdateShoppingList = (nextShopping) => {
    if (guardPreviewWrite()) return;
    if (currentUser.householdId) {
      mutateHouseholdState(
        (prev) => ({ ...prev, shoppingList: nextShopping }),
        () => ({ shoppingList: nextShopping })
      );
      return;
    }
    setState((prev) => ({ ...prev, shoppingList: nextShopping }));
  };

  const handleUpdateShoppingExtras = (patch) => {
    if (guardPreviewWrite()) return;
    if (currentUser.householdId) {
      mutateHouseholdState(
        (prev) => ({ ...prev, ...patch }),
        () => patch
      );
      return;
    }
    setState((prev) => ({ ...prev, ...patch }));
  };

  const handlePurchaseItems = (boughtMap, boughtCustomIds = []) => {
    if (guardPreviewWrite()) return;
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
      mutateHouseholdState(
        (prev) => {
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
        },
        (next) => ({
          pantry: next.pantry,
          shoppingList: next.shoppingList,
          shoppingMeta: next.shoppingMeta,
          customShopping: next.customShopping,
        })
      );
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
    if (guardPreviewWrite()) return;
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
      mutateHouseholdState(
        (prev) => ({
          ...prev,
          shoppingList: applyMissing(prev.shoppingList),
        }),
        (next) => ({ shoppingList: next.shoppingList })
      );
      return;
    }

    setState((prev) => ({ ...prev, shoppingList: applyMissing(prev.shoppingList) }));
  };

  const handleUpdateFamilySize = (nextSize) => {
    if (guardPreviewWrite()) return;
    const cleanSize = Math.max(1, Math.min(12, Math.round(Number(nextSize) || 1)));
    if (currentUser.householdId) {
      mutateHouseholdState(
        (prev) => ({ ...prev, familySize: cleanSize }),
        () => ({ familySize: cleanSize })
      );
    }
    setState((prev) => ({ ...prev, familySize: cleanSize }));
  };

  const handleToggleMealDeduct = (dateKey, slotId, recipeId, servingsOverride = null) => {
    if (guardPreviewWrite()) return;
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
        mutateHouseholdState(
          (prev) => {
            const nextSharedDeducted = { ...(prev.sharedDeductedSlotsByDate || {}) };
            const dayMap = { ...(nextSharedDeducted[dateKey] || {}) };
            delete dayMap[slotId];
            nextSharedDeducted[dateKey] = dayMap;
            return {
              ...prev,
              pantry: refundPantry(prev.pantry),
              sharedDeductedSlotsByDate: nextSharedDeducted,
            };
          },
          (next) => ({
            pantry: next.pantry,
            sharedDeductedSlotsByDate: { [dateKey]: next.sharedDeductedSlotsByDate[dateKey] || {} },
          })
        );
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
      mutateHouseholdState(
        (prev) => {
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
        },
        (next) => ({
          pantry: next.pantry,
          sharedDeductedSlotsByDate: { [dateKey]: next.sharedDeductedSlotsByDate[dateKey] },
        })
      );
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

  const handleSaveExercise = (exerciseId, sets, phaseId, dayNumber = null) => {
    if (guardPreviewWrite()) return;
    const todayKey = getTodayKey();
    const normalizedSets = (sets || []).map((s) => ({
      weight: s.weight === '' ? '' : Number(s.weight),
      reps: Number(s.reps) || 0,
      pain: Number(s.pain) || 0,
      done: s.done !== false,
    }));
    const hasAnyDone = normalizedSets.some((s) => isSetDone(s));
    const targetDay =
      (dayNumber
        ? plan.WORKOUT_DAYS.find((d) => d.dayNumber === dayNumber)
        : plan.WORKOUT_DAYS.find((d) => d.exercises.some((ex) => ex.id === exerciseId))) || null;

    // Predict whether this action transitions the day to 100% done for user feedback toast
    let willAutoCompleteTitle = null;
    if (targetDay && hasAnyDone) {
      const snap = stateRef.current;
      const snapLog = getDailyLog(snap, todayKey);
      const snapList = (snap.exerciseHistory?.[exerciseId] || []).filter((i) => i.date !== todayKey);
      const predictedHistory = {
        ...(snap.exerciseHistory || {}),
        [exerciseId]: [...snapList, { date: todayKey, week: snap.currentWeek, phase: phaseId, sets: normalizedSets }],
      };
      const predicted = getDayWorkoutProgress(targetDay, phaseId, predictedHistory, snapLog, todayKey);
      if (predicted.allExercisesDone && !predicted.isMarkedDone) {
        willAutoCompleteTitle = targetDay.title;
      }
    }

    setState((prev) => {
      const existingList = prev.exerciseHistory[exerciseId] || [];
      const filtered = existingList.filter((item) => item.date !== todayKey);
      const nextExerciseHistory = {
        ...prev.exerciseHistory,
        [exerciseId]: hasAnyDone
          ? [
              ...filtered,
              {
                date: todayKey,
                week: prev.currentWeek,
                phase: phaseId,
                sets: normalizedSets,
              },
            ]
          : filtered,
      };

      let nextDailyLogs = prev.dailyLogs;
      if (targetDay) {
        const currentLog = getDailyLog(prev, todayKey);
        const progress = getDayWorkoutProgress(
          targetDay,
          phaseId,
          nextExerciseHistory,
          currentLog,
          todayKey
        );
        if (progress.allExercisesDone && !progress.isMarkedDone) {
          const patch = buildWorkoutDonePatch(currentLog, targetDay.dayNumber, true);
          nextDailyLogs = {
            ...prev.dailyLogs,
            [todayKey]: { ...currentLog, ...patch },
          };
        }
      }

      return {
        ...prev,
        exerciseHistory: nextExerciseHistory,
        dailyLogs: nextDailyLogs,
      };
    });

    if (willAutoCompleteTitle) {
      showToast(`عاش يا بطل! خلّصت تمرينة اليوم (${willAutoCompleteTitle}) ✓`);
    }
  };

  const handleToggleWorkoutDay = (dayNumber, markDone) => {
    if (guardPreviewWrite()) return;
    const todayKey = getTodayKey();
    const targetDay = plan.WORKOUT_DAYS.find((d) => d.dayNumber === Number(dayNumber)) || null;
    setState((prev) => {
      const currentLog = getDailyLog(prev, todayKey);
      const patch = buildWorkoutDonePatch(currentLog, dayNumber, markDone);
      let nextExerciseHistory = prev.exerciseHistory;

      // When explicitly unmarking a completed day, mark today's sets as undone (preserving weights/reps)
      // so WorkoutsTab exercise rows and TodayTab stay 100% consistent
      if (!markDone && targetDay) {
        nextExerciseHistory = { ...prev.exerciseHistory };
        targetDay.exercises.forEach((ex) => {
          const list = nextExerciseHistory[ex.id];
          if (!Array.isArray(list)) return;
          nextExerciseHistory[ex.id] = list.map((item) =>
            item && item.date === todayKey
              ? {
                  ...item,
                  sets: (item.sets || []).map((s) => ({ ...s, done: false })),
                }
              : item
          );
        });
      }

      return {
        ...prev,
        exerciseHistory: nextExerciseHistory,
        dailyLogs: {
          ...prev.dailyLogs,
          [todayKey]: { ...currentLog, ...patch },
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
              <span
                className={`q-sync-pill ${syncStatus}`}
                title={
                  syncStatus === 'offline'
                    ? 'محفوظ على جهازك — هيتزامن تلقائي أول ما النت يرجع'
                    : syncStatus === 'saving'
                    ? 'جاري الحفظ في السحابة...'
                    : 'متزامن مع حسابك'
                }
              >
                <span className="q-sync-dot" />
                {syncStatus === 'offline' ? 'أوفلاين' : syncStatus === 'saving' ? 'حفظ...' : 'متزامن'}
              </span>

              <button
                type="button"
                className="q-icon-btn"
                aria-label="تبديل الوضع الداكن والفاتح"
                onClick={toggleTheme}
              >
                {state.theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
              </button>
            </div>
          </div>
        </header>

        {/* Clean Centered Desktop 5-Tab Pill */}
        <nav className="q-desktop-nav" aria-label="التنقل الرئيسي">
          <div className="q-nav-track">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const badgeCount = item.id === 'todos' ? pendingTodosToday : 0;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`q-nav-tab ${activeTab === item.id ? 'active' : ''}`}
                  onClick={() => handleSelectTab(item.id)}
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
          {/* Native Borderless Mobile Large-Title Row (Ultra-Clean without extra gear clutter) */}
          <div className="q-mob-screen-head">
            <div className="q-mob-title-wrap">
              <span className="q-mob-screen-title">{currentTabLabel}</span>
              <span className="q-mob-week-chip num" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <span>{currentUser.name} · أسبوع {state.currentWeek}</span>
                {syncStatus !== 'synced' && (
                  <span className={`q-sync-pill ${syncStatus}`} style={{ padding: '1px 6px' }}>
                    <span className="q-sync-dot" />
                    {syncStatus === 'offline' ? 'أوفلاين' : 'حفظ...'}
                  </span>
                )}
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
            </div>
          </div>

          {isPreviewingOther && (
            <div
              className="q-note-line"
              style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}
            >
              <span>
                وضع معاينة فقط: <strong>{plan.shortLabel}</strong>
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
              pendingTodosCount={pendingTodosToday}
              onDismissOnboarding={() => {
                if (guardPreviewWrite()) return;
                setState((prev) => ({ ...prev, onboardingDismissed: true }));
              }}
              onUpdateDaily={handleUpdateDaily}
              onToggleWorkoutDay={handleToggleWorkoutDay}
              onGoToWorkoutDay={handleGoToWorkoutDay}
              onStartWorkoutFlow={startWorkoutFlow}
              onStartBackFlow={startBackFlow}
              onStartMorningCheckin={() => setMorningFlowOpen(true)}
              onOpenDevices={() => openAccountSection('devices')}
              onOpenProgress={() => openAccountSection('progress')}
              onNavigate={(tab) => handleSelectTab(tab)}
              onShowToast={showToast}
            />
          )}

          <AppErrorBoundary resetKey={`${activeTab}-${accountSubView}`}>
            <Suspense fallback={<TabFallback />}>
              {activeTab === 'todos' && (
                <TodosTab
                  state={state}
                  onChangeTodos={(nextTodos) => {
                    if (guardPreviewWrite()) return;
                    setState((prev) => ({
                      ...prev,
                      todos: nextTodos,
                    }));
                  }}
                  onShowToast={showToast}
                />
              )}

              {activeTab === 'workouts' && (
                <WorkoutsTab
                  state={effectiveState}
                  selectedDay={selectedDay}
                  onSelectDay={setSelectedDay}
                  onUpdateDaily={handleUpdateDaily}
                  onToggleWorkoutDay={handleToggleWorkoutDay}
                  onSaveExercise={handleSaveExercise}
                  onChangeWeek={(w) => {
                    if (guardPreviewWrite()) return;
                    setState((prev) => ({ ...prev, currentWeek: w }));
                  }}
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
                  onRefreshHousehold={() => refreshHousehold(false)}
                  onUpdateDayLog={handleUpdateDayLog}
                  onAddMissingToShopping={handleAddMissingToShopping}
                  onToggleMealDeduct={handleToggleMealDeduct}
                  onToggleRamadan={() => {
                    if (guardPreviewWrite()) return;
                    setState((prev) => ({ ...prev, ramadanMode: !prev.ramadanMode }));
                  }}
                  onToggleBreastfeeding={() => {
                    if (guardPreviewWrite()) return;
                    setState((prev) => ({ ...prev, breastfeedingMode: !prev.breastfeedingMode }));
                  }}
                  onShowToast={showToast}
                />
              )}

              {activeTab === 'account' && (
                <ProfileTab
                  subView={accountSubView}
                  onChangeSubView={setAccountSubView}
                  state={effectiveState}
                  currentUser={currentUser}
                  household={household}
                  familySize={effectiveFamilySize}
                  sharedMealsByDate={householdState?.sharedMealsByDate || null}
                  syncStatus={syncStatus}
                  previewPlanId={previewPlanId}
                  onChangePreviewPlan={setPreviewPlanId}
                  onHouseholdChanged={async () => {
                    await onRefreshUser();
                    await refreshHousehold(true);
                  }}
                  onUpdateDayLog={handleUpdateDayLog}
                  onUpdatePantry={handleUpdatePantry}
                  onUpdateShoppingList={handleUpdateShoppingList}
                  onUpdateShoppingExtras={handleUpdateShoppingExtras}
                  onPurchaseItems={handlePurchaseItems}
                  onAddMissingToShopping={handleAddMissingToShopping}
                  onToggleMealDeduct={handleToggleMealDeduct}
                  onMergeDeviceRecords={(records) => {
                    if (guardPreviewWrite()) return;
                    setState((prev) => mergeHealthRecordsIntoState(prev, records));
                  }}
                  onReloadCloudState={(nextRawState) => {
                    const ownPlan = getPlanById(currentUser.planId);
                    const normalized = normalizeState(nextRawState, ownPlan.USER_PROFILE);
                    skipNextCloudSave.current = true;
                    setState(normalized);
                    saveState(normalized, currentUser.id);
                  }}
                  onAddBodyEntry={(entry) => {
                    if (guardPreviewWrite()) return;
                    setState((prev) => ({ ...prev, bodyEntries: [...prev.bodyEntries, entry] }));
                  }}
                  onDeleteBodyEntry={(id) => {
                    if (guardPreviewWrite()) return;
                    const removed = stateRef.current.bodyEntries.find((e) => e.id === id);
                    setState((prev) => ({
                      ...prev,
                      bodyEntries: prev.bodyEntries.filter((e) => e.id !== id),
                    }));
                    if (removed) {
                      showToast('تم حذف القياس', () => {
                        setState((prev) => ({
                          ...prev,
                          bodyEntries: prev.bodyEntries.some((e) => e.id === removed.id)
                            ? prev.bodyEntries
                            : [...prev.bodyEntries, removed],
                        }));
                      });
                    } else {
                      showToast('تم حذف القياس');
                    }
                  }}
                  onToggleTheme={toggleTheme}
                  onToggleRamadan={() => {
                    if (guardPreviewWrite()) return;
                    setState((prev) => ({ ...prev, ramadanMode: !prev.ramadanMode }));
                  }}
                  onChangeWeek={(w) => {
                    if (guardPreviewWrite()) return;
                    setState((prev) => ({ ...prev, currentWeek: w }));
                  }}
                  onUpdateEquipment={(eq) => {
                    if (guardPreviewWrite()) return;
                    setState((prev) => ({ ...prev, equipment: eq }));
                  }}
                  onImportState={(imported) => {
                    if (guardPreviewWrite()) return;
                    setState(imported);
                  }}
                  onStartTimer={startTimer}
                  onStartBackFlow={startBackFlow}
                  onLogout={onLogout}
                  onShowToast={showToast}
                />
              )}
            </Suspense>
          </AppErrorBoundary>
        </main>

        {/* Clean 5-Tab Mobile Bottom Nav */}
        <nav className="q-mobile-nav" aria-label="التنقل السريع">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            const badgeCount = item.id === 'todos' ? pendingTodosToday : 0;
            return (
              <button
                key={item.id}
                type="button"
                className={`q-mob-tab ${active ? 'active' : ''}`}
                onClick={() => handleSelectTab(item.id)}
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

        {/* Lazy-Mounted Full-Screen Session Overlays */}
        <AppErrorBoundary resetKey={`${sessionFlow.open}-${morningFlowOpen}`}>
          <Suspense fallback={null}>
            {sessionFlow.open && (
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
            )}

            {morningFlowOpen && (
              <MorningCheckinFlow
                open={morningFlowOpen}
                state={effectiveState}
                onClose={() => setMorningFlowOpen(false)}
                onSaveCheckin={(entry) => {
                  if (guardPreviewWrite()) return;
                  setState((prev) => ({ ...prev, bodyEntries: [...prev.bodyEntries, entry] }));
                  handleUpdateDaily({
                    shoulderPain: entry.shoulderPain,
                    backTightness: entry.backTightness,
                  });
                }}
                onShowToast={showToast}
              />
            )}
          </Suspense>
        </AppErrorBoundary>

        {toast && (
          <div className="q-toast" role="status" aria-live="polite">
            <span>{toast.msg}</span>
            {toast.onUndo && (
              <button
                type="button"
                className="q-toast-undo"
                onClick={() => {
                  const fn = toast.onUndo;
                  setToast(null);
                  fn();
                  showToast('تم التراجع ✓');
                }}
              >
                تراجع
              </button>
            )}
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
        saveLastAuthUser(res.data.user);
        setCurrentUser(res.data.user);
        setAuthStatus('authenticated');
        return;
      }
      if (res.ok && res.data?.needsSetup) {
        clearLastAuthUser();
        setCurrentUser(null);
        setAuthStatus('needs_setup');
        return;
      }
      // Explicit server rejection (session expired/logged out) -> clear offline session cache
      clearLastAuthUser();
      setCurrentUser(null);
      setAuthStatus('unauthenticated');
    } catch {
      // Offline cold-start: keep returning users inside the app using their local cached profile & data
      const cachedUser = loadLastAuthUser();
      if (cachedUser) {
        setCurrentUser(cachedUser);
        setAuthStatus('authenticated');
        return;
      }
      if (!silent) {
        setCurrentUser(null);
        setAuthStatus('unauthenticated');
      }
    }
  }, []);

  useEffect(() => {
    checkSession(false);
    const onOnline = () => checkSession(true);
    window.addEventListener('online', onOnline);
    return () => window.removeEventListener('online', onOnline);
  }, [checkSession]);

  const handleLogout = async () => {
    try {
      await logout();
    } catch {
      // ignore
    }
    clearLastAuthUser();
    setCurrentUser(null);
    setAuthStatus('unauthenticated');
  };

  if (authStatus !== 'authenticated' || !currentUser) {
    return (
      <AuthGate
        status={authStatus}
        onAuthenticated={(user) => {
          saveLastAuthUser(user);
          setCurrentUser(user);
          setAuthStatus('authenticated');
        }}
        onRetry={() => checkSession(false)}
      />
    );
  }

  return (
    <AppErrorBoundary onRetry={() => window.location.reload()}>
      <AuthenticatedApp
        currentUser={currentUser}
        onRefreshUser={() => checkSession(true)}
        onLogout={handleLogout}
      />
    </AppErrorBoundary>
  );
}
