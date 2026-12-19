import React, { useState } from 'react';
import {
  ArrowLeftRight,
  Calculator,
  Check,
  Moon,
  Plus,
  Trash2,
  Utensils,
} from 'lucide-react';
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

  const [subTab, setSubTab] = useState('meals'); // 'meals' | 'quick' | 'guide'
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
    const current = todayLog.mealsSelected?.[slotId];
    const nextMeals = { ...(todayLog.mealsSelected || {}) };
    if (current === optionId) {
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
        tone: 'pill-green',
        title: 'معدل مثالي! خليك على ٢,٢٥٠ سعر',
        body: `معدلك حوالي ${weeklyRate.toFixed(2)} كجم في الأسبوع — أفضل معدل يحرق دهون ويحافظ على عضلاتك وطاقتك.`,
      };
    }
    if (weeklyRate < 0.4 && waistChanged === 'yes') {
      return {
        tone: 'pill-green',
        title: 'أنت بتحرق دهون وتبني عضل في نفس الوقت!',
        body: 'طالما مقاس وسطك بيقل، استمر على ٢,٢٥٠ سعر أسبوعين كمان ومتقلقش من ثبات الميزان المؤقت.',
      };
    }
    if (weeklyRate < 0.4 && waistChanged === 'no') {
      return {
        tone: 'pill-yellow',
        title: 'نزّل ١٥٠ سعر أو زوّد ١,٥٠٠ خطوة',
        body: 'لو فات ٣ أسابيع بدون نزول وزن ولا وسط، قلّل ٣–٤ معالق رز أو نص رغيف بلدي أو زوّد ١٥ دقيقة مشي يومياً مع الحفاظ على ١٧٠ جم بروتين.',
      };
    }
    return {
      tone: 'pill-accent',
      title: 'النزول سريع شوية — زوّد ١٥٠ سعر',
      body: 'النزول أكتر من ١.١ كجم أسبوعياً بعد أول أسبوعين ممكن يقلل طاقتك. زوّد حصة نشويات نظيفة + بروتين بسيط.',
    };
  };

  const calAdvice = getCalorieAdvice();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Clean Daily Macro Summary */}
      <section className="card">
        <div className="card-header" style={{ marginBottom: 12 }}>
          <div>
            <h2 className="card-title">
              <Utensils size={18} color="#0F6B56" /> أكلك المصري النهاردة
            </h2>
            <p className="card-subtitle">
              اضغط على وجباتك أو ضيف أكلات سريعة — البروتين والسعرات بيتحسبوا تلقائياً
            </p>
          </div>

          <button
            type="button"
            className={`btn btn-sm ${state.ramadanMode ? 'btn-accent' : 'btn-outline'}`}
            onClick={() => {
              onToggleRamadan();
              onShowToast(
                !state.ramadanMode ? 'تم تفعيل وضع رمضان 🌙' : 'رجعنا للنظام اليومي العادي'
              );
            }}
          >
            <Moon size={14} />
            {state.ramadanMode ? 'وضع رمضان 🌙' : 'تفعيل وضع رمضان'}
          </button>
        </div>

        <div className="grid-2">
          <div style={{ background: '#f7f5f0', padding: 12, borderRadius: 12, border: '1px solid #e8e3d9' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800, fontSize: '0.88rem', marginBottom: 6 }}>
              <span>البروتين (الأهم)</span>
              <span className="num" style={{ color: '#0F6B56' }}>
                {totalProtein} / {USER_PROFILE.dailyProteinMin} جم
              </span>
            </div>
            <div className="progress-track">
              <div
                className="progress-fill"
                style={{ width: `${Math.min(100, Math.round((totalProtein / USER_PROFILE.dailyProteinMin) * 100))}%` }}
              />
            </div>
          </div>

          <div style={{ background: '#f7f5f0', padding: 12, borderRadius: 12, border: '1px solid #e8e3d9' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800, fontSize: '0.88rem', marginBottom: 6 }}>
              <span>السعرات</span>
              <span className="num" style={{ color: '#C85A32' }}>
                {totalKcal} / {USER_PROFILE.dailyCalories} سعر
              </span>
            </div>
            <div className="progress-track">
              <div
                className="progress-fill accent"
                style={{ width: `${Math.min(100, Math.round((totalKcal / USER_PROFILE.dailyCalories) * 100))}%` }}
              />
            </div>
          </div>
        </div>

        {state.ramadanMode && (
          <div className="joint-callout" style={{ marginTop: 12 }}>
            <strong>التمرين في رمضان 🌙:</strong> ٢٠ دقيقة خفيف قبل الفطار بـ ٤٠ دقيقة، أو التمرينة الكاملة بعد الفطار بساعة ونص.
          </div>
        )}
      </section>

      {/* Clean 3-Tab Sub-Navigation */}
      <div className="segmented" role="tablist" aria-label="أقسام التغذية">
        <button
          type="button"
          className={`segmented-btn ${subTab === 'meals' ? 'active' : ''}`}
          onClick={() => setSubTab('meals')}
        >
          وجبات اليوم
        </button>
        <button
          type="button"
          className={`segmented-btn ${subTab === 'quick' ? 'active' : ''}`}
          onClick={() => setSubTab('quick')}
        >
          إضافة سريعة {quickFoods.length > 0 ? `(${quickFoods.reduce((a, b) => a + b.count, 0)})` : ''}
        </button>
        <button
          type="button"
          className={`segmented-btn ${subTab === 'guide' ? 'active' : ''}`}
          onClick={() => setSubTab('guide')}
        >
          تبديلات وحاسبة
        </button>
      </div>

      {/* Sub-Tab 1: Meals */}
      {subTab === 'meals' && (
        <div className={state.ramadanMode ? 'grid-3' : 'grid-2'}>
          {slots.map((slot) => {
            const pickedId = todayLog.mealsSelected?.[slot.slotId];
            return (
              <section key={slot.slotId} className="card" style={{ padding: 16 }}>
                <div className="card-header" style={{ marginBottom: 10 }}>
                  <div>
                    <h3 className="card-title" style={{ fontSize: '0.98rem' }}>{slot.title}</h3>
                    <p className="card-subtitle" style={{ fontSize: '0.78rem' }}>
                      ~{slot.targetKcal} سعر · ~{slot.targetProtein} جم بروتين
                    </p>
                  </div>
                  {pickedId && (
                    <span className="pill pill-green">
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
                        className={`meal-option ${selected ? 'selected' : ''}`}
                        onClick={() => selectMealOption(slot.slotId, opt.id)}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                          <strong style={{ fontSize: '0.88rem' }}>{opt.label}</strong>
                          <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#0F6B56', whiteSpace: 'nowrap' }} className="num">
                            {opt.protein} جم · {opt.kcal} سعر
                          </span>
                        </div>
                        <span style={{ fontSize: '0.82rem', color: '#57534E', lineHeight: 1.5 }}>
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

      {/* Sub-Tab 2: Quick Egyptian Foods */}
      {subTab === 'quick' && (
        <section className="card">
          <div className="card-header" style={{ marginBottom: 12 }}>
            <div>
              <h3 className="card-title">إضافة سريعة لأكلات مصرية</h3>
              <p className="card-subtitle">اضغط على أي أكلة عشان تضاف لحساب النهاردة فوراً</p>
            </div>
            {quickFoods.length > 0 && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => onUpdateDaily({ quickFoods: [] })}
              >
                <Trash2 size={14} /> مسح الإضافات
              </button>
            )}
          </div>

          {quickFoods.length > 0 && (
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 14 }}>
              {quickFoods.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="pill pill-primary"
                  style={{ padding: '6px 12px' }}
                  onClick={() => removeQuickFood(item.id)}
                  title="اضغط لتقليل حصة"
                >
                  {item.name} × {item.count} ({item.protein * item.count} جم) — ✕
                </button>
              ))}
            </div>
          )}

          <div className="food-grid">
            {QUICK_EGYPTIAN_FOODS.map((food) => (
              <button
                key={food.id}
                type="button"
                className="food-chip"
                onClick={() => addQuickFood(food)}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                  <strong style={{ fontSize: '0.85rem' }}>{food.name}</strong>
                  <Plus size={15} color="#0F6B56" />
                </div>
                <span style={{ fontSize: '0.76rem', color: '#57534E' }} className="num">
                  {food.kcal} سعر · <strong>{food.protein} جم بروتين</strong>
                </span>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Sub-Tab 3: Swaps & Calorie Adjuster */}
      {subTab === 'guide' && (
        <div className="grid-2">
          <section className="card">
            <div className="card-header" style={{ marginBottom: 12 }}>
              <h3 className="card-title">
                <ArrowLeftRight size={17} color="#0F6B56" /> ٥ تبديلات ذكية في المطبخ
              </h3>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {KITCHEN_SWAPS.map((swap, i) => (
                <div
                  key={i}
                  style={{
                    background: '#f7f5f0',
                    border: '1px solid #e8e3d9',
                    borderRadius: 12,
                    padding: 12,
                    fontSize: '0.84rem',
                  }}
                >
                  <div style={{ color: '#991B1B', textDecoration: 'line-through', opacity: 0.85 }}>
                    بدل: {swap.bad}
                  </div>
                  <div style={{ color: '#0F6B56', fontWeight: 800, marginTop: 3 }}>
                    اعمل: {swap.good}
                  </div>
                  <div style={{ marginTop: 5 }}>
                    <span className="pill pill-green">{swap.saves}</span>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="card">
            <div className="card-header" style={{ marginBottom: 12 }}>
              <div>
                <h3 className="card-title">
                  <Calculator size={17} color="#C85A32" /> حاسبة تعديل السعرات
                </h3>
                <p className="card-subtitle">راجعها مرة كل ٣–٤ أسابيع بس</p>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: 4 }}>
                  نزلت كام كيلو في آخر أسبوعين؟
                </label>
                <input
                  type="number"
                  step="0.1"
                  className="input-field"
                  value={twoWeekLoss}
                  onChange={(e) => setTwoWeekLoss(e.target.value)}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: 4 }}>
                  هل مقاس وسطك قلّ في آخر أسبوعين؟
                </label>
                <select
                  className="input-field"
                  value={waistChanged}
                  onChange={(e) => setWaistChanged(e.target.value)}
                >
                  <option value="yes">أيوه، الوسط قلّ أو اللبس وسع</option>
                  <option value="no">لأ، الوسط ثابت تماماً</option>
                </select>
              </div>

              <div style={{ background: '#f7f5f0', border: '1px solid #e8e3d9', borderRadius: 12, padding: 14 }}>
                <span className={`pill ${calAdvice.tone}`}>{calAdvice.title}</span>
                <p style={{ margin: '8px 0 0', fontSize: '0.84rem' }}>{calAdvice.body}</p>
              </div>

              <div className="joint-callout">
                <strong>قاعدة الطبق السريعة:</strong> نص الطبق سلطة وخضار، تلت الطبق بروتين، والربع رز أو عيش بلدي أو بطاطس.
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
