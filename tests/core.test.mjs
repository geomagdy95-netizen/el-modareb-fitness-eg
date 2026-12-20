import test from 'node:test';
import assert from 'node:assert/strict';

import {
  EGYPTIAN_RECIPES,
  computeDayNutrition,
  findRecipeById,
  resolveRecipeForPlan,
} from '../src/data/egyptianRecipes.js';
import {
  calculateMissingForDates,
  evaluateRecipeStock,
  getFamilyScaleFactor,
  getRecipeStockUsage,
  getScaledRecipeStockUsage,
  resolveFamilyPortionPlans,
  scaleArabicAmountText,
} from '../src/data/pantryCatalog.js';
import { getLibraryForPlan } from '../src/data/exerciseLibrary.js';
import {
  countPendingTodosForDate,
  getLatestWeightStats,
  mergeHouseholdPatch,
  normalizeState,
  shouldIncreaseWeight,
} from '../src/utils/storage.js';

test('scaleArabicAmountText scales ingredient quantities while preserving % and ° values', () => {
  const scaled = scaleArabicAmountText('200 جم لحمة مفرومة 10% دهن في فرن 190°', 2);
  assert.ok(scaled.includes('400'), `Expected 200->400 in "${scaled}"`);
  assert.ok(scaled.includes('10%'), `Expected 10% preserved in "${scaled}"`);
  assert.ok(scaled.includes('190°'), `Expected 190° preserved in "${scaled}"`);

  const arabicPct = scaleArabicAmountText('جبنة ٥٪ دهن · 150 جم', 2);
  assert.ok(arabicPct.includes('5٪'), `Expected 5٪ preserved (not scaled to 10٪) in "${arabicPct}"`);
  assert.ok(arabicPct.includes('300'), `Expected 150->300 in "${arabicPct}"`);
});

test('Family scaling respects linked George + Doha portion ratios and extra members', () => {
  const members = [
    { id: 'admin', name: 'جورج', planId: 'male_main' },
    { id: 'u2', name: 'ضحى', planId: 'doha_postpartum' },
  ];
  const plans2 = resolveFamilyPortionPlans('male_main', 2, members);
  assert.equal(plans2.length, 2);
  assert.equal(plans2[0].planId, 'male_main');
  assert.equal(plans2[1].planId, 'doha_postpartum');

  const factor2 = getFamilyScaleFactor('male_main', 2, members);
  assert.ok(factor2 > 1.5 && factor2 < 2.0, `Expected combined factor ~1.73, got ${factor2}`);

  const singleUsage = getRecipeStockUsage('ln_kofta_rice', 'male_main');
  const familyUsage = getScaledRecipeStockUsage('ln_kofta_rice', 'male_main', 2, members);
  assert.ok(singleUsage.length > 0 && familyUsage.length === singleUsage.length);
  assert.ok(familyUsage[0].qty > singleUsage[0].qty);
  assert.equal(familyUsage[0].breakdown.length, 2);
});

test('evaluateRecipeStock and calculateMissingForDates accurately report shortages', () => {
  const evalEmpty = evaluateRecipeStock('bf_ful_eggs', 'male_main', {}, 1);
  assert.equal(evalEmpty.allEnough, false);
  assert.ok(evalEmpty.missingCount > 0);

  const fullPantry = {};
  evalEmpty.rows.forEach((r) => {
    fullPantry[r.itemId] = r.qty + 10;
  });
  const evalFull = evaluateRecipeStock('bf_ful_eggs', 'male_main', fullPantry, 1);
  assert.equal(evalFull.allEnough, true);
  assert.equal(evalFull.missingCount, 0);

  const missing = calculateMissingForDates(
    ['2026-12-20'],
    { '2026-12-20': { mealsSelected: { breakfast: 'bf_ful_eggs' } } },
    'male_main',
    {},
    null,
    null,
    2
  );
  assert.ok(Object.keys(missing).length > 0);
});

test('Recipe catalog has 29 recipes and Doha portions scale calories down cleanly', () => {
  assert.equal(EGYPTIAN_RECIPES.length, 29);
  const fulMale = findRecipeById('bf_ful_eggs', 'male_main');
  const fulDoha = resolveRecipeForPlan(fulMale, 'doha_postpartum');
  assert.ok(fulDoha.kcal < fulMale.kcal, 'Doha plan should scale calories lower than male_main');

  const dayTotals = computeDayNutrition(
    {
      mealsSelected: { breakfast: 'bf_ful_eggs' },
      quickFoods: [{ id: 'q1', name: 'موزة', kcal: 105, protein: 1, count: 2 }],
    },
    'male_main',
    false,
    []
  );
  assert.equal(dayTotals.kcal, fulMale.kcal + 210);
});

test('Exercise library filters postpartum-unsafe movements out for Doha', () => {
  const maleLib = getLibraryForPlan('male_main');
  const dohaLib = getLibraryForPlan('doha_postpartum');
  assert.equal(maleLib.length, 45);
  assert.equal(dohaLib.length, 36);
  assert.ok(dohaLib.every((ex) => ex.dohaSafe !== false));
});

test('Storage helpers prune 90+ day completed todos, count pending accurately, and merge household patches', () => {
  const state = normalizeState({
    todos: [
      { id: 'old_done', title: 'قديمة', date: '2025-01-01', completed: true, repeatDaily: false },
      { id: 'today_open', title: 'النهاردة', date: '2026-12-20', completed: false, repeatDaily: false },
      { id: 'daily_rep', title: 'يومي', startDate: '2025-01-01', repeatDaily: true, completedDates: {} },
    ],
  });
  assert.equal(state.todos.length, 2, 'Completed non-recurring todo older than 90 days should be pruned');
  assert.equal(countPendingTodosForDate(state.todos, '2026-12-20'), 2);

  const merged = mergeHouseholdPatch(
    { pantry: { eggs: 6 }, sharedMealsByDate: { '2026-12-20': { breakfast: 'bf_ful_eggs' } } },
    { shoppingList: { oats: 500 }, sharedMealsByDate: { '2026-12-21': { lunch: 'ln_kofta_rice' } } }
  );
  assert.equal(merged.pantry.eggs, 6);
  assert.equal(merged.shoppingList.oats, 500);
  assert.equal(merged.sharedMealsByDate['2026-12-20'].breakfast, 'bf_ful_eggs');
  assert.equal(merged.sharedMealsByDate['2026-12-21'].lunch, 'ln_kofta_rice');

  const weightStats = getLatestWeightStats([
    { id: '1', date: '2026-12-01', weightKg: 112 },
    { id: '2', date: '2026-12-15', weightKg: 110.2 },
  ]);
  assert.equal(weightStats.current, 110.2);
  assert.equal(weightStats.deltaFromStart, -1.8);

  assert.equal(
    shouldIncreaseWeight({ sets: [{ reps: 12, pain: 0 }, { reps: 12, pain: 1 }] }, 12),
    true
  );
  assert.equal(
    shouldIncreaseWeight({ sets: [{ reps: 12, pain: 4 }] }, 12),
    false
  );
});
