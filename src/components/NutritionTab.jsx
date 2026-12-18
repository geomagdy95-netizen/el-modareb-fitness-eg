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

  // Smart calorie recalibration tool state
  const [twoWeekLoss, setTwoWeekLoss] = useState('1.2');
  const [waistChanged, setWaistChanged] = useState('yes');

  // Calculate totals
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
        body: `معدلك حوالي ${weeklyRate.toFixed(2)} كجم في الأسبوع—ده أفضل معدل يحرق دهون ويحافظ على عضلاتك وطاقتك. متغيّرش حاجة!`,
      };
    }
    if (weeklyRate < 0.4 && waistChanged === 'yes') {
      return {
        tone: 'pill-green',
        title: 'أنت بتعمل إعادة تشكيل جسم (حرق دهون + عضل)!',
        body: 'طالما مقاس وسطك بيقل، الميزان ثابت مؤقتاً عشان بتبني عضلات وبتحتفظ بمية في العضلات. استمر على ٢,٢٥٠ سعر أسبوعين كمان.',
      };
    }
    if (weeklyRate < 0.4 && waistChanged === 'no') {
      return {
        tone: 'pill-yellow',
        title: 'تعديل بسيط: نزّل ١٥٠ سعر أو زوّد ١,٥٠٠ خطوة',
        body: 'لو فات ٣ أسابيع بدون نزول وزن ولا مقاس وسط، قلّل ٣–٤ معالق رز أو نص رغيف بلدي (حوالي ٢,١٠٠ سعر) أو زوّد ١٥ دقيقة مشي يومياً، وحافظ على البروتين ١٧٠ جم.',
      };
    }
    return {
      tone: 'pill-accent',
      title: 'النزول سريع شوية—زوّد ١٥٠–٢٠٠ سعر',
      body: 'النزول أكتر من ١.١ كجم أسبوعياً بعد أول أسبوعين ممكن يضعّف طاقتك وعضلاتك. زوّد حصة نشويات نظيفة + بروتين بسيط (حوالي ٢,٤٠٠ سعر).',
    };
  };

  const calAdvice = getCalorieAdvice();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Live Daily Macros Header */}
      <section className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">
              <Utensils size={19} color="#0F6B56" /> أكلك المصري النهاردة (حلال ومتوازن)
            </h2>
            <p className="card-subtitle">
              اختار وجباتك من تحت أو ضيف أكلات سريعة—التطبيق بيحسب لك السعرات والبروتين تلقائياً
            </p>
          </div>

          <button
            type="button"
            className={`btn btn-sm ${state.ramadanMode ? 'btn-accent' : 'btn-outline'}`}
            onClick={() => {
              onToggleRamadan();
              onShowToast(
                !state.ramadanMode ? 'تم تفعيل وضع رمضان 🌙 (إفطار وسحور)' : 'رجعنا للنظام اليومي العادي'
              );
            }}
          >
            <Moon size={15} />
            {state.ramadanMode ? 'وضع رمضان شغّال 🌙' : 'تفعيل وضع رمضان 🌙'}
          </button>
        </div>

        <div className="grid-2" style={{ marginBottom: 10 }}>
          <div style={{ background: '#f6f4ef', padding: 14, borderRadius: 14, border: '1px solid #e5e0d5' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800, marginBottom: 6 }}>
              <span>البروتين اليومي (الأهم!)</span>
              <span className="num" style={{ color: '#0F6B56' }}>
                {totalProtein} / {USER_PROFILE.dailyProteinMin}–{USER_PROFILE.dailyProteinMax} جم
              </span>
            </div>
            <div className="progress-track">
              <div
                className="progress-fill"
                style={{ width: `${Math.min(100, Math.round((totalProtein / USER_PROFILE.dailyProteinMin) * 100))}%` }}
              />
            </div>
            <div style={{ fontSize: '0.78rem', color: '#57534E', marginTop: 6 }}>
              {totalProtein >= USER_PROFILE.dailyProteinMin
                ? 'عاش! غطّيت احتياج عضلاتك من البروتين النهاردة 💪'
                : `لسه ناقصك ${USER_PROFILE.dailyProteinMin - totalProtein} جم بروتين (مثلاً جبنة قريش أو تونة أو ترمس)`}
            </div>
          </div>

          <div style={{ background: '#f6f4ef', padding: 14, borderRadius: 14, border: '1px solid #e5e0d5' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800, marginBottom: 6 }}>
              <span>السعرات الحرارية</span>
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
            <div style={{ fontSize: '0.78rem', color: '#57534E', marginTop: 6 }}>
              المدى المثالي: ٢,١٥٠ – ٢,٣٥٠ سعر · دهون ~٧٠ جم · كارب ~٢٣٠ جم
            </div>
          </div>
        </div>

        {state.ramadanMode && (
          <div className="joint-callout" style={{ marginTop: 8 }}>
            <strong>نصيحة التمرين في رمضان 🌙:</strong> اتمرّن ٢٠ دقيقة مرونة/مقاومة خفيفة{' '}
            <strong>قبل الفطار بـ ٣٠–٤٥ دقيقة</strong> (وتشرب مية فوراً على الأذان) أو تمرينة القوة الكاملة{' '}
            <strong>بعد الفطار بساعة ونص</strong>.
          </div>
        )}
      </section>

      {/* Meal Slots */}
      <div className={state.ramadanMode ? 'grid-3' : 'grid-2'}>
        {slots.map((slot) => {
          const pickedId = todayLog.mealsSelected?.[slot.slotId];
          return (
            <section key={slot.slotId} className="card">
              <div className="card-header" style={{ marginBottom: 10 }}>
                <div>
                  <h3 className="card-title">{slot.title}</h3>
                  <p className="card-subtitle">
                    المستهدف: ~{slot.targetKcal} سعر · ~{slot.targetProtein} جم بروتين
                  </p>
                </div>
                {pickedId && (
                  <span className="pill pill-green">
                    <Check size={13} /> اتسجّلت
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
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                        <strong style={{ fontSize: '0.9rem' }}>{opt.label}</strong>
                        <span className="pill pill-neutral num">
                          {opt.kcal} سعر · {opt.protein} جم بروتين
                        </span>
                      </div>
                      <span style={{ fontSize: '0.84rem', color: '#57534E', lineHeight: 1.55 }}>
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

      {/* Quick Add Egyptian Foods */}
      <section className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">إضافة سريعة لأكلات مصرية (بضغطة واحدة)</h3>
            <p className="card-subtitle">
              أكلت حاجة زيادة أو عملت طبقك بنفسك؟ اضغط عليها وهتتضاف لحساب النهاردة
            </p>
          </div>
          {quickFoods.length > 0 && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => onUpdateDaily({ quickFoods: [] })}
            >
              <Trash2 size={14} /> صفّر الإضافات
            </button>
          )}
        </div>

        {quickFoods.length > 0 && (
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 12 }}>
            {quickFoods.map((item) => (
              <button
                key={item.id}
                type="button"
                className="pill pill-primary"
                style={{ padding: '6px 12px', cursor: 'pointer' }}
                onClick={() => removeQuickFood(item.id)}
                title="اضغط لتقليل حصة"
              >
                {item.name} × {item.count} ({item.protein * item.count} جم بروتين) — ✕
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
                <strong style={{ fontSize: '0.86rem' }}>{food.name}</strong>
                <Plus size={15} color="#0F6B56" />
              </div>
              <span style={{ fontSize: '0.76rem', color: '#57534E' }} className="num">
                {food.kcal} سعر · <strong>{food.protein} جم بروتين</strong>
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* 5 Egyptian Kitchen Smart Swaps & Calorie Adjuster */}
      <div className="grid-2">
        <section className="card">
          <div className="card-header">
            <h3 className="card-title">
              <ArrowLeftRight size={18} color="#0F6B56" /> ٥ تبديلات ذكية في المطبخ المصري
            </h3>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {KITCHEN_SWAPS.map((swap, i) => (
              <div
                key={i}
                style={{
                  background: '#f6f4ef',
                  border: '1px solid #e5e0d5',
                  borderRadius: 12,
                  padding: 12,
                  fontSize: '0.85rem',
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
          <div className="card-header">
            <div>
              <h3 className="card-title">
                <Calculator size={18} color="#C85A32" /> حاسبة تعديل السعرات (كل ٣–٤ أسابيع)
              </h3>
              <p className="card-subtitle">دخلت في ثبات وزن؟ خلّي المدرّب يقولك تعمل إيه</p>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 700, marginBottom: 4 }}>
                نزلت كام كيلو في آخر أسبوعين؟ (بمتوسط الوزن الصباحي)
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
              <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 700, marginBottom: 4 }}>
                هل مقاس وسطك (عند السرة) قلّ في آخر أسبوعين؟
              </label>
              <select
                className="input-field"
                value={waistChanged}
                onChange={(e) => setWaistChanged(e.target.value)}
              >
                <option value="yes">أيوه، الوسط قلّ أو اللبس بقى أوسع</option>
                <option value="no">لأ، الوسط ثابت تماماً</option>
              </select>
            </div>

            <div
              style={{
                background: '#f6f4ef',
                border: '1px solid #e5e0d5',
                borderRadius: 12,
                padding: 14,
              }}
            >
              <span className={`pill ${calAdvice.tone}`} style={{ marginBottom: 8 }}>
                {calAdvice.title}
              </span>
              <p style={{ margin: '6px 0 0', fontSize: '0.86rem', color: '#1C1917' }}>
                {calAdvice.body}
              </p>
            </div>

            <div className="joint-callout">
              <strong>قاعدة الطبق بدون حساب:</strong> نص الطبق سلطة/خضار، تلت الطبق بروتين (قد كف ونص إيدك)، والربع رز/عيش بلدي/بطاطس، والزيت أو الطحينة قد عقلة صباع.
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
