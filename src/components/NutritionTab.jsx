import React, { useState } from 'react';
import { Check, Moon, Plus, Trash2 } from 'lucide-react';
import {
  EGYPTIAN_MEALS,
  KITCHEN_SWAPS,
  QUICK_EGYPTIAN_FOODS,
  USER_PROFILE,
} from '../data/planData';
import { getDailyLog } from '../utils/storage';

export default function NutritionTab({
  state,
  onUpdateDaily,
  onToggleRamadan,
  onShowToast,
}) {
  const todayLog = getDailyLog(state);
  const slots = state.ramadanMode ? EGYPTIAN_MEALS.ramadan : EGYPTIAN_MEALS.normal;
  const quickFoods = todayLog.quickFoods || [];

  const [subTab, setSubTab] = useState('meals');
  const [twoWeekLoss, setTwoWeekLoss] = useState('1.2');
  const [waistChanged, setWaistChanged] = useState('yes');

  let totalKcal = 0;
  let totalProtein = 0;

  slots.forEach((slot) => {
    const pickedId = todayLog.mealsSelected?.[slot.slotId];
    const opt = slot.options.find((o) => o.id === pickedId);
    if (opt) {
      totalKcal += opt.kcal;
      totalProtein += opt.protein;
    }
  });

  quickFoods.forEach((item) => {
    totalKcal += item.kcal * item.count;
    totalProtein += item.protein * item.count;
  });

  const selectMealOption = (slotId, optionId) => {
    const nextMeals = { ...(todayLog.mealsSelected || {}) };
    if (nextMeals[slotId] === optionId) {
      delete nextMeals[slotId];
    } else {
      nextMeals[slotId] = optionId;
    }
    onUpdateDaily({ mealsSelected: nextMeals });
  };

  const addQuickFood = (food) => {
    const existing = quickFoods.find((f) => f.id === food.id);
    const next = existing
      ? quickFoods.map((f) => (f.id === food.id ? { ...f, count: f.count + 1 } : f))
      : [...quickFoods, { ...food, count: 1 }];
    onUpdateDaily({ quickFoods: next });
    onShowToast(`اتضاف: ${food.name}`);
  };

  const removeQuickFood = (foodId) => {
    const next = quickFoods
      .map((f) => (f.id === foodId ? { ...f, count: f.count - 1 } : f))
      .filter((f) => f.count > 0);
    onUpdateDaily({ quickFoods: next });
  };

  const getCalorieAdvice = () => {
    const weeklyRate = (Number(twoWeekLoss) || 0) / 2;
    if (weeklyRate >= 0.4 && weeklyRate <= 0.95) {
      return {
        pill: 'q-pill-emerald',
        title: 'معدل مثالي — خليك على ٢,٢٥٠ سعر',
        body: `معدلك ${weeklyRate.toFixed(2)} كجم أسبوعياً، بيحرق دهون ويحافظ على عضلاتك وطاقتك.`,
      };
    }
    if (weeklyRate < 0.4 && waistChanged === 'yes') {
      return {
        pill: 'q-pill-emerald',
        title: 'إعادة تشكيل جسم (حرق دهون + عضل)',
        body: 'طالما وسطك بيقل، استمر على ٢,٢٥٠ سعر أسبوعين كمان بدون تغيير.',
      };
    }
    if (weeklyRate < 0.4 && waistChanged === 'no') {
      return {
        pill: 'q-pill-amber',
        title: 'نزّل ١٥٠ سعر أو زوّد ١,٥٠٠ خطوة',
        body: 'لو فات ٣ أسابيع بدون تغيير وزن ولا وسط، قلّل ٣–٤ معالق رز أو نص رغيف مع الحفاظ على البروتين.',
      };
    }
    return {
      pill: 'q-pill-amber',
      title: 'النزول سريع شوية — زوّد ١٥٠ سعر',
      body: 'زوّد حصة نشويات نظيفة وبروتين عشان طاقتك وعضلاتك تفضل قوية.',
    };
  };

  const advice = getCalorieAdvice();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Minimal Macro Header */}
      <section className="q-card">
        <div className="q-section-head">
          <div>
            <h1 className="q-page-title">الأكل المصري</h1>
            <p className="q-quiet">حلال ومتوازن · الأولوية للبروتين أولاً</p>
          </div>
          <button
            type="button"
            className={`q-btn q-btn-sm ${state.ramadanMode ? 'q-btn-emerald' : 'q-btn-subtle'}`}
            onClick={() => {
              onToggleRamadan();
              onShowToast(!state.ramadanMode ? 'تم تفعيل وضع رمضان 🌙' : 'رجعنا للنظام العادي');
            }}
          >
            <Moon size={14} /> {state.ramadanMode ? 'رمضان 🌙' : 'وضع رمضان'}
          </button>
        </div>

        <div className="q-grid-2">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem', fontWeight: 600 }}>
              <span>البروتين</span>
              <span className="num" style={{ color: 'var(--emerald)' }}>
                {totalProtein} من {USER_PROFILE.dailyProteinMin} جم
              </span>
            </div>
            <div className="q-bar-track">
              <div
                className="q-bar-fill"
                style={{ width: `${Math.min(100, Math.round((totalProtein / USER_PROFILE.dailyProteinMin) * 100))}%` }}
              />
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem', fontWeight: 600 }}>
              <span>السعرات</span>
              <span className="num">
                {totalKcal} من {USER_PROFILE.dailyCalories} سعر
              </span>
            </div>
            <div className="q-bar-track">
              <div
                className="q-bar-fill"
                style={{
                  background: 'var(--ink)',
                  width: `${Math.min(100, Math.round((totalKcal / USER_PROFILE.dailyCalories) * 100))}%`,
                }}
              />
            </div>
          </div>
        </div>

        {state.ramadanMode && (
          <div className="q-note-line" style={{ marginTop: 14 }}>
            <strong>التمرين في رمضان:</strong> ٢٠ دقيقة خفيف قبل الفطار بـ ٤٠ دقيقة، أو التمرينة الكاملة بعد الفطار بساعة ونص.
          </div>
        )}
      </section>

      {/* Clean 3-Segment Switcher */}
      <div className="q-segmented">
        <button
          type="button"
          className={`q-seg-btn ${subTab === 'meals' ? 'active' : ''}`}
          onClick={() => setSubTab('meals')}
        >
          وجبات اليوم
        </button>
        <button
          type="button"
          className={`q-seg-btn ${subTab === 'quick' ? 'active' : ''}`}
          onClick={() => setSubTab('quick')}
        >
          إضافة سريعة {quickFoods.length > 0 ? `(${quickFoods.reduce((a, b) => a + b.count, 0)})` : ''}
        </button>
        <button
          type="button"
          className={`q-seg-btn ${subTab === 'guide' ? 'active' : ''}`}
          onClick={() => setSubTab('guide')}
        >
          تبديلات وحاسبة
        </button>
      </div>

      {/* Meals */}
      {subTab === 'meals' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {slots.map((slot) => {
            const pickedId = todayLog.mealsSelected?.[slot.slotId];
            return (
              <section key={slot.slotId} className="q-card q-card-tight">
                <div className="q-section-head" style={{ marginBottom: 10 }}>
                  <div>
                    <h2 className="q-section-title">{slot.title}</h2>
                    <p className="q-quiet">
                      ~{slot.targetProtein} جم بروتين · ~{slot.targetKcal} سعر
                    </p>
                  </div>
                  {pickedId && (
                    <span className="q-pill q-pill-emerald">
                      <Check size={12} /> تم
                    </span>
                  )}
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {slot.options.map((opt) => {
                    const selected = pickedId === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        className={`q-option-row ${selected ? 'selected' : ''}`}
                        onClick={() => selectMealOption(slot.slotId, opt.id)}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                          <strong style={{ fontSize: '0.88rem' }}>{opt.label}</strong>
                          <span className="num" style={{ fontSize: '0.76rem', fontWeight: 600, color: 'var(--emerald)' }}>
                            {opt.protein} جم · {opt.kcal} سعر
                          </span>
                        </div>
                        <span className="q-quiet" style={{ lineHeight: 1.55 }}>
                          {opt.desc}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {/* Quick Add Foods */}
      {subTab === 'quick' && (
        <section className="q-card">
          <div className="q-section-head">
            <div>
              <h2 className="q-section-title">أكلات مصرية بضغطة واحدة</h2>
              <p className="q-quiet">اضغط على أي صنف عشان يضاف ليومك</p>
            </div>
            {quickFoods.length > 0 && (
              <button
                type="button"
                className="q-btn q-btn-ghost q-btn-sm"
                onClick={() => onUpdateDaily({ quickFoods: [] })}
              >
                <Trash2 size={14} /> مسح
              </button>
            )}
          </div>

          {quickFoods.length > 0 && (
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 14 }}>
              {quickFoods.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="q-pill q-pill-emerald"
                  style={{ padding: '6px 11px' }}
                  onClick={() => removeQuickFood(item.id)}
                >
                  {item.name} × {item.count} — ✕
                </button>
              ))}
            </div>
          )}

          <div className="q-food-grid">
            {QUICK_EGYPTIAN_FOODS.map((food) => (
              <button
                key={food.id}
                type="button"
                className="q-food-btn"
                onClick={() => addQuickFood(food)}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                  <strong style={{ fontSize: '0.83rem' }}>{food.name}</strong>
                  <Plus size={14} color="var(--emerald)" />
                </div>
                <span className="q-quiet num">
                  {food.protein} جم بروتين · {food.kcal} سعر
                </span>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Swaps & Calorie Adjuster */}
      {subTab === 'guide' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <section className="q-card">
            <h2 className="q-section-title" style={{ marginBottom: 12 }}>
              ٥ تبديلات ذكية في المطبخ المصري
            </h2>
            <div className="q-list">
              {KITCHEN_SWAPS.map((swap, i) => (
                <div key={i} className="q-list-row" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 4 }}>
                  <div className="q-quiet" style={{ textDecoration: 'line-through' }}>
                    {swap.bad}
                  </div>
                  <div style={{ fontWeight: 600, fontSize: '0.88rem' }}>{swap.good}</div>
                  <span style={{ fontSize: '0.76rem', fontWeight: 600, color: 'var(--emerald)' }}>
                    {swap.saves}
                  </span>
                </div>
              ))}
            </div>
          </section>

          <section className="q-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div>
              <h2 className="q-section-title">حاسبة تعديل السعرات (كل ٣–٤ أسابيع)</h2>
              <p className="q-quiet">اعرف إمتى تثبّت أو تعدّل سعراتك</p>
            </div>

            <div className="q-grid-2">
              <div>
                <label className="q-quiet" style={{ display: 'block', marginBottom: 4 }}>
                  نزلت كام كيلو آخر أسبوعين؟
                </label>
                <input
                  type="number"
                  step="0.1"
                  className="q-input"
                  value={twoWeekLoss}
                  onChange={(e) => setTwoWeekLoss(e.target.value)}
                />
              </div>
              <div>
                <label className="q-quiet" style={{ display: 'block', marginBottom: 4 }}>
                  هل مقاس وسطك قلّ؟
                </label>
                <select
                  className="q-input"
                  value={waistChanged}
                  onChange={(e) => setWaistChanged(e.target.value)}
                >
                  <option value="yes">أيوه، الوسط قلّ</option>
                  <option value="no">لأ، ثابت تماماً</option>
                </select>
              </div>
            </div>

            <div className="q-guide-box">
              <div>
                <span className={`q-pill ${advice.pill}`}>{advice.title}</span>
              </div>
              <p className="q-quiet" style={{ color: 'var(--ink)' }}>
                {advice.body}
              </p>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
