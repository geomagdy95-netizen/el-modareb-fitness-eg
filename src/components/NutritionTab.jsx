import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Heart,
  Home,
  Minus,
  Moon,
  Package,
  Plus,
  RefreshCw,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Users,
  X,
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
  const [subTab, setSubTab] = useState('planner'); // 'planner' | 'library' | 'shopping'
  const [expandedSlotId, setExpandedSlotId] = useState(null);
  const [libraryFilter, setLibraryFilter] = useState('all');
  const [activeRecipe, setActiveRecipe] = useState(null);
  const [activeRecipeSlotId, setActiveRecipeSlotId] = useState(null);
  const [suggestSeed, setSuggestSeed] = useState(0);
  const [showQuickFoods, setShowQuickFoods] = useState(false);
  const [showKitchenSwaps, setShowKitchenSwaps] = useState(false);
  const [optionsOpen, setOptionsOpen] = useState(false);

  useEffect(() => {
    if (!optionsOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setOptionsOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [optionsOpen]);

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

  const familyChipLabel =
    familySize === 1 ? 'فرد واحد' : familySize === 2 ? 'فردين' : `${familySize} أفراد`;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Clean Top Row: 3-Tab Switcher + Compact Nutrition Options Sheet Trigger */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div className="q-segmented">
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
            الوصفات ({EGYPTIAN_RECIPES.length})
          </button>
          <button
            type="button"
            className={`q-seg-btn ${subTab === 'shopping' ? 'active' : ''}`}
            onClick={() => setSubTab('shopping')}
          >
            المشتريات{shoppingCount > 0 ? ` (${shoppingCount})` : ''}
          </button>
        </div>

        {/* Whisper-Quiet Context Bar (Family Size + Active Modes -> Opens Options Sheet) */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, paddingInline: 2 }}>
          <button
            type="button"
            className={`q-action-chip ${familySize > 1 || state.ramadanMode || state.breastfeedingMode ? 'active' : ''}`}
            onClick={() => setOptionsOpen(true)}
            aria-label="خيارات الأسرة والأنظمة"
          >
            {household ? <Home size={13} /> : <Users size={13} />}
            <span className="num">
              {household ? `${household.name} · ${familyChipLabel}` : `كميات: ${familyChipLabel}`}
            </span>
            {state.ramadanMode && <span>· 🌙</span>}
            {USER_PROFILE.supportsBreastfeedingMode && state.breastfeedingMode && <span>· رضاعة</span>}
            <SlidersHorizontal size={12} style={{ opacity: 0.75 }} />
          </button>

          {subTab === 'planner' && (
            <button
              type="button"
              className="q-quiet-link"
              onClick={handleAutoSuggestDay}
              style={{ color: 'var(--emerald)' }}
            >
              <Sparkles size={13} /> اقترحلي وجبات {selectedDayMeta.shortLabel}
            </button>
          )}
        </div>
      </div>

      {/* === TAB 1: FLEXIBLE DAY-BY-DAY MEAL PLANNER === */}
      {subTab === 'planner' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {/* 7-Day Date Strip — Scoped Strictly to Meal Planner */}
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

          {/* Slim Focused Macro Progress Card */}
          <section className="q-card q-card-tight" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="q-grid-2">
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem', fontWeight: 600 }}>
                  <span>البروتين</span>
                  <span className="num" style={{ color: 'var(--emerald)' }}>
                    {totals.protein} / {USER_PROFILE.dailyProteinMin} جم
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
                    {totals.kcal} / {targetCalories} سعر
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

            <div className="q-quiet num" style={{ fontSize: '0.76rem', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 }}>
              <span>{selectedDayMeta.shortLabel} ({selectedDayMeta.weekday})</span>
              <span>كارب {totals.carbs} جم · دهون {totals.fat} جم</span>
            </div>

            {USER_PROFILE.supportsBreastfeedingMode && state.breastfeedingMode && (
              <div className="q-note-line" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <span>
                  <strong>وضع الرضاعة مفعّل:</strong> +{USER_PROFILE.breastfeedingExtraKcal} سعر (الهدف {targetCalories} سعر).
                </span>
                <button
                  type="button"
                  className="q-btn q-btn-subtle q-btn-sm"
                  style={{ alignSelf: 'flex-start' }}
                  onClick={() =>
                    addQuickFood({
                      id: 'bf_energy_snack',
                      name: 'سناك رضاعة (٣ بلحات + كوب لبن + شوفان)',
                      kcal: 335,
                      protein: 14,
                    })
                  }
                >
                  <Plus size={13} color="var(--emerald)" /> أضف سناك طاقة للرضاعة (+٣٣٥ سعر)
                </button>
              </div>
            )}

            {state.ramadanMode && (
              <div className="q-note-line">
                <strong>رمضان 🌙:</strong> تمرين خفيف قبل الفطار بنص ساعة، أو التمرينة الكاملة بعد الفطار بساعة ونص.
              </div>
            )}
          </section>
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

          {/* Collapsible Quick Egyptian Foods Extras right inside Today's Planner */}
          <section className="q-card q-card-tight" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <button
              type="button"
              className="q-section-head"
              style={{ marginBottom: 0, width: '100%', textAlign: 'right' }}
              onClick={() => setShowQuickFoods((v) => !v)}
            >
              <div>
                <h2 className="q-section-title">
                  إضافات سريعة ليوم {selectedDayMeta.shortLabel}
                  {quickFoods.length > 0 ? ` (${quickFoods.reduce((s, f) => s + f.count, 0)})` : ''}
                </h2>
                <span className="q-quiet">أضف أي سناك أو صنف جانبي لحساب اليوم بضغطة</span>
              </div>
              {showQuickFoods || quickFoods.length > 0 ? (
                <ChevronUp size={17} color="var(--muted)" />
              ) : (
                <ChevronDown size={17} color="var(--muted)" />
              )}
            </button>

            {(showQuickFoods || quickFoods.length > 0) && (
              <>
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
                  <div style={{ paddingTop: 4 }}>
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
              </>
            )}
          </section>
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

          {/* Collapsible Smart Egyptian Kitchen Swaps inside Recipe Library */}
          <section className="q-card q-card-tight" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <button
              type="button"
              className="q-section-head"
              style={{ marginBottom: 0, width: '100%', textAlign: 'right' }}
              onClick={() => setShowKitchenSwaps((v) => !v)}
            >
              <div>
                <h2 className="q-section-title">تبديلات ذكية في أكل البيت</h2>
                <span className="q-quiet">بدائل مصرية توفرلك مئات السعرات بدون حرمان</span>
              </div>
              {showKitchenSwaps ? (
                <ChevronUp size={17} color="var(--muted)" />
              ) : (
                <ChevronDown size={17} color="var(--muted)" />
              )}
            </button>
            {showKitchenSwaps && (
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
            )}
          </section>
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

      {/* Nutrition Options Bottom Sheet (Family Size, Household Sync, Ramadan, Breastfeeding) */}
      {optionsOpen && (
        <div
          className="q-sheet-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="خيارات الأكل والأسرة"
          onClick={(e) => {
            if (e.target === e.currentTarget) setOptionsOpen(false);
          }}
        >
          <div className="q-sheet">
            <div className="q-section-head" style={{ marginBottom: 0 }}>
              <div>
                <h2 className="q-section-title" style={{ fontSize: '1.05rem' }}>
                  خيارات الأكل والأسرة
                </h2>
                <p className="q-quiet">كميات الطبخ والمشتريات والأنظمة الخاصة</p>
              </div>
              <button
                type="button"
                className="q-icon-circle"
                aria-label="إغلاق"
                onClick={() => setOptionsOpen(false)}
              >
                <X size={16} />
              </button>
            </div>

            <div className="q-list">
              {/* Family Size Scaler */}
              {onChangeFamilySize && (
                <div className="q-list-row" style={{ flexWrap: 'wrap', gap: 10 }}>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>
                      {household ? household.name : 'عدد أفراد الأسرة في الوجبات'}
                    </div>
                    <div className="q-quiet" style={{ fontSize: '0.76rem' }}>
                      {household
                        ? `مشترك (${(household.members || []).map((m) => m.name).join(' · ')})`
                        : 'يظبط كميات الوصفات والمشتريات أوتوماتيك'}
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <button
                      type="button"
                      className="q-step-circle"
                      style={{ width: 32, height: 32, borderRadius: 10 }}
                      aria-label="تقليل عدد أفراد الأسرة"
                      disabled={familySize <= 1}
                      onClick={() => {
                        const next = Math.max(1, familySize - 1);
                        onChangeFamilySize(next);
                        onShowToast(`تم ضبط الكميات لـ ${next} ${next === 1 ? 'فرد' : next === 2 ? 'فردين' : 'أفراد'} ✓`);
                      }}
                    >
                      <Minus size={13} />
                    </button>
                    <span className="num" style={{ minWidth: 54, textAlign: 'center', fontWeight: 800 }}>
                      {familySize} {familySize === 1 ? 'فرد' : familySize === 2 ? 'فردين' : 'أفراد'}
                    </span>
                    <button
                      type="button"
                      className="q-step-circle"
                      style={{ width: 32, height: 32, borderRadius: 10 }}
                      aria-label="زيادة عدد أفراد الأسرة"
                      disabled={familySize >= 12}
                      onClick={() => {
                        const next = Math.min(12, familySize + 1);
                        onChangeFamilySize(next);
                        onShowToast(`تم ضبط الكميات لـ ${next} ${next === 2 ? 'فردين' : 'أفراد'} ✓`);
                      }}
                    >
                      <Plus size={13} />
                    </button>
                  </div>
                </div>
              )}

              {/* Breastfeeding Mode (Doha) */}
              {USER_PROFILE.supportsBreastfeedingMode && onToggleBreastfeeding && (
                <div className="q-list-row">
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>وضع الرضاعة الطبيعية</div>
                    <div className="q-quiet">+{USER_PROFILE.breastfeedingExtraKcal || 350} سعر ومية أعلى لدعم الإدرار</div>
                  </div>
                  <button
                    type="button"
                    className={`q-btn q-btn-sm ${state.breastfeedingMode ? 'q-btn-emerald' : 'q-btn-subtle'}`}
                    onClick={() => {
                      onToggleBreastfeeding();
                      onShowToast(
                        !state.breastfeedingMode
                          ? 'تم تفعيل وضع الرضاعة (+٣٥٠ سعر) ✓'
                          : 'تم إيقاف وضع الرضاعة'
                      );
                    }}
                  >
                    <Heart size={13} /> {state.breastfeedingMode ? 'مفعّل ✓' : 'تفعيل'}
                  </button>
                </div>
              )}

              {/* Ramadan Mode */}
              <div className="q-list-row">
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>وضع رمضان 🌙</div>
                  <div className="q-quiet">يبدّل الوجبات لإفطار وسحور وسناك بعد التراويح</div>
                </div>
                <button
                  type="button"
                  className={`q-btn q-btn-sm ${state.ramadanMode ? 'q-btn-emerald' : 'q-btn-subtle'}`}
                  onClick={() => {
                    onToggleRamadan();
                    onShowToast(!state.ramadanMode ? 'تم تفعيل وضع رمضان 🌙' : 'رجعنا للنظام العادي');
                  }}
                >
                  <Moon size={13} /> {state.ramadanMode ? 'مفعّل ✓' : 'تفعيل'}
                </button>
              </div>

              {/* Manual Household Refresh */}
              {household && onRefreshHousehold && (
                <div className="q-list-row">
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>مزامنة العيلة الآن</div>
                    <div className="q-quiet">سحب آخر تحديث من حسابات العيلة</div>
                  </div>
                  <button
                    type="button"
                    className="q-btn q-btn-subtle q-btn-sm"
                    onClick={() => {
                      onRefreshHousehold();
                      setOptionsOpen(false);
                    }}
                  >
                    <RefreshCw size={13} /> تحديث
                  </button>
                </div>
              )}
            </div>
          </div>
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
