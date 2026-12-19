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

  // Global slim floating timer (auto-triggered on set check or back-release drill)
  const [timerState, setTimerState] = useState({ visible: false, key: 0, sec: 60, label: 'راحة' });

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

  const phaseNum = getPhaseFromWeek(state.currentWeek);

  return (
    <div>
      {/* Minimal Glass Header */}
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
        {activeTab === 'today' && (
          <TodayTab
            state={state}
            onUpdateDaily={handleUpdateDaily}
            onGoToWorkoutDay={handleGoToWorkoutDay}
            onNavigate={(tab) => {
              setActiveTab(tab);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenCoachSheet={openCoachSheet}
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
      {timerState.visible && (
        <TimerBar
          initialSec={timerState.sec}
          label={timerState.label}
          autoStartKey={timerState.key}
          onClose={() => setTimerState((prev) => ({ ...prev, visible: false }))}
        />
      )}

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
