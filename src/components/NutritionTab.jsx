import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  Clock,
  Heart,
  Home,
  Minus,
  Moon,
  Package,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
  Users,
} from 'lucide-react';
import { usePlan } from '../data/plansRegistry';
import {
  buildSuggestedDaySelection,
  computeDayNutrition,
  EGYPTIAN_RECIPES,
  findRecipeById,
  getRecipesForSlot,
  MEAL_SLOTS_META,
  resolveRecipeForPlan,
} from '../data/egyptianRecipes';
import { evaluateRecipeStock, formatQty, getRecipeStockUsage } from '../data/pantryCatalog';
import { getDailyLog, getTodayKey } from '../utils/storage';
import RecipeModal from './RecipeModal';
import ShoppingPantryPanel from './ShoppingPantryPanel';

const EGYPT_DAYS_SHORT = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

function formatDateKey(dateObj) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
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

function formatStockPreviewLine(rows) {
  return rows
    .slice(0, 3)
    .map((r) => `${formatQty(r.qty)} ${r.unit} ${r.name}`)
    .join(' · ');
}

export default function NutritionTab({
  state,
  household,
  familySize = 1,
  onChangeFamilySize,
  sharedMealsByDate,
  onRefreshHousehold,
  onUpdateDayLog,
  onUpdatePantry,
  onUpdateShoppingList,
  onUpdateShoppingExtras,
  onPurchaseItems,
  onAddMissingToShopping,
  onToggleMealDeduct,
  onToggleRamadan,
  onToggleBreastfeeding,
  onShowToast,
}) {
  const { EGYPTIAN_MEALS, KITCHEN_SWAPS, QUICK_EGYPTIAN_FOODS, USER_PROFILE } = usePlan();
  const planId = USER_PROFILE.planId || 'male_main';

  const weekDays = useMemo(() => buildWeekStrip(), []);
  const weekDateKeys = useMemo(() => weekDays.map((d) => d.key), [weekDays]);
  const [selectedDateKey, setSelectedDateKey] = useState(() => getTodayKey());
  const [subTab, setSubTab] = useState('planner'); // 'planner' | 'library' | 'shopping' | 'more'
  const [expandedSlotId, setExpandedSlotId] = useState(null);
  const [libraryFilter, setLibraryFilter] = useState('all');
  const [activeRecipe, setActiveRecipe] = useState(null);
  const [activeRecipeSlotId, setActiveRecipeSlotId] = useState(null);
  const [suggestSeed, setSuggestSeed] = useState(0);

  const [twoWeekLoss, setTwoWeekLoss] = useState('1.0');
  const [waistChanged, setWaistChanged] = useState('yes');

  const selectedDayMeta = weekDays.find((d) => d.key === selectedDateKey) || weekDays[1];
  const dayLog = getDailyLog(state, selectedDateKey);
  const slotsMeta = state.ramadanMode ? MEAL_SLOTS_META.ramadan : MEAL_SLOTS_META.normal;
  const legacySlots = state.ramadanMode ? EGYPTIAN_MEALS.ramadan : EGYPTIAN_MEALS.normal;
  const quickFoods = dayLog.quickFoods || [];
  const pantry = state.pantry || {};
  const shoppingCount =
    Object.values(state.shoppingList || {}).filter((v) => Number(v) > 0).length +
    (Array.isArray(state.customShopping) ? state.customShopping.length : 0);

  const targetCalories =
    USER_PROFILE.dailyCalories +
    (USER_PROFILE.supportsBreastfeedingMode && state.breastfeedingMode
      ? USER_PROFILE.breastfeedingExtraKcal || 350
      : 0);

  const totals = computeDayNutrition(dayLog, planId, state.ramadanMode, legacySlots);

  const allRecipesResolved = useMemo(
    () => EGYPTIAN_RECIPES.map((r) => resolveRecipeForPlan(r, planId)),
    [planId]
  );

  const filteredLibrary = useMemo(() => {
    if (libraryFilter === 'all') return allRecipesResolved;
    return allRecipesResolved.filter((r) => r.slot === libraryFilter);
  }, [allRecipesResolved, libraryFilter]);

  const selectMealForSlot = (slotId, recipeId) => {
    const nextMeals = { ...(dayLog.mealsSelected || {}) };
    if (nextMeals[slotId] === recipeId) {
      // If it was deducted, refund stock before removing
      if (dayLog.deductedSlots?.[slotId]) {
        onToggleMealDeduct(selectedDateKey, slotId, recipeId);
      }
      delete nextMeals[slotId];
      onUpdateDayLog(selectedDateKey, { mealsSelected: nextMeals });
      onShowToast('تم إلغاء الوجبة');
    } else {
      if (dayLog.deductedSlots?.[slotId] && nextMeals[slotId]) {
        onToggleMealDeduct(selectedDateKey, slotId, nextMeals[slotId]);
      }
      nextMeals[slotId] = recipeId;
      onUpdateDayLog(selectedDateKey, { mealsSelected: nextMeals });
      setExpandedSlotId(null);
      onShowToast(`تم حفظ الوجبة ليوم ${selectedDayMeta.shortLabel} ✓`);
    }
  };

  const handleAutoSuggestDay = () => {
    const nextSeed = suggestSeed + 1;
    setSuggestSeed(nextSeed);
    const suggested = buildSuggestedDaySelection(planId, state.ramadanMode, nextSeed);
    onUpdateDayLog(selectedDateKey, { mealsSelected: suggested });
    onShowToast(`تم اقتراح وجبات متوازنة ليوم ${selectedDayMeta.shortLabel} ✓`);
  };

  const addQuickFood = (food) => {
    const existing = quickFoods.find((f) => f.id === food.id);
    const next = existing
      ? quickFoods.map((f) => (f.id === food.id ? { ...f, count: f.count + 1 } : f))
      : [...quickFoods, { ...food, count: 1 }];
    onUpdateDayLog(selectedDateKey, { quickFoods: next });
    onShowToast(`اتضاف: ${food.name}`);
  };

  const removeQuickFood = (foodId) => {
    const next = quickFoods
      .map((f) => (f.id === foodId ? { ...f, count: f.count - 1 } : f))
      .filter((f) => f.count > 0);
    onUpdateDayLog(selectedDateKey, { quickFoods: next });
  };

  const resolveDefaultSlotForRecipe = (recipe) => {
    if (!state.ramadanMode) return recipe.slot;
    const match = slotsMeta.find((s) => (recipe.ramadanSlots || []).includes(s.filterRamadan));
    return match ? match.slotId : slotsMeta[0].slotId;
  };

  const getCalorieAdvice = () => {
    const weeklyRate = (Number(twoWeekLoss) || 0) / 2;
    if (weeklyRate >= 0.35 && weeklyRate <= 0.9) {
      return {
        pill: 'q-pill-emerald',
        title: `معدل مثالي — الاستمرار على ${targetCalories} سعر`,
        body: `معدلك ${weeklyRate.toFixed(2)} كجم أسبوعياً، بيحرق دهون بأمان ويحافظ على العضلات والطاقة.`,
      };
    }
    if (weeklyRate < 0.35 && waistChanged === 'yes') {
      return {
        pill: 'q-pill-emerald',
        title: 'شد وتشكيل جسم ممتاز (حرق دهون + شد)',
        body: `طالما الوسط بيقل، الاستمرار على ${targetCalories} سعر أسبوعين كمان بدون تغيير.`,
      };
    }
    if (weeklyRate < 0.35 && waistChanged === 'no') {
      return {
        pill: 'q-pill-amber',
        title: 'تقليل ١٠٠–١٥٠ سعر أو زيادة ١,٥٠٠ خطوة',
        body: 'لو فات ٣ أسابيع بدون تغيير وزن ولا وسط، تقليل ٣ معالق أرز أو نص رغيف مع الحفاظ على البروتين.',
      };
    }
    return {
      pill: 'q-pill-amber',
      title: 'النزول سريع شوية — زيادة ١٥٠ سعر',
      body: 'تزويد حصة نشويات نظيفة وبروتين عشان الطاقة والعضلات والتعافي يفضلوا بأعلى كفاءة.',
    };
  };

  const advice = getCalorieAdvice();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Household Family Size & Sync Bar — Scales All Meal Quantities Automatically */}
      <div
        className="q-card q-card-tight"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          flexWrap: 'wrap',
          paddingBlock: 11,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 9, minWidth: 0, flex: 1 }}>
          <span
            style={{
              width: 32,
              height: 32,
              borderRadius: 10,
              background: 'var(--emerald-soft)',
              color: 'var(--emerald)',
              display: 'grid',
              placeItems: 'center',
              flexShrink: 0,
            }}
          >
            {household ? <Home size={16} /> : <Users size={16} />}
          </span>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontWeight: 700, fontSize: '0.84rem', lineHeight: 1.3 }}>
              {household ? household.name : 'عدد أفراد الأسرة في الوجبات'}
            </div>
            <div className="q-quiet" style={{ fontSize: '0.73rem', marginTop: 1 }}>
              {household
                ? `مشترك (${(household.members || []).map((m) => m.name).join(' · ')})`
                : familySize > 1
                ? `كميات الطبخ والمشتريات محسوبة لـ ${familySize} أفراد`
                : 'غيّر العدد عشان كميات الطبخ تتظبط أوتوماتيك'}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {onChangeFamilySize && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <button
                type="button"
                className="q-step-circle"
                style={{ width: 28, height: 28, borderRadius: 8 }}
                aria-label="تقليل عدد أفراد الأسرة"
                disabled={familySize <= 1}
                onClick={() => {
                  const next = Math.max(1, familySize - 1);
                  onChangeFamilySize(next);
                  onShowToast(`تم ضبط كميات الوجبات لـ ${next} ${next === 1 ? 'فرد' : next === 2 ? 'فردين' : 'أفراد'} ✓`);
                }}
              >
                <Minus size={12} />
              </button>
              <span
                className="num"
                style={{
                  minWidth: 50,
                  textAlign: 'center',
                  fontWeight: 800,
                  fontSize: '0.82rem',
                  color: familySize > 1 ? 'var(--emerald)' : 'var(--ink)',
                }}
              >
                {familySize} {familySize === 1 ? 'فرد' : familySize === 2 ? 'فردين' : 'أفراد'}
              </span>
              <button
                type="button"
                className="q-step-circle"
                style={{ width: 28, height: 28, borderRadius: 8 }}
                aria-label="زيادة عدد أفراد الأسرة"
                disabled={familySize >= 12}
                onClick={() => {
                  const next = Math.min(12, familySize + 1);
                  onChangeFamilySize(next);
                  onShowToast(`تم ضبط كميات الوجبات لـ ${next} ${next === 2 ? 'فردين' : 'أفراد'} ✓`);
                }}
              >
                <Plus size={12} />
              </button>
            </div>
          )}
          {household && onRefreshHousehold && (
            <button
              type="button"
              className="q-btn q-btn-subtle q-btn-sm"
              style={{ padding: '4px 8px', fontSize: '0.72rem' }}
              onClick={onRefreshHousehold}
              aria-label="تحديث بيانات العيلة"
            >
              <RefreshCw size={12} />
            </button>
          )}
        </div>
      </div>

      {/* Day-by-Day Flexible Date Strip */}
      <div className="q-day-strip" role="tablist" aria-label="اختر اليوم لتخطيط الوجبات">
        {weekDays.map((d) => {
          const logForD = state.dailyLogs?.[d.key];
          const plannedCount = Object.keys(logForD?.mealsSelected || {}).length;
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
                setExpandedSlotId(null);
              }}
            >
              <span className="q-day-num">{d.dayNum}</span>
              <span className="q-day-label">{d.shortLabel}</span>
              {plannedCount > 0 && (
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

      {/* Macro Summary & Smart Controls */}
      <section className="q-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div className="q-section-head" style={{ marginBottom: 0, flexWrap: 'wrap', gap: 8 }}>
          <div>
            <p className="q-quiet">
              وجبات {selectedDayMeta.shortLabel} ({selectedDayMeta.weekday})
            </p>
            <h1 className="q-page-title">الأكل المصري المرن</h1>
          </div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {USER_PROFILE.supportsBreastfeedingMode && onToggleBreastfeeding && (
              <button
                type="button"
                className={`q-btn q-btn-sm ${state.breastfeedingMode ? 'q-btn-emerald' : 'q-btn-subtle'}`}
                onClick={() => {
                  onToggleBreastfeeding();
                  onShowToast(
                    !state.breastfeedingMode
                      ? 'تم تفعيل وضع الرضاعة (+٣٥٠ سعر ومية أعلى) ✓'
                      : 'تم إيقاف وضع الرضاعة'
                  );
                }}
              >
                <Heart size={13} /> {state.breastfeedingMode ? 'الرضاعة ✓' : 'وضع الرضاعة'}
              </button>
            )}
            <button
              type="button"
              className={`q-btn q-btn-sm ${state.ramadanMode ? 'q-btn-emerald' : 'q-btn-subtle'}`}
              onClick={() => {
                onToggleRamadan();
                onShowToast(!state.ramadanMode ? 'تم تفعيل وضع رمضان 🌙' : 'رجعنا للنظام العادي');
              }}
            >
              <Moon size={13} /> {state.ramadanMode ? 'رمضان 🌙' : 'رمضان'}
            </button>
          </div>
        </div>

        {/* Protein & Calorie Progress Bars */}
        <div className="q-grid-2">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem', fontWeight: 600 }}>
              <span>البروتين</span>
              <span className="num" style={{ color: 'var(--emerald)' }}>
                {totals.protein} من {USER_PROFILE.dailyProteinMin} جم
              </span>
            </div>
            <div className="q-bar-track">
              <div
                className="q-bar-fill"
                style={{
                  width: `${Math.min(100, Math.round((totals.protein / USER_PROFILE.dailyProteinMin) * 100))}%`,
                }}
              />
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem', fontWeight: 600 }}>
              <span>السعرات</span>
              <span className="num">
                {totals.kcal} من {targetCalories} سعر
              </span>
            </div>
            <div className="q-bar-track">
              <div
                className="q-bar-fill"
                style={{
                  background: 'var(--ink)',
                  width: `${Math.min(100, Math.round((totals.kcal / targetCalories) * 100))}%`,
                }}
              />
            </div>
          </div>
        </div>

        {/* Smart 1-Tap Auto-Suggest + Carbs/Fat Readout */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
            flexWrap: 'wrap',
            paddingTop: 2,
          }}
        >
          <span className="q-quiet num" style={{ fontSize: '0.78rem' }}>
            كارب: <strong>{totals.carbs} جم</strong> · دهون: <strong>{totals.fat} جم</strong>
          </span>
          <button
            type="button"
            className="q-btn q-btn-subtle q-btn-sm"
            onClick={handleAutoSuggestDay}
          >
            <Sparkles size={13} color="var(--emerald)" /> اقترحلي وجبات {selectedDayMeta.shortLabel}
          </button>
        </div>

        {USER_PROFILE.supportsBreastfeedingMode && state.breastfeedingMode && (
          <div className="q-note-line">
            <strong>وضع الرضاعة الطبيعية مفعّل:</strong> +{USER_PROFILE.breastfeedingExtraKcal} سعر لدعم إدرار الحليب والطاقة بدون حرمان (الهدف {targetCalories} سعر و٣–٣.٢ لتر مية).
          </div>
        )}

        {state.ramadanMode && (
          <div className="q-note-line">
            <strong>التمرين في رمضان:</strong> ١٥–٢٠ دقيقة خفيف قبل الفطار بنص ساعة، أو التمرينة الكاملة بعد الفطار بساعة ونص.
          </div>
        )}
      </section>

      {/* Clean Single-Line 4-Segment Sub-Navigation */}
      <div className="q-segmented q-segmented-compact">
        <button
          type="button"
          className={`q-seg-btn ${subTab === 'planner' ? 'active' : ''}`}
          onClick={() => setSubTab('planner')}
        >
          خطة اليوم
        </button>
        <button
          type="button"
          className={`q-seg-btn ${subTab === 'library' ? 'active' : ''}`}
          onClick={() => setSubTab('library')}
        >
          الوصفات
        </button>
        <button
          type="button"
          className={`q-seg-btn ${subTab === 'shopping' ? 'active' : ''}`}
          onClick={() => setSubTab('shopping')}
        >
          المشتريات{shoppingCount > 0 ? ` (${shoppingCount})` : ''}
        </button>
        <button
          type="button"
          className={`q-seg-btn ${subTab === 'more' ? 'active' : ''}`}
          onClick={() => setSubTab('more')}
        >
          إضافات
        </button>
      </div>

      {/* === TAB 1: FLEXIBLE DAY-BY-DAY MEAL PLANNER === */}
      {subTab === 'planner' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {slotsMeta.map((slot) => {
            const slotRecipes = getRecipesForSlot(slot, planId);
            const pickedId = dayLog.mealsSelected?.[slot.slotId];
            const pickedRecipe = pickedId ? findRecipeById(pickedId, planId) : null;
            const isDeducted = !!dayLog.deductedSlots?.[slot.slotId];
            const isExpanded = expandedSlotId === slot.slotId || !pickedRecipe;
            const pickedStock = pickedRecipe
              ? evaluateRecipeStock(
                  pickedRecipe.id,
                  planId,
                  pantry,
                  familySize,
                  household?.members || null
                )
              : null;
            const personalUsage =
              pickedRecipe && familySize > 1 ? getRecipeStockUsage(pickedRecipe.id, planId) : null;

            return (
              <section key={slot.slotId} className="q-card q-card-tight" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div className="q-section-head" style={{ marginBottom: 0 }}>
                  <div>
                    <h2 className="q-section-title">{slot.title}</h2>
                    <span className="q-quiet">
                      {pickedRecipe
                        ? `تم الاختيار · حصتك: ${pickedRecipe.protein} جم بروتين · ${pickedRecipe.kcal} سعر`
                        : `${slotRecipes.length} اختيارات جاهزة بالوصفات والصور`}
                    </span>
                  </div>
                  {pickedRecipe && (
                    <button
                      type="button"
                      className="q-btn q-btn-subtle q-btn-sm"
                      onClick={() =>
                        setExpandedSlotId(expandedSlotId === slot.slotId ? null : slot.slotId)
                      }
                    >
                      <RefreshCw size={13} />
                      {expandedSlotId === slot.slotId ? 'إخفاء' : 'تبديل'}
                    </button>
                  )}
                </div>

                {/* Selected Meal Spotlight Card with Live Household-Scaled Stock Consumption */}
                {pickedRecipe && pickedStock && (
                  <div className="q-meal-selected-card" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 10 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <img
                        src={pickedRecipe.finalImage}
                        alt={pickedRecipe.title}
                        className="q-meal-thumb-lg"
                        onClick={() => {
                          setActiveRecipe(pickedRecipe);
                          setActiveRecipeSlotId(slot.slotId);
                        }}
                      />
                      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 4 }}>
                        <div style={{ fontWeight: 700, fontSize: '0.92rem', lineHeight: 1.35 }}>
                          {pickedRecipe.title}
                        </div>
                        <div className="q-quiet num" style={{ fontSize: '0.78rem' }}>
                          <strong style={{ color: 'var(--emerald)' }}>{pickedRecipe.protein} جم بروتين</strong> ·{' '}
                          {pickedRecipe.kcal} سعر · {pickedRecipe.prepMin + pickedRecipe.cookMin} د
                        </div>
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 2 }}>
                          {isDeducted ? (
                            <span className="q-pill q-pill-emerald">
                              {familySize > 1 ? `تم التحضير والخصم (${familySize} أفراد) ✓` : 'تم الخصم من الرصيد ✓'}
                            </span>
                          ) : pickedStock.allEnough ? (
                            <span className="q-pill q-pill-emerald">
                              {familySize > 1 ? `رصيد المطبخ يكفي للأسرة (${familySize} أفراد) ✓` : 'رصيد المطبخ يكفي ✓'}
                            </span>
                          ) : (
                            <span className="q-pill q-pill-amber">
                              ناقص {pickedStock.missingCount} عنصر {familySize > 1 ? `لـ ${familySize} أفراد` : 'من الرصيد'}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Clear Stock Consumption Breakdown Line (Family Pot Total + Personal Plate) */}
                    <div
                      className="q-quiet num"
                      style={{
                        fontSize: '0.76rem',
                        lineHeight: 1.55,
                        background: 'var(--surface)',
                        padding: '7px 10px',
                        borderRadius: 10,
                        border: '1px solid var(--hairline)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 4,
                      }}
                    >
                      <div style={familySize > 1 ? { color: 'var(--emerald)', fontWeight: 600 } : undefined}>
                        <strong style={{ color: familySize > 1 ? 'var(--emerald)' : 'var(--ink)' }}>
                          {familySize > 1
                            ? `كمية الطبخ للأسرة (${familySize} ${familySize === 2 ? 'فردين' : 'أفراد'}): `
                            : 'حصتك هتاخد من الرصيد: '}
                        </strong>
                        {pickedStock.rows
                          .map((r) => `${formatQty(r.qty)} ${r.unit} ${r.name}`)
                          .join(' · ')}
                      </div>
                      {familySize > 1 && personalUsage && (
                        <div>
                          <strong style={{ color: 'var(--ink)' }}>حصتك أنت (فرد واحد): </strong>
                          {personalUsage
                            .slice(0, 4)
                            .map((r) => `${formatQty(r.qty)} ${r.unit} ${r.name}`)
                            .join(' · ')}
                        </div>
                      )}
                    </div>

                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className="q-btn q-btn-primary q-btn-sm"
                        onClick={() => {
                          setActiveRecipe(pickedRecipe);
                          setActiveRecipeSlotId(slot.slotId);
                        }}
                      >
                        <BookOpen size={13} /> الوصفة والكميات
                      </button>
                      <button
                        type="button"
                        className={`q-btn q-btn-sm ${isDeducted ? 'q-btn-subtle' : 'q-btn-emerald'}`}
                        onClick={() => onToggleMealDeduct(selectedDateKey, slot.slotId, pickedRecipe.id)}
                      >
                        <Package size={13} />
                        {isDeducted
                          ? 'استرجاع الرصيد'
                          : familySize > 1
                          ? `تم التحضير (خصم ${familySize} أفراد)`
                          : 'تم التحضير (خصم)'}
                      </button>
                      <button
                        type="button"
                        className="q-btn q-btn-ghost q-btn-sm"
                        onClick={() => selectMealForSlot(slot.slotId, pickedRecipe.id)}
                      >
                        إلغاء
                      </button>
                    </div>
                  </div>
                )}

                {/* Flexible Choices List (when empty or swapping) */}
                {isExpanded && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {pickedRecipe && (
                      <div className="q-quiet" style={{ fontSize: '0.78rem', fontWeight: 600 }}>
                        اختار بديل تاني لـ {slot.title}:
                      </div>
                    )}
                    {slotRecipes.map((rec) => {
                      const isPicked = pickedId === rec.id;
                      const stock = evaluateRecipeStock(
                        rec.id,
                        planId,
                        pantry,
                        familySize,
                        household?.members || null
                      );
                      return (
                        <div
                          key={rec.id}
                          className={`q-meal-choice-row ${isPicked ? 'selected' : ''}`}
                        >
                          <img
                            src={rec.finalImage}
                            alt={rec.title}
                            className="q-meal-thumb-sm"
                            loading="lazy"
                            onClick={() => {
                              setActiveRecipe(rec);
                              setActiveRecipeSlotId(slot.slotId);
                            }}
                          />
                          <div
                            style={{ flex: 1, minWidth: 0, cursor: 'pointer' }}
                            onClick={() => {
                              setActiveRecipe(rec);
                              setActiveRecipeSlotId(slot.slotId);
                            }}
                          >
                            <div style={{ fontWeight: 700, fontSize: '0.86rem', lineHeight: 1.35 }}>
                              {rec.title}
                            </div>
                            <div className="q-quiet num" style={{ fontSize: '0.75rem', marginTop: 2 }}>
                              <strong style={{ color: 'var(--emerald)' }}>{rec.protein} جم بروتين</strong> ·{' '}
                              {rec.kcal} سعر · <Clock size={11} style={{ verticalAlign: 'middle' }} />{' '}
                              {rec.prepMin + rec.cookMin} د
                            </div>
                            <div className="q-quiet num" style={{ fontSize: '0.71rem', marginTop: 2 }}>
                              {stock.hasAnyStock && (
                                <span
                                  style={{
                                    color: stock.allEnough ? 'var(--emerald)' : 'var(--amber)',
                                    fontWeight: 700,
                                    marginInlineEnd: 6,
                                  }}
                                >
                                  {stock.allEnough ? 'رصيدك يكفي ✓' : `ناقص ${stock.missingCount}`}
                                </span>
                              )}
                              <span>بتسحب: {formatStockPreviewLine(stock.rows)}</span>
                            </div>
                          </div>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 5, flexShrink: 0 }}>
                            <button
                              type="button"
                              className={`q-btn q-btn-sm ${isPicked ? 'q-btn-emerald' : 'q-btn-subtle'}`}
                              onClick={() => selectMealForSlot(slot.slotId, rec.id)}
                            >
                              {isPicked ? <Check size={13} /> : <Plus size={13} />}
                              {isPicked ? 'مختارة' : 'اختار'}
                            </button>
                            <button
                              type="button"
                              className="q-btn q-btn-ghost q-btn-sm"
                              style={{ fontSize: '0.73rem', paddingBlock: 3 }}
                              onClick={() => {
                                setActiveRecipe(rec);
                                setActiveRecipeSlotId(slot.slotId);
                              }}
                            >
                              الوصفة
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}

      {/* === TAB 2: FULL BROWSABLE EGYPTIAN RECIPE LIBRARY === */}
      {subTab === 'library' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {[
              { id: 'all', label: `الكل (${EGYPTIAN_RECIPES.length})` },
              {
                id: 'breakfast',
                label: `فطار (${EGYPTIAN_RECIPES.filter((r) => r.slot === 'breakfast').length})`,
              },
              {
                id: 'lunch',
                label: `غداء (${EGYPTIAN_RECIPES.filter((r) => r.slot === 'lunch').length})`,
              },
              {
                id: 'snack',
                label: `سناكس (${EGYPTIAN_RECIPES.filter((r) => r.slot === 'snack').length})`,
              },
              {
                id: 'dinner',
                label: `عشاء (${EGYPTIAN_RECIPES.filter((r) => r.slot === 'dinner').length})`,
              },
            ].map((cat) => (
              <button
                key={cat.id}
                type="button"
                className={`q-pill ${libraryFilter === cat.id ? 'q-pill-emerald' : 'q-pill-subtle'}`}
                style={{ padding: '7px 12px', fontSize: '0.8rem' }}
                onClick={() => setLibraryFilter(cat.id)}
              >
                {cat.label}
              </button>
            ))}
          </div>

          <div className="q-recipe-grid">
            {filteredLibrary.map((rec) => {
              const targetSlot = resolveDefaultSlotForRecipe(rec);
              const isPicked = dayLog.mealsSelected?.[targetSlot] === rec.id;
              const stock = evaluateRecipeStock(
                rec.id,
                planId,
                pantry,
                familySize,
                household?.members || null
              );
              return (
                <article key={rec.id} className="q-recipe-card">
                  <div
                    className="q-recipe-card-img-wrap"
                    onClick={() => {
                      setActiveRecipe(rec);
                      setActiveRecipeSlotId(targetSlot);
                    }}
                  >
                    <img src={rec.finalImage} alt={rec.title} className="q-recipe-card-img" loading="lazy" />
                    <span className="q-recipe-card-time num">
                      <Clock size={11} /> {rec.prepMin + rec.cookMin} د
                    </span>
                  </div>
                  <div className="q-recipe-card-body">
                    <div
                      style={{ fontWeight: 700, fontSize: '0.88rem', lineHeight: 1.35, cursor: 'pointer' }}
                      onClick={() => {
                        setActiveRecipe(rec);
                        setActiveRecipeSlotId(targetSlot);
                      }}
                    >
                      {rec.title}
                    </div>
                    <p className="q-quiet" style={{ fontSize: '0.75rem', lineHeight: 1.45 }}>
                      {familySize > 1 ? `للأسرة (${familySize} أفراد): ` : 'بتسحب: '}
                      {formatStockPreviewLine(stock.rows)}
                    </p>
                    <div className="num" style={{ fontSize: '0.78rem', fontWeight: 700, marginTop: 2 }}>
                      <span style={{ color: 'var(--emerald)' }}>{rec.protein} جم بروتين</span> · {rec.kcal} سعر
                    </div>
                    <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
                      <button
                        type="button"
                        className="q-btn q-btn-primary q-btn-sm"
                        style={{ flex: 1 }}
                        onClick={() => {
                          setActiveRecipe(rec);
                          setActiveRecipeSlotId(targetSlot);
                        }}
                      >
                        الوصفة والكميات
                      </button>
                      <button
                        type="button"
                        className={`q-btn q-btn-sm ${isPicked ? 'q-btn-emerald' : 'q-btn-subtle'}`}
                        onClick={() => selectMealForSlot(targetSlot, rec.id)}
                      >
                        {isPicked ? <Check size={13} /> : <Plus size={13} />}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* === TAB 3: SHOPPING LIST & KITCHEN PANTRY STOCK === */}
      {subTab === 'shopping' && (
        <ShoppingPantryPanel
          state={state}
          planId={planId}
          household={household}
          familySize={familySize}
          sharedMealsByDate={sharedMealsByDate}
          weekDateKeys={weekDateKeys}
          onUpdatePantry={onUpdatePantry}
          onUpdateShoppingList={onUpdateShoppingList}
          onUpdateShoppingExtras={onUpdateShoppingExtras}
          onPurchaseItems={onPurchaseItems}
          onShowToast={onShowToast}
        />
      )}

      {/* === TAB 4: QUICK EXTRAS + KITCHEN SWAPS + CALORIE CALCULATOR === */}
      {subTab === 'more' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <section className="q-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div>
              <h2 className="q-section-title">إضافات سريعة ليوم {selectedDayMeta.shortLabel}</h2>
              <p className="q-quiet">ضغطة واحدة تضيف أي صنف إضافي لحساب اليوم.</p>
            </div>

            <div className="q-food-grid">
              {QUICK_EGYPTIAN_FOODS.map((food) => (
                <button
                  key={food.id}
                  type="button"
                  className="q-food-btn"
                  onClick={() => addQuickFood(food)}
                >
                  <span style={{ fontWeight: 700, fontSize: '0.84rem', display: 'flex', alignItems: 'center', gap: 4 }}>
                    <Plus size={13} color="var(--emerald)" /> {food.name}
                  </span>
                  <span className="q-quiet num">
                    {food.protein} جم بروتين · {food.kcal} سعر
                  </span>
                </button>
              ))}
            </div>

            {quickFoods.length > 0 && (
              <div style={{ paddingTop: 6 }}>
                <div className="q-quiet" style={{ marginBottom: 6, fontWeight: 600 }}>
                  المضاف ليوم {selectedDayMeta.shortLabel}:
                </div>
                <div className="q-list">
                  {quickFoods.map((item) => (
                    <div key={item.id} className="q-list-row">
                      <div>
                        <div style={{ fontWeight: 600, fontSize: '0.86rem' }}>
                          {item.name} <span className="q-quiet">×{item.count}</span>
                        </div>
                        <div className="q-quiet num">
                          {item.protein * item.count} جم بروتين · {item.kcal * item.count} سعر
                        </div>
                      </div>
                      <button
                        type="button"
                        className="q-btn q-btn-ghost q-btn-sm"
                        style={{ color: 'var(--red)' }}
                        onClick={() => removeQuickFood(item.id)}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>

          <section className="q-card">
            <h2 className="q-section-title" style={{ marginBottom: 10 }}>
              تبديلات ذكية في أكل البيت
            </h2>
            <div className="q-list">
              {KITCHEN_SWAPS.map((s, idx) => (
                <div key={idx} className="q-list-row" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 4 }}>
                  <div style={{ fontSize: '0.82rem', color: 'var(--muted)' }}>
                    بدلاً من: {s.insteadOf}
                  </div>
                  <div style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--emerald)' }}>
                    اختار: {s.choose}
                  </div>
                  <div className="q-quiet">{s.saving}</div>
                </div>
              ))}
            </div>
          </section>

          <section className="q-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div>
              <h2 className="q-section-title">حاسبة تعديل السعرات</h2>
              <p className="q-quiet">كل أسبوعين شوف التغيير وقرّر تكمل ولا تعدّل.</p>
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
                  مقاس وسطك قلّ أو الهدوم وسعت؟
                </label>
                <select
                  className="q-input"
                  value={waistChanged}
                  onChange={(e) => setWaistChanged(e.target.value)}
                >
                  <option value="yes">أيوه، في فرق</option>
                  <option value="no">لأ، ثابت تماماً</option>
                </select>
              </div>
            </div>

            <div className="q-guide-box">
              <span className={`q-pill ${advice.pill}`} style={{ alignSelf: 'flex-start' }}>
                {advice.title}
              </span>
              <p style={{ margin: 0, fontSize: '0.86rem' }}>{advice.body}</p>
            </div>
          </section>
        </div>
      )}

      {/* Full Visual Recipe Modal (Prep Photos + Final Dish + Live Family-Scaled Stock & Ingredients) */}
      <RecipeModal
        recipe={activeRecipe}
        planId={planId}
        pantry={pantry}
        familySize={familySize}
        household={household}
        isSelectedForDay={
          !!(
            activeRecipe &&
            activeRecipeSlotId &&
            dayLog.mealsSelected?.[activeRecipeSlotId] === activeRecipe.id
          )
        }
        isDeductedForDay={
          !!(
            activeRecipe &&
            activeRecipeSlotId &&
            dayLog.deductedSlots?.[activeRecipeSlotId]
          )
        }
        selectedDayLabel={selectedDayMeta.shortLabel}
        onSelectForDay={(rec) => {
          const slotId = activeRecipeSlotId || resolveDefaultSlotForRecipe(rec);
          selectMealForSlot(slotId, rec.id);
        }}
        onToggleDeduct={
          activeRecipe && activeRecipeSlotId
            ? (servingsCount) =>
                onToggleMealDeduct(selectedDateKey, activeRecipeSlotId, activeRecipe.id, servingsCount)
            : undefined
        }
        onAddMissingToShopping={(missingMap) => {
          onAddMissingToShopping(missingMap);
          onShowToast('تمت إضافة النواقص لقائمة المشتريات ✓');
        }}
        onClose={() => setActiveRecipe(null)}
      />
    </div>
  );
}
