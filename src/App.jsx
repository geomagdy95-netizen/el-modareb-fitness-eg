import React, { useEffect, useState } from 'react';
import {
  CalendarCheck,
  Dumbbell,
  LineChart,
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
  saveState,
} from './utils/storage';
import TodayTab from './components/TodayTab';
import WorkoutsTab from './components/WorkoutsTab';
import NutritionTab from './components/NutritionTab';
import ProgressTab from './components/ProgressTab';
import CoachSheet from './components/CoachSheet';
import TimerBar from './components/TimerBar';
import GuidedSessionFlow from './components/GuidedSessionFlow';
import MorningCheckinFlow from './components/MorningCheckinFlow';

const NAV_ITEMS = [
  { id: 'today', label: 'اليوم', icon: CalendarCheck },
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

export default function App() {
  const [state, setState] = useState(() => loadState());
  const [activeTab, setActiveTab] = useState('today');
  const [selectedDay, setSelectedDay] = useState(() => getSuggestedDayNumber());
  const [toast, setToast] = useState('');

  // Slide-over Coach/Joints/Settings Sheet
  const [coachSheetOpen, setCoachSheetOpen] = useState(false);
  const [coachSection, setCoachSection] = useState('back');

  // Full-screen Guided Session Flow ('workout' | 'back')
  const [sessionFlow, setSessionFlow] = useState({ open: false, mode: 'workout', dayNumber: 1, phaseId: 1 });

  // 15-Second Morning Check-In Guided Flow
  const [morningFlowOpen, setMorningFlowOpen] = useState(false);

  // Global slim floating timer
  const [timerState, setTimerState] = useState({ visible: false, key: 0, sec: 60, label: 'راحة' });

  // Native PWA Install Prompt (Android Chrome / Edge / Desktop)
  const [installPrompt, setInstallPrompt] = useState(null);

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

  const handleInstallPwa = async () => {
    if (!installPrompt) return;
    installPrompt.prompt();
    const { outcome } = await installPrompt.userChoice;
    if (outcome === 'accepted') {
      setInstallPrompt(null);
      showToast('تم تثبيت قَوَام كتطبيق على موبايلك ✓');
    }
  };

  useEffect(() => {
    saveState(state);
  }, [state]);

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

  const handleUpdateDaily = (patch) => {
    const todayKey = getTodayKey();
    setState((prev) => {
      const current = getDailyLog(prev, todayKey);
      return {
        ...prev,
        dailyLogs: {
          ...prev.dailyLogs,
          [todayKey]: { ...current, ...patch },
        },
      };
    });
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

  return (
    <div className="q-app-shell">
      {/* Desktop-Only Minimal Glass Header (hidden on mobile for native app feel) */}
      <header className="q-header">
        <div className="q-header-inner">
          <div className="q-brand">
            <div className="q-brand-mark">
              <QawamLogoMark />
            </div>
            <div>
              <div className="q-brand-name">قَوَام</div>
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
              onClick={() => openCoachSheet('back')}
            >
              <SlidersHorizontal size={15} />
              <span>المفاصل والإعدادات</span>
            </button>
          </div>
        </div>
      </header>

      {/* Clean Centered Desktop 4-Tab Pill */}
      <nav className="q-desktop-nav" aria-label="التنقل الرئيسي">
        <div className="q-nav-track">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                className={`q-nav-tab ${activeTab === item.id ? 'active' : ''}`}
                onClick={() => setActiveTab(item.id)}
              >
                <Icon size={16} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Centered Single-Column Content */}
      <main className="q-main">
        {/* Native Borderless Mobile Large-Title Row (no extra website header bar) */}
        <div className="q-mob-screen-head">
          <div className="q-mob-title-wrap">
            <span className="q-mob-screen-title">{currentTabLabel}</span>
            <span className="q-mob-week-chip num">أسبوع {state.currentWeek}</span>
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

        {activeTab === 'today' && (
          <TodayTab
            state={state}
            onUpdateDaily={handleUpdateDaily}
            onGoToWorkoutDay={handleGoToWorkoutDay}
            onStartWorkoutFlow={startWorkoutFlow}
            onStartBackFlow={startBackFlow}
            onStartMorningCheckin={() => setMorningFlowOpen(true)}
            onNavigate={(tab) => {
              setActiveTab(tab);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onShowToast={showToast}
          />
        )}

        {activeTab === 'workouts' && (
          <WorkoutsTab
            state={state}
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
            state={state}
            onUpdateDaily={handleUpdateDaily}
            onToggleRamadan={() =>
              setState((prev) => ({ ...prev, ramadanMode: !prev.ramadanMode }))
            }
            onShowToast={showToast}
          />
        )}

        {activeTab === 'progress' && (
          <ProgressTab
            state={state}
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
            onShowToast={showToast}
          />
        )}
      </main>

      {/* Clean 4-Tab Mobile Bottom Nav */}
      <nav className="q-mobile-nav" aria-label="التنقل السريع">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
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
        state={state}
        onClose={() => setSessionFlow((prev) => ({ ...prev, open: false }))}
        onUpdateDaily={handleUpdateDaily}
        onSaveExercise={handleSaveExercise}
        onSwitchToBackFlow={startBackFlow}
        onShowToast={showToast}
      />

      {/* 15-Second Guided Morning Check-In Flow */}
      <MorningCheckinFlow
        open={morningFlowOpen}
        state={state}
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

      {/* Global Slide-Over Sheet for Joints, Back Release, Pain Scale, Theme & Equipment */}
      <CoachSheet
        open={coachSheetOpen}
        initialSection={coachSection}
        state={state}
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
  );
}
