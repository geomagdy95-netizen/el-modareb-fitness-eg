import React, { useMemo, useState } from 'react';
import { Check, ChevronDown, ChevronUp, Clock, Plus } from 'lucide-react';
import { usePlan } from '../data/plansRegistry';
import {
  EGYPTIAN_RECIPES,
  MEAL_SLOTS_META,
  resolveRecipeForPlan,
} from '../data/egyptianRecipes';
import { evaluateRecipeStock, formatQty } from '../data/pantryCatalog';
import { getDailyLog, getTodayKey } from '../utils/storage';
import RecipeModal from './RecipeModal';

function formatStockPreviewLine(rows) {
  return rows
    .slice(0, 3)
    .map((r) => `${formatQty(r.qty)} ${r.unit} ${r.name}`)
    .join(' · ');
}

export default function RecipeLibraryPanel({
  state,
  planId = 'male_main',
  household = null,
  familySize = 1,
  onUpdateDayLog,
  onToggleMealDeduct,
  onAddMissingToShopping,
  onShowToast,
}) {
  const { KITCHEN_SWAPS } = usePlan();
  const [libraryFilter, setLibraryFilter] = useState('all');
  const [activeRecipe, setActiveRecipe] = useState(null);
  const [activeRecipeSlotId, setActiveRecipeSlotId] = useState(null);
  const [showKitchenSwaps, setShowKitchenSwaps] = useState(false);

  const todayKey = getTodayKey();
  const dayLog = getDailyLog(state, todayKey);
  const pantry = state.pantry || {};
  const slotsMeta = state.ramadanMode ? MEAL_SLOTS_META.ramadan : MEAL_SLOTS_META.normal;

  const allRecipesResolved = useMemo(
    () => EGYPTIAN_RECIPES.map((r) => resolveRecipeForPlan(r, planId)),
    [planId]
  );

  const filteredLibrary = useMemo(() => {
    if (libraryFilter === 'all') return allRecipesResolved;
    return allRecipesResolved.filter((r) => r.slot === libraryFilter);
  }, [allRecipesResolved, libraryFilter]);

  const resolveDefaultSlotForRecipe = (recipe) => {
    if (!state.ramadanMode) return recipe.slot;
    const match = slotsMeta.find((s) => (recipe.ramadanSlots || []).includes(s.filterRamadan));
    return match ? match.slotId : slotsMeta[0].slotId;
  };

  const selectMealForToday = (slotId, recipeId) => {
    const nextMeals = { ...(dayLog.mealsSelected || {}) };
    if (nextMeals[slotId] === recipeId) {
      if (dayLog.deductedSlots?.[slotId]) {
        onToggleMealDeduct(todayKey, slotId, recipeId);
      }
      delete nextMeals[slotId];
      onUpdateDayLog(todayKey, { mealsSelected: nextMeals });
      onShowToast('تم إلغاء الوجبة من النهاردة');
    } else {
      if (dayLog.deductedSlots?.[slotId] && nextMeals[slotId]) {
        onToggleMealDeduct(todayKey, slotId, nextMeals[slotId]);
      }
      nextMeals[slotId] = recipeId;
      onUpdateDayLog(todayKey, { mealsSelected: nextMeals });
      onShowToast('تم حفظ الوجبة لخطة النهاردة ✓');
    }
  };

  return (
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
                    aria-label={isPicked ? 'إلغاء من خطة النهاردة' : 'اختيار لخطة النهاردة'}
                    className={`q-btn q-btn-sm ${isPicked ? 'q-btn-emerald' : 'q-btn-subtle'}`}
                    onClick={() => selectMealForToday(targetSlot, rec.id)}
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
        selectedDayLabel="النهاردة"
        onSelectForDay={(rec) => {
          const slotId = activeRecipeSlotId || resolveDefaultSlotForRecipe(rec);
          selectMealForToday(slotId, rec.id);
        }}
        onToggleDeduct={
          activeRecipe && activeRecipeSlotId
            ? (servingsCount) =>
                onToggleMealDeduct(todayKey, activeRecipeSlotId, activeRecipe.id, servingsCount)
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
