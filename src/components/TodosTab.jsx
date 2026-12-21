import React, { useMemo, useState } from 'react';
import {
  CalendarArrowUp,
  Check,
  Clock,
  MoreHorizontal,
  Pencil,
  Plus,
  Repeat,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import { getTodayKey } from '../utils/storage';

const EGYPT_DAYS_SHORT = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

const PRIORITIES = [
  { id: 'normal', label: 'عادي', pillClass: 'q-pill-subtle', weight: 1 },
  { id: 'high', label: 'مهم', pillClass: 'q-pill-amber', weight: 2 },
  { id: 'urgent', label: 'عاجل', pillClass: 'q-pill-red', weight: 3 },
];

const CATEGORIES = [
  { id: 'personal', label: 'شخصي' },
  { id: 'work', label: 'شغل' },
  { id: 'home', label: 'بيت' },
  { id: 'errand', label: 'مشوار' },
];

const PERIODS = [
  { id: 'any', label: 'أي وقت', order: 4 },
  { id: 'morning', label: 'الصبح', order: 1 },
  { id: 'afternoon', label: 'الضهر', order: 2 },
  { id: 'evening', label: 'بالليل', order: 3 },
];

function formatDateKey(dateObj) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getTomorrowKey(baseDateKey) {
  const [y, m, d] = baseDateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + 1);
  return formatDateKey(dt);
}

function buildWeekStrip() {
  const list = [];
  const base = new Date();
  for (let offset = -1; offset <= 5; offset++) {
    const dt = new Date(base);
    dt.setDate(base.getDate() + offset);
    const key = formatDateKey(dt);
    const shortLabel =
      offset === 0
        ? 'النهاردة'
        : offset === 1
        ? 'بكرة'
        : offset === -1
        ? 'إمبارح'
        : EGYPT_DAYS_SHORT[dt.getDay()];
    list.push({
      key,
      dayNum: dt.getDate(),
      weekday: EGYPT_DAYS_SHORT[dt.getDay()],
      shortLabel,
      isToday: offset === 0,
    });
  }
  return list;
}

export function isTodoDoneOnDate(todo, dateKey) {
  if (!todo) return false;
  if (todo.repeatDaily) {
    return Boolean(todo.completedDates && todo.completedDates[dateKey]);
  }
  return Boolean(todo.completed);
}

export function isTodoActiveOnDate(todo, dateKey) {
  if (!todo) return false;
  if (todo.repeatDaily) {
    return !todo.startDate || todo.startDate <= dateKey;
  }
  return todo.date === dateKey;
}

export function countPendingTodosForDate(todos, dateKey = getTodayKey()) {
  if (!Array.isArray(todos)) return 0;
  return todos.filter((t) => isTodoActiveOnDate(t, dateKey) && !isTodoDoneOnDate(t, dateKey)).length;
}

function TodoProgressRing({ done, total }) {
  const radius = 24;
  const circumference = 2 * Math.PI * radius;
  const ratio = total > 0 ? done / total : 0;
  const offset = circumference - ratio * circumference;

  return (
    <div style={{ position: 'relative', width: 60, height: 60, flexShrink: 0, display: 'grid', placeItems: 'center' }}>
      <svg width="60" height="60" viewBox="0 0 60 60" style={{ transform: 'rotate(-90deg)' }}>
        <circle cx="30" cy="30" r={radius} fill="none" stroke="var(--subtle)" strokeWidth="5" />
        <circle
          cx="30"
          cy="30"
          r={radius}
          fill="none"
          stroke="var(--emerald)"
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 0.35s ease' }}
        />
      </svg>
      <span className="num" style={{ position: 'absolute', fontSize: '0.78rem', fontWeight: 700 }}>
        {done}/{total}
      </span>
    </div>
  );
}

export default function TodosTab({ state, onChangeTodos, onShowToast }) {
  const todos = Array.isArray(state.todos) ? state.todos : [];
  const todayKey = getTodayKey();
  const weekDays = useMemo(() => buildWeekStrip(), []);

  const [selectedDateKey, setSelectedDateKey] = useState(todayKey);
  const [filter, setFilter] = useState('all'); // 'all' | 'pending' | 'done' | 'daily'

  // Quick-add form state
  const [title, setTitle] = useState('');
  const [showOptions, setShowOptions] = useState(false);
  const [priority, setPriority] = useState('normal');
  const [category, setCategory] = useState('personal');
  const [period, setPeriod] = useState('any');
  const [repeatDaily, setRepeatDaily] = useState(false);

  // Inline edit & contextual row menu state
  const [editingId, setEditingId] = useState(null);
  const [editDraft, setEditDraft] = useState(null);
  const [openMenuId, setOpenMenuId] = useState(null);

  const selectedDayMeta = weekDays.find((d) => d.key === selectedDateKey) || weekDays[1];

  const dayTodos = useMemo(() => {
    const priorityMap = { urgent: 3, high: 2, normal: 1 };
    const periodMap = { morning: 1, afternoon: 2, evening: 3, any: 4 };
    return todos
      .filter((t) => isTodoActiveOnDate(t, selectedDateKey))
      .sort((a, b) => {
        const doneA = isTodoDoneOnDate(a, selectedDateKey) ? 1 : 0;
        const doneB = isTodoDoneOnDate(b, selectedDateKey) ? 1 : 0;
        if (doneA !== doneB) return doneA - doneB;
        const pDiff = (priorityMap[b.priority] || 1) - (priorityMap[a.priority] || 1);
        if (pDiff !== 0) return pDiff;
        const tDiff = (periodMap[a.period] || 4) - (periodMap[b.period] || 4);
        if (tDiff !== 0) return tDiff;
        return (a.createdAt || 0) - (b.createdAt || 0);
      });
  }, [todos, selectedDateKey]);

  const overdueTodos = useMemo(
    () => todos.filter((t) => !t.repeatDaily && !t.completed && t.date && t.date < todayKey),
    [todos, todayKey]
  );

  const totalCount = dayTodos.length;
  const doneCount = dayTodos.filter((t) => isTodoDoneOnDate(t, selectedDateKey)).length;
  const pendingCount = totalCount - doneCount;
  const dailyRepeatCount = dayTodos.filter((t) => t.repeatDaily).length;
  const completedOneOffCount = dayTodos.filter((t) => !t.repeatDaily && t.completed).length;

  const filteredTodos = useMemo(() => {
    if (filter === 'pending') return dayTodos.filter((t) => !isTodoDoneOnDate(t, selectedDateKey));
    if (filter === 'done') return dayTodos.filter((t) => isTodoDoneOnDate(t, selectedDateKey));
    if (filter === 'daily') return dayTodos.filter((t) => t.repeatDaily);
    return dayTodos;
  }, [dayTodos, filter, selectedDateKey]);

  const handleAddTodo = (e) => {
    e.preventDefault();
    const clean = title.trim();
    if (!clean) return;
    const newItem = {
      id: `todo_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      title: clean,
      date: selectedDateKey,
      startDate: repeatDaily ? selectedDateKey : undefined,
      repeatDaily,
      completed: false,
      completedDates: {},
      priority,
      category,
      period,
      createdAt: Date.now(),
    };
    onChangeTodos([newItem, ...todos]);
    setTitle('');
    setPriority('normal');
    setCategory('personal');
    setPeriod('any');
    setRepeatDaily(false);
    setShowOptions(false);
    onShowToast(repeatDaily ? 'تمت إضافة مهمة متكررة يومياً ✓' : 'تمت إضافة المهمة ✓');
  };

  const handleToggleTodo = (todo) => {
    const currentlyDone = isTodoDoneOnDate(todo, selectedDateKey);
    const nextTodos = todos.map((item) => {
      if (item.id !== todo.id) return item;
      if (item.repeatDaily) {
        const nextDates = { ...(item.completedDates || {}) };
        if (currentlyDone) {
          delete nextDates[selectedDateKey];
        } else {
          nextDates[selectedDateKey] = true;
        }
        return { ...item, completedDates: nextDates };
      }
      return { ...item, completed: !currentlyDone };
    });
    onChangeTodos(nextTodos);

    if (!currentlyDone && pendingCount === 1 && totalCount > 0) {
      onShowToast('عاش! خلّصت كل مهام اليوم ✓');
    }
  };

  const handleDeleteTodo = (id) => {
    const prevTodos = todos;
    onChangeTodos(todos.filter((t) => t.id !== id));
    if (editingId === id) {
      setEditingId(null);
      setEditDraft(null);
    }
    setOpenMenuId(null);
    onShowToast('تم حذف المهمة', () => onChangeTodos(prevTodos));
  };

  const handleMoveToTomorrow = (todo) => {
    const nextDate = getTomorrowKey(selectedDateKey);
    const nextTodos = todos.map((item) =>
      item.id === todo.id ? { ...item, date: nextDate, completed: false } : item
    );
    onChangeTodos(nextTodos);
    onShowToast('تم ترحيل المهمة لبكرة ✓');
  };

  const handleCarryOverAll = () => {
    if (overdueTodos.length === 0) return;
    const overdueIds = new Set(overdueTodos.map((t) => t.id));
    const nextTodos = todos.map((item) =>
      overdueIds.has(item.id) ? { ...item, date: todayKey } : item
    );
    onChangeTodos(nextTodos);
    onShowToast(`تم نقل ${overdueTodos.length} مهام للنهاردة ✓`);
  };

  const handleClearCompleted = () => {
    const nextTodos = todos.filter(
      (item) => !(!item.repeatDaily && item.date === selectedDateKey && item.completed)
    );
    onChangeTodos(nextTodos);
    onShowToast('تم مسح المهام المكتملة');
  };

  const startEdit = (todo) => {
    setEditingId(todo.id);
    setEditDraft({
      title: todo.title,
      priority: todo.priority || 'normal',
      category: todo.category || 'personal',
      period: todo.period || 'any',
      repeatDaily: Boolean(todo.repeatDaily),
    });
  };

  const saveEdit = (id) => {
    if (!editDraft || !editDraft.title.trim()) return;
    const nextTodos = todos.map((item) => {
      if (item.id !== id) return item;
      return {
        ...item,
        title: editDraft.title.trim(),
        priority: editDraft.priority,
        category: editDraft.category,
        period: editDraft.period,
        repeatDaily: editDraft.repeatDaily,
        startDate: editDraft.repeatDaily ? item.startDate || selectedDateKey : undefined,
        date: item.date || selectedDateKey,
      };
    });
    onChangeTodos(nextTodos);
    setEditingId(null);
    setEditDraft(null);
    onShowToast('تم تعديل المهمة ✓');
  };

  const activeOptionsCount =
    (priority !== 'normal' ? 1 : 0) +
    (category !== 'personal' ? 1 : 0) +
    (period !== 'any' ? 1 : 0) +
    (repeatDaily ? 1 : 0);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* 7-Day Flexible Date Strip */}
      <div className="q-day-strip" role="tablist" aria-label="اختر اليوم لعرض المهام">
        {weekDays.map((d) => {
          const pendingForD = countPendingTodosForDate(todos, d.key);
          const active = d.key === selectedDateKey;
          return (
            <button
              key={d.key}
              type="button"
              role="tab"
              aria-selected={active}
              className={`q-day-btn ${active ? 'active' : ''}`}
              onClick={() => {
                setSelectedDateKey(d.key);
                setEditingId(null);
              }}
            >
              <span className="q-day-num">{d.dayNum}</span>
              <span className="q-day-label">{d.shortLabel}</span>
              {pendingForD > 0 && (
                <span
                  style={{
                    width: 5,
                    height: 5,
                    borderRadius: 999,
                    background: 'var(--emerald)',
                    marginTop: 2,
                  }}
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Daily Summary Card */}
      <section className="q-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 14 }}>
          <div style={{ minWidth: 0 }}>
            <p className="q-quiet" style={{ marginBottom: 4 }}>
              مهام {selectedDayMeta.shortLabel} ({selectedDayMeta.weekday})
            </p>
            <h1 className="q-page-title">قايمة مهامي اليومية</h1>
            <p className="q-quiet" style={{ marginTop: 4 }}>
              {totalCount === 0
                ? 'رتّب يومك واكتب الحاجات اللي محتاج تخلّصها'
                : pendingCount === 0
                ? 'عاش! خلّصت كل مهامك لليوم ده ✓'
                : `باقي ${pendingCount} ${pendingCount === 1 ? 'مهمة' : 'مهام'} · خلّصت ${doneCount} من ${totalCount}`}
            </p>
          </div>
          <TodoProgressRing done={doneCount} total={totalCount} />
        </div>

        {/* Smart Filter Chips — Shown Only When List Has Multiple Items or Repeats */}
        {(totalCount > 3 || dailyRepeatCount > 0 || filter !== 'all') && (
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <button
              type="button"
              className={`q-pill ${filter === 'all' ? 'q-pill-emerald' : 'q-pill-subtle'}`}
              onClick={() => setFilter('all')}
            >
              الكل ({totalCount})
            </button>
            <button
              type="button"
              className={`q-pill ${filter === 'pending' ? 'q-pill-emerald' : 'q-pill-subtle'}`}
              onClick={() => setFilter('pending')}
            >
              باقي ({pendingCount})
            </button>
            <button
              type="button"
              className={`q-pill ${filter === 'done' ? 'q-pill-emerald' : 'q-pill-subtle'}`}
              onClick={() => setFilter('done')}
            >
              خلصت ({doneCount})
            </button>
            {dailyRepeatCount > 0 && (
              <button
                type="button"
                className={`q-pill ${filter === 'daily' ? 'q-pill-emerald' : 'q-pill-subtle'}`}
                onClick={() => setFilter('daily')}
              >
                يومية ({dailyRepeatCount})
              </button>
            )}
          </div>
        )}
      </section>

      {/* Carry-over Banner for Unfinished Tasks from Previous Days */}
      {selectedDateKey === todayKey && overdueTodos.length > 0 && (
        <div
          className="q-note-line"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            flexWrap: 'wrap',
          }}
        >
          <span>
            عندك <strong>{overdueTodos.length}</strong>{' '}
            {overdueTodos.length === 1 ? 'مهمة ما خلصتش' : 'مهام ما خلصتش'} من أيام فاتت
          </span>
          <button
            type="button"
            className="q-btn q-btn-subtle q-btn-sm"
            onClick={handleCarryOverAll}
          >
            انقلها للنهاردة
          </button>
        </div>
      )}

      {/* Quick Add Card */}
      <section className="q-card q-card-tight">
        <form onSubmit={handleAddTodo} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <input
              type="text"
              className="q-input"
              style={{ flex: 1, minWidth: 0 }}
              placeholder="اكتب مهمة جديدة..."
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
            <button
              type="button"
              className={`q-icon-circle ${showOptions || activeOptionsCount > 0 ? 'q-todo-opt-active' : ''}`}
              aria-label="خيارات المهمة (الأولوية، التصنيف، التكرار)"
              title="الأولوية والتصنيف والتكرار"
              onClick={() => setShowOptions((prev) => !prev)}
              style={{ flexShrink: 0, position: 'relative' }}
            >
              <SlidersHorizontal size={15} />
              {activeOptionsCount > 0 && (
                <span className="q-todo-mini-dot" aria-hidden="true" />
              )}
            </button>
            <button
              type="submit"
              className="q-btn q-btn-primary q-btn-sm"
              style={{ height: 42, paddingInline: 14, flexShrink: 0 }}
              disabled={!title.trim()}
            >
              <Plus size={15} />
              <span>إضافة</span>
            </button>
          </div>

          {/* Quick Options Strip */}
          {showOptions && (
            <div className="q-todo-options-panel">
              <div className="q-todo-opt-row">
                <span className="q-quiet" style={{ minWidth: 50 }}>الأولوية:</span>
                <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                  {PRIORITIES.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      className={`q-pill ${priority === p.id ? (p.id === 'normal' ? 'q-pill-emerald' : p.pillClass) : 'q-pill-subtle'}`}
                      onClick={() => setPriority(p.id)}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="q-todo-opt-row">
                <span className="q-quiet" style={{ minWidth: 50 }}>التصنيف:</span>
                <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                  {CATEGORIES.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      className={`q-pill ${category === c.id ? 'q-pill-emerald' : 'q-pill-subtle'}`}
                      onClick={() => setCategory(c.id)}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="q-todo-opt-row">
                <span className="q-quiet" style={{ minWidth: 50 }}>الوقت:</span>
                <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                  {PERIODS.map((per) => (
                    <button
                      key={per.id}
                      type="button"
                      className={`q-pill ${period === per.id ? 'q-pill-emerald' : 'q-pill-subtle'}`}
                      onClick={() => setPeriod(per.id)}
                    >
                      {per.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="q-todo-opt-row">
                <span className="q-quiet" style={{ minWidth: 50 }}>التكرار:</span>
                <button
                  type="button"
                  className={`q-pill ${repeatDaily ? 'q-pill-emerald' : 'q-pill-subtle'}`}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}
                  onClick={() => setRepeatDaily((prev) => !prev)}
                >
                  <Repeat size={12} />
                  <span>{repeatDaily ? 'متكررة كل يوم ✓' : 'مرة واحدة بس'}</span>
                </button>
              </div>
            </div>
          )}
        </form>
      </section>

      {/* Hairline Tasks List Card */}
      <section className="q-card">
        <div className="q-section-head">
          <h2 className="q-section-title">
            {filter === 'pending'
              ? 'المهام اللي لسه باقية'
              : filter === 'done'
              ? 'المهام اللي خلصت'
              : filter === 'daily'
              ? 'المهام المتكررة يومياً'
              : `مهام ${selectedDayMeta.shortLabel}`}
          </h2>
          {completedOneOffCount > 0 && (
            <button
              type="button"
              className="q-btn q-btn-ghost q-btn-sm"
              style={{ color: 'var(--muted)' }}
              onClick={handleClearCompleted}
            >
              مسح المكتمل ({completedOneOffCount})
            </button>
          )}
        </div>

        {filteredTodos.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '22px 10px' }}>
            <p className="q-quiet" style={{ fontSize: '0.86rem' }}>
              {totalCount === 0
                ? `مفيش مهام متسجلة ليوم ${selectedDayMeta.shortLabel} لسه — اكتب أول مهمة فوق.`
                : 'مفيش مهام في الفلتر ده.'}
            </p>
          </div>
        ) : (
          <div className="q-list">
            {filteredTodos.map((todo) => {
              const done = isTodoDoneOnDate(todo, selectedDateKey);
              const priorityMeta = PRIORITIES.find((p) => p.id === todo.priority) || PRIORITIES[0];
              const categoryMeta = CATEGORIES.find((c) => c.id === todo.category) || CATEGORIES[0];
              const periodMeta = PERIODS.find((p) => p.id === todo.period) || PERIODS[0];
              const isEditing = editingId === todo.id && editDraft;

              if (isEditing) {
                return (
                  <div key={todo.id} className="q-list-row" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 10 }}>
                    <input
                      type="text"
                      className="q-input"
                      value={editDraft.title}
                      onChange={(e) => setEditDraft((d) => ({ ...d, title: e.target.value }))}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          saveEdit(todo.id);
                        }
                      }}
                    />
                    <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                      {PRIORITIES.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          className={`q-pill ${editDraft.priority === p.id ? (p.id === 'normal' ? 'q-pill-emerald' : p.pillClass) : 'q-pill-subtle'}`}
                          onClick={() => setEditDraft((d) => ({ ...d, priority: p.id }))}
                        >
                          {p.label}
                        </button>
                      ))}
                      {CATEGORIES.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          className={`q-pill ${editDraft.category === c.id ? 'q-pill-emerald' : 'q-pill-subtle'}`}
                          onClick={() => setEditDraft((d) => ({ ...d, category: c.id }))}
                        >
                          {c.label}
                        </button>
                      ))}
                    </div>
                    <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', alignItems: 'center' }}>
                      {PERIODS.map((per) => (
                        <button
                          key={per.id}
                          type="button"
                          className={`q-pill ${editDraft.period === per.id ? 'q-pill-emerald' : 'q-pill-subtle'}`}
                          onClick={() => setEditDraft((d) => ({ ...d, period: per.id }))}
                        >
                          {per.label}
                        </button>
                      ))}
                      <button
                        type="button"
                        className={`q-pill ${editDraft.repeatDaily ? 'q-pill-emerald' : 'q-pill-subtle'}`}
                        style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
                        onClick={() => setEditDraft((d) => ({ ...d, repeatDaily: !d.repeatDaily }))}
                      >
                        <Repeat size={11} />
                        <span>كل يوم</span>
                      </button>
                    </div>
                    <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                      <button
                        type="button"
                        className="q-btn q-btn-ghost q-btn-sm"
                        onClick={() => {
                          setEditingId(null);
                          setEditDraft(null);
                        }}
                      >
                        <X size={14} /> إلغاء
                      </button>
                      <button
                        type="button"
                        className="q-btn q-btn-primary q-btn-sm"
                        onClick={() => saveEdit(todo.id)}
                        disabled={!editDraft.title.trim()}
                      >
                        <Check size={14} /> حفظ
                      </button>
                    </div>
                  </div>
                );
              }

              const menuOpen = openMenuId === todo.id;

              return (
                <div
                  key={todo.id}
                  className="q-list-row"
                  style={{ flexDirection: 'column', alignItems: 'stretch', gap: 4 }}
                >
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                    <button
                      type="button"
                      onClick={() => handleToggleTodo(todo)}
                      style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: 11,
                        textAlign: 'right',
                        flex: 1,
                        minWidth: 0,
                      }}
                    >
                      <span
                        className={`q-check-circle ${done ? 'checked' : ''}`}
                        style={{ marginTop: 2, flexShrink: 0 }}
                      >
                        <Check size={13} />
                      </span>
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div className={`q-todo-title ${done ? 'done' : ''}`}>{todo.title}</div>
                        <div className="q-todo-meta">
                          {todo.priority && todo.priority !== 'normal' && (
                            <span className={`q-pill ${priorityMeta.pillClass}`} style={{ padding: '1px 7px', fontSize: '0.68rem' }}>
                              {priorityMeta.label}
                            </span>
                          )}
                          <span className="q-quiet" style={{ fontSize: '0.73rem' }}>
                            {categoryMeta.label}
                          </span>
                          {todo.period && todo.period !== 'any' && (
                            <span className="q-quiet" style={{ fontSize: '0.73rem', display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                              <Clock size={11} /> {periodMeta.label}
                            </span>
                          )}
                          {todo.repeatDaily && (
                            <span style={{ fontSize: '0.72rem', color: 'var(--emerald)', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                              <Repeat size={11} /> يومياً
                            </span>
                          )}
                        </div>
                      </div>
                    </button>

                    {/* Single Calm Overflow Trigger (⋯) */}
                    <button
                      type="button"
                      className={`q-todo-action-btn ${menuOpen ? 'q-todo-opt-active' : ''}`}
                      aria-label={`خيارات ${todo.title}`}
                      aria-expanded={menuOpen}
                      onClick={() => setOpenMenuId((cur) => (cur === todo.id ? null : todo.id))}
                    >
                      <MoreHorizontal size={16} />
                    </button>
                  </div>

                  {/* Contextual Action Strip (Revealed Only When Needed) */}
                  {menuOpen && (
                    <div className="q-row-actions-bar">
                      {!done && !todo.repeatDaily && (
                        <button
                          type="button"
                          className="q-btn q-btn-subtle q-btn-sm"
                          onClick={() => {
                            setOpenMenuId(null);
                            handleMoveToTomorrow(todo);
                          }}
                        >
                          <CalendarArrowUp size={13} /> لبكرة
                        </button>
                      )}
                      <button
                        type="button"
                        className="q-btn q-btn-subtle q-btn-sm"
                        onClick={() => {
                          setOpenMenuId(null);
                          startEdit(todo);
                        }}
                      >
                        <Pencil size={13} /> تعديل
                      </button>
                      <button
                        type="button"
                        className="q-btn q-btn-ghost q-btn-sm"
                        style={{ color: 'var(--red)' }}
                        onClick={() => handleDeleteTodo(todo.id)}
                      >
                        <Trash2 size={13} /> حذف
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
