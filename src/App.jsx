import React, { useEffect, useState } from 'react';
import {
  CalendarCheck,
  Dumbbell,
  HeartPulse,
  LineChart,
  Utensils,
} from 'lucide-react';
import { USER_PROFILE } from './data/planData';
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
import CoachTab from './components/CoachTab';

const NAV_ITEMS = [
  { id: 'today', label: 'النهاردة', icon: CalendarCheck },
  { id: 'workouts', label: 'التمرين', icon: Dumbbell },
  { id: 'nutrition', label: 'الأكل', icon: Utensils },
  { id: 'progress', label: 'تقدّمك', icon: LineChart },
  { id: 'coach', label: 'المدرّب', icon: HeartPulse },
];

export default function App() {
  const [state, setState] = useState(() => loadState());
  const [activeTab, setActiveTab] = useState('today');
  const [selectedDay, setSelectedDay] = useState(() => getSuggestedDayNumber());
  const [toast, setToast] = useState('');

  useEffect(() => {
    saveState(state);
  }, [state]);

  const showToast = (msg) => {
    setToast(msg);
  };

  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(() => setToast(''), 2800);
    return () => clearTimeout(t);
  }, [toast]);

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

  const handleAddBodyEntry = (entry) => {
    setState((prev) => ({
      ...prev,
      bodyEntries: [...prev.bodyEntries, entry],
    }));
  };

  const handleDeleteBodyEntry = (id) => {
    setState((prev) => ({
      ...prev,
      bodyEntries: prev.bodyEntries.filter((e) => e.id !== id),
    }));
    showToast('تم حذف القياس');
  };

  const handleGoToWorkoutDay = (dayNum) => {
    setSelectedDay(dayNum);
    setActiveTab('workouts');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const phaseNum = getPhaseFromWeek(state.currentWeek);

  return (
    <div>
      {/* Sticky Header */}
      <header className="app-header">
        <div className="header-inner">
          <div className="brand">
            <div className="brand-mark" aria-hidden="true">
              <Dumbbell size={21} />
            </div>
            <div>
              <div className="brand-title">المدرّب</div>
              <div className="brand-sub">خطتك للـ ٦ شهور · المرحلة {phaseNum}</div>
            </div>
          </div>

          <nav className="desktop-nav" aria-label="التنقل الرئيسي">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`nav-btn ${activeTab === item.id ? 'active' : ''}`}
                  onClick={() => setActiveTab(item.id)}
                >
                  <Icon size={17} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="week-switcher">
            <span>الأسبوع</span>
            <select
              aria-label="اختيار الأسبوع الحالي"
              value={state.currentWeek}
              onChange={(e) =>
                setState((prev) => ({ ...prev, currentWeek: Number(e.target.value) }))
              }
            >
              {Array.from({ length: USER_PROFILE.totalWeeks }).map((_, idx) => (
                <option key={idx + 1} value={idx + 1}>
                  {idx + 1} / ٢٦
                </option>
              ))}
            </select>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="main-wrap">
        {activeTab === 'today' && (
          <TodayTab
            state={state}
            onUpdateDaily={handleUpdateDaily}
            onGoToWorkoutDay={handleGoToWorkoutDay}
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
            onAddBodyEntry={handleAddBodyEntry}
            onDeleteBodyEntry={handleDeleteBodyEntry}
            onImportState={(imported) => setState(imported)}
            onShowToast={showToast}
          />
        )}

        {activeTab === 'coach' && (
          <CoachTab
            state={state}
            onUpdateEquipment={(eq) => setState((prev) => ({ ...prev, equipment: eq }))}
            onShowToast={showToast}
          />
        )}
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="mobile-nav" aria-label="التنقل السريع">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              className={`mobile-nav-btn ${active ? 'active' : ''}`}
              onClick={() => {
                setActiveTab(item.id);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            >
              <span className="mob-icon-wrap">
                <Icon size={19} />
              </span>
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Toast Feedback */}
      {toast && (
        <div className="toast" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </div>
  );
}
