/**
 * Qawam (قَوَام) — Structured Egyptian Pantry & Shopping Catalog
 * Links every one of the 17 Egyptian recipes (for both standard & light plans)
 * to countable Egyptian kitchen inventory items so users can build shopping lists,
 * track kitchen stock balances, see exact per-meal consumption, and deduct on prep.
 */

export const PANTRY_CATEGORIES = [
  { id: 'protein', label: 'البروتينات' },
  { id: 'carbs', label: 'النشويات والخبز' },
  { id: 'dairy_fats', label: 'ألبان ودهون صحية ومكسرات' },
  { id: 'produce', label: 'الخضار والفاكهة' },
];

export const PANTRY_ITEMS = [
  // Proteins
  { id: 'eggs', name: 'بيض', category: 'protein', unit: 'بيضة', step: 6, defaultBuy: 15 },
  { id: 'qareesh', name: 'جبنة قريش طازة', category: 'protein', unit: 'جم', step: 250, defaultBuy: 500 },
  { id: 'chicken_breast', name: 'صدور فراخ مخلية', category: 'protein', unit: 'جم', step: 250, defaultBuy: 1000 },
  { id: 'lean_beef_mince', name: 'لحم مفروم قليل الدهن', category: 'protein', unit: 'جم', step: 250, defaultBuy: 500 },
  { id: 'lean_beef_cubes', name: 'لحمة حمرا مكعبات', category: 'protein', unit: 'جم', step: 250, defaultBuy: 500 },
  { id: 'bulti_fish', name: 'سمك بلطي', category: 'protein', unit: 'جم', step: 300, defaultBuy: 900 },
  { id: 'tuna_can', name: 'تونة قطع (علبة)', category: 'protein', unit: 'علبة', step: 1, defaultBuy: 3 },
  { id: 'greek_yogurt', name: 'زبادي يوناني سادة', category: 'protein', unit: 'جم', step: 170, defaultBuy: 510 },
  { id: 'ful_beans', name: 'فول مدمس سادة', category: 'protein', unit: 'جم', step: 200, defaultBuy: 600 },
  { id: 'yellow_lentils', name: 'عدس أصفر', category: 'protein', unit: 'جم', step: 100, defaultBuy: 500 },
  { id: 'termis_hummus', name: 'ترمس وحمص الشام', category: 'protein', unit: 'جم', step: 200, defaultBuy: 600 },
  { id: 'beef_liver', name: 'كبدة بقري أو فراخ', category: 'protein', unit: 'جم', step: 250, defaultBuy: 500 },
  { id: 'mackerel_fish', name: 'سمك ماكريل', category: 'protein', unit: 'جم', step: 250, defaultBuy: 750 },
  { id: 'taameya_mix', name: 'عجينة طعمية بيتي', category: 'protein', unit: 'جم', step: 150, defaultBuy: 450 },

  // Carbs & Grains
  { id: 'baladi_bread', name: 'عيش بلدي بالردة', category: 'carbs', unit: 'رغيف', step: 2, defaultBuy: 10 },
  { id: 'brown_toast', name: 'توست أسمر حبة كاملة', category: 'carbs', unit: 'شريحة', step: 4, defaultBuy: 12 },
  { id: 'rice', name: 'أرز أبيض (مطبوخ)', category: 'carbs', unit: 'جم', step: 200, defaultBuy: 1000 },
  { id: 'oats', name: 'شوفان حبة كاملة', category: 'carbs', unit: 'جم', step: 100, defaultBuy: 500 },
  { id: 'potatoes', name: 'بطاطس', category: 'carbs', unit: 'جم', step: 250, defaultBuy: 1000 },
  { id: 'freekeh', name: 'فريك مصري (جاف)', category: 'carbs', unit: 'جم', step: 100, defaultBuy: 500 },
  { id: 'sweet_potato', name: 'بطاطا حلوة', category: 'carbs', unit: 'جم', step: 250, defaultBuy: 1000 },

  // Dairy, Fats & Nuts
  { id: 'milk', name: 'حليب نص دسم', category: 'dairy_fats', unit: 'مل', step: 250, defaultBuy: 1000 },
  { id: 'olive_oil', name: 'زيت زيتون بكر', category: 'dairy_fats', unit: 'م.ص', step: 5, defaultBuy: 30 },
  { id: 'tahini', name: 'طحينة', category: 'dairy_fats', unit: 'م.ك', step: 3, defaultBuy: 12 },
  { id: 'peanut_butter', name: 'زبدة فول سوداني طبيعية', category: 'dairy_fats', unit: 'جم', step: 50, defaultBuy: 250 },
  { id: 'nuts', name: 'لوز ني / سوداني', category: 'dairy_fats', unit: 'جم', step: 50, defaultBuy: 150 },
  { id: 'dates', name: 'تمر طري', category: 'dairy_fats', unit: 'تمرة', step: 6, defaultBuy: 21 },

  // Produce
  { id: 'tomatoes', name: 'طماطم', category: 'produce', unit: 'حبة', step: 3, defaultBuy: 10 },
  { id: 'cucumbers', name: 'خيار', category: 'produce', unit: 'حبة', step: 3, defaultBuy: 10 },
  { id: 'greens', name: 'جرجير / خس / بقدونس', category: 'produce', unit: 'حزمة', step: 1, defaultBuy: 4 },
  { id: 'bell_pepper', name: 'فلفل ألوان / أخضر', category: 'produce', unit: 'حبة', step: 2, defaultBuy: 6 },
  { id: 'okra_beans', name: 'بامية أو فاصوليا خضراء', category: 'produce', unit: 'جم', step: 200, defaultBuy: 600 },
  { id: 'zucchini', name: 'كوسة خضراء', category: 'produce', unit: 'جم', step: 250, defaultBuy: 750 },
  { id: 'eggplant', name: 'باذنجان رومي', category: 'produce', unit: 'جم', step: 200, defaultBuy: 600 },
  { id: 'molokhia', name: 'ملوخية (حصة)', category: 'produce', unit: 'حصة', step: 1, defaultBuy: 3 },
  { id: 'seasonal_fruit', name: 'فاكهة (موز/تفاح/فراولة)', category: 'produce', unit: 'حصة', step: 2, defaultBuy: 7 },
];

export const PANTRY_MAP = Object.fromEntries(PANTRY_ITEMS.map((item) => [item.id, item]));

/**
 * Exact stock consumption per recipe ID for 'standard' (2,250 kcal) and 'light' (1,650 kcal) plans.
 */
export const RECIPE_STOCK_USAGE = {
  bf_eggs_qareesh: {
    standard: [
      { itemId: 'eggs', qty: 3 },
      { itemId: 'qareesh', qty: 150 },
      { itemId: 'baladi_bread', qty: 1 },
      { itemId: 'tomatoes', qty: 1 },
      { itemId: 'cucumbers', qty: 1 },
      { itemId: 'olive_oil', qty: 1 },
    ],
    light: [
      { itemId: 'eggs', qty: 2 },
      { itemId: 'qareesh', qty: 80 },
      { itemId: 'baladi_bread', qty: 0.5 },
      { itemId: 'tomatoes', qty: 1 },
      { itemId: 'cucumbers', qty: 1 },
      { itemId: 'olive_oil', qty: 1 },
    ],
  },
  bf_ful_eggs: {
    standard: [
      { itemId: 'ful_beans', qty: 200 },
      { itemId: 'eggs', qty: 2 },
      { itemId: 'qareesh', qty: 100 },
      { itemId: 'baladi_bread', qty: 1 },
      { itemId: 'tomatoes', qty: 1 },
      { itemId: 'olive_oil', qty: 1 },
    ],
    light: [
      { itemId: 'ful_beans', qty: 140 },
      { itemId: 'eggs', qty: 2 },
      { itemId: 'baladi_bread', qty: 0.5 },
      { itemId: 'tomatoes', qty: 1 },
      { itemId: 'olive_oil', qty: 1 },
    ],
  },
  bf_yogurt_oats: {
    standard: [
      { itemId: 'greek_yogurt', qty: 250 },
      { itemId: 'oats', qty: 50 },
      { itemId: 'seasonal_fruit', qty: 1 },
      { itemId: 'nuts', qty: 15 },
    ],
    light: [
      { itemId: 'greek_yogurt', qty: 170 },
      { itemId: 'oats', qty: 30 },
      { itemId: 'seasonal_fruit', qty: 1 },
      { itemId: 'nuts', qty: 10 },
    ],
  },
  bf_shakshuka: {
    standard: [
      { itemId: 'eggs', qty: 3 },
      { itemId: 'qareesh', qty: 120 },
      { itemId: 'baladi_bread', qty: 1 },
      { itemId: 'tomatoes', qty: 2 },
      { itemId: 'bell_pepper', qty: 1 },
      { itemId: 'olive_oil', qty: 1 },
    ],
    light: [
      { itemId: 'eggs', qty: 2 },
      { itemId: 'qareesh', qty: 60 },
      { itemId: 'baladi_bread', qty: 0.5 },
      { itemId: 'tomatoes', qty: 2 },
      { itemId: 'bell_pepper', qty: 0.5 },
      { itemId: 'olive_oil', qty: 1 },
    ],
  },
  ln_shish_molokhia: {
    standard: [
      { itemId: 'chicken_breast', qty: 250 },
      { itemId: 'rice', qty: 200 },
      { itemId: 'molokhia', qty: 1 },
      { itemId: 'bell_pepper', qty: 1 },
      { itemId: 'tomatoes', qty: 1 },
      { itemId: 'cucumbers', qty: 1 },
    ],
    light: [
      { itemId: 'chicken_breast', qty: 160 },
      { itemId: 'rice', qty: 140 },
      { itemId: 'molokhia', qty: 1 },
      { itemId: 'bell_pepper', qty: 0.5 },
      { itemId: 'tomatoes', qty: 1 },
      { itemId: 'cucumbers', qty: 1 },
    ],
  },
  ln_kofta_rice: {
    standard: [
      { itemId: 'lean_beef_mince', qty: 230 },
      { itemId: 'rice', qty: 200 },
      { itemId: 'okra_beans', qty: 150 },
      { itemId: 'tomatoes', qty: 1 },
      { itemId: 'cucumbers', qty: 1 },
    ],
    light: [
      { itemId: 'lean_beef_mince', qty: 150 },
      { itemId: 'rice', qty: 140 },
      { itemId: 'okra_beans', qty: 120 },
      { itemId: 'tomatoes', qty: 1 },
      { itemId: 'cucumbers', qty: 1 },
    ],
  },
  ln_bulti_sayadeya: {
    standard: [
      { itemId: 'bulti_fish', qty: 320 },
      { itemId: 'rice', qty: 200 },
      { itemId: 'greens', qty: 0.5 },
      { itemId: 'tomatoes', qty: 1 },
      { itemId: 'cucumbers', qty: 1 },
    ],
    light: [
      { itemId: 'bulti_fish', qty: 220 },
      { itemId: 'rice', qty: 140 },
      { itemId: 'greens', qty: 0.5 },
      { itemId: 'tomatoes', qty: 1 },
      { itemId: 'cucumbers', qty: 1 },
    ],
  },
  ln_beef_okra: {
    standard: [
      { itemId: 'lean_beef_cubes', qty: 200 },
      { itemId: 'okra_beans', qty: 200 },
      { itemId: 'rice', qty: 200 },
      { itemId: 'tomatoes', qty: 2 },
    ],
    light: [
      { itemId: 'lean_beef_cubes', qty: 140 },
      { itemId: 'okra_beans', qty: 150 },
      { itemId: 'rice', qty: 140 },
      { itemId: 'tomatoes', qty: 1.5 },
    ],
  },
  ln_chicken_potato: {
    standard: [
      { itemId: 'chicken_breast', qty: 250 },
      { itemId: 'potatoes', qty: 250 },
      { itemId: 'olive_oil', qty: 2 },
      { itemId: 'greens', qty: 0.5 },
      { itemId: 'cucumbers', qty: 1 },
    ],
    light: [
      { itemId: 'chicken_breast', qty: 165 },
      { itemId: 'potatoes', qty: 180 },
      { itemId: 'olive_oil', qty: 1.5 },
      { itemId: 'greens', qty: 0.5 },
      { itemId: 'cucumbers', qty: 1 },
    ],
  },
  sn_termis_hummus: {
    standard: [{ itemId: 'termis_hummus', qty: 215 }],
    light: [{ itemId: 'termis_hummus', qty: 150 }],
  },
  sn_yogurt_fruit: {
    standard: [
      { itemId: 'greek_yogurt', qty: 200 },
      { itemId: 'seasonal_fruit', qty: 1 },
      { itemId: 'nuts', qty: 15 },
    ],
    light: [
      { itemId: 'greek_yogurt', qty: 150 },
      { itemId: 'seasonal_fruit', qty: 1 },
      { itemId: 'nuts', qty: 10 },
    ],
  },
  sn_dates_milk: {
    standard: [
      { itemId: 'milk', qty: 250 },
      { itemId: 'dates', qty: 3 },
      { itemId: 'peanut_butter', qty: 15 },
    ],
    light: [
      { itemId: 'milk', qty: 200 },
      { itemId: 'dates', qty: 3 },
      { itemId: 'peanut_butter', qty: 10 },
    ],
  },
  sn_cottage_toast: {
    standard: [
      { itemId: 'brown_toast', qty: 2 },
      { itemId: 'qareesh', qty: 120 },
      { itemId: 'cucumbers', qty: 0.5 },
      { itemId: 'tomatoes', qty: 1 },
      { itemId: 'olive_oil', qty: 0.5 },
    ],
    light: [
      { itemId: 'brown_toast', qty: 1 },
      { itemId: 'qareesh', qty: 80 },
      { itemId: 'cucumbers', qty: 0.5 },
      { itemId: 'tomatoes', qty: 1 },
      { itemId: 'olive_oil', qty: 0.5 },
    ],
  },
  dn_tuna_salad: {
    standard: [
      { itemId: 'tuna_can', qty: 1 },
      { itemId: 'brown_toast', qty: 2 },
      { itemId: 'greens', qty: 0.5 },
      { itemId: 'tomatoes', qty: 1 },
      { itemId: 'cucumbers', qty: 1 },
      { itemId: 'olive_oil', qty: 1 },
    ],
    light: [
      { itemId: 'tuna_can', qty: 1 },
      { itemId: 'brown_toast', qty: 1 },
      { itemId: 'greens', qty: 0.5 },
      { itemId: 'tomatoes', qty: 1 },
      { itemId: 'cucumbers', qty: 1 },
      { itemId: 'olive_oil', qty: 0.5 },
    ],
  },
  dn_qareesh_eggs: {
    standard: [
      { itemId: 'qareesh', qty: 200 },
      { itemId: 'eggs', qty: 2 },
      { itemId: 'brown_toast', qty: 1 },
      { itemId: 'cucumbers', qty: 1 },
      { itemId: 'tomatoes', qty: 1 },
      { itemId: 'olive_oil', qty: 1 },
    ],
    light: [
      { itemId: 'qareesh', qty: 130 },
      { itemId: 'eggs', qty: 2 },
      { itemId: 'cucumbers', qty: 1 },
      { itemId: 'tomatoes', qty: 1 },
      { itemId: 'olive_oil', qty: 0.5 },
    ],
  },
  dn_chicken_salad: {
    standard: [
      { itemId: 'chicken_breast', qty: 180 },
      { itemId: 'greek_yogurt', qty: 40 },
      { itemId: 'brown_toast', qty: 1 },
      { itemId: 'greens', qty: 0.5 },
      { itemId: 'tomatoes', qty: 1 },
      { itemId: 'cucumbers', qty: 1 },
    ],
    light: [
      { itemId: 'chicken_breast', qty: 130 },
      { itemId: 'greek_yogurt', qty: 30 },
      { itemId: 'greens', qty: 0.5 },
      { itemId: 'tomatoes', qty: 1 },
      { itemId: 'cucumbers', qty: 1 },
    ],
  },
  dn_lentil_soup: {
    standard: [
      { itemId: 'yellow_lentils', qty: 80 },
      { itemId: 'eggs', qty: 2 },
      { itemId: 'baladi_bread', qty: 0.5 },
      { itemId: 'tomatoes', qty: 1 },
      { itemId: 'olive_oil', qty: 0.5 },
    ],
    light: [
      { itemId: 'yellow_lentils', qty: 55 },
      { itemId: 'eggs', qty: 1 },
      { itemId: 'baladi_bread', qty: 0.25 },
      { itemId: 'tomatoes', qty: 1 },
    ],
  },
  bf_omelette_veg: {
    standard: [
      { itemId: 'eggs', qty: 3 },
      { itemId: 'qareesh', qty: 140 },
      { itemId: 'baladi_bread', qty: 1 },
      { itemId: 'bell_pepper', qty: 0.5 },
      { itemId: 'tomatoes', qty: 1 },
      { itemId: 'olive_oil', qty: 1.5 },
    ],
    light: [
      { itemId: 'eggs', qty: 2 },
      { itemId: 'qareesh', qty: 90 },
      { itemId: 'baladi_bread', qty: 0.5 },
      { itemId: 'bell_pepper', qty: 0.5 },
      { itemId: 'tomatoes', qty: 1 },
      { itemId: 'olive_oil', qty: 1 },
    ],
  },
  bf_baked_taameya: {
    standard: [
      { itemId: 'taameya_mix', qty: 150 },
      { itemId: 'eggs', qty: 2 },
      { itemId: 'tahini', qty: 1.5 },
      { itemId: 'baladi_bread', qty: 1 },
      { itemId: 'greens', qty: 0.5 },
      { itemId: 'tomatoes', qty: 1 },
    ],
    light: [
      { itemId: 'taameya_mix', qty: 100 },
      { itemId: 'eggs', qty: 2 },
      { itemId: 'tahini', qty: 1 },
      { itemId: 'baladi_bread', qty: 0.5 },
      { itemId: 'greens', qty: 0.5 },
      { itemId: 'tomatoes', qty: 1 },
    ],
  },
  bf_oats_egg_pancake: {
    standard: [
      { itemId: 'oats', qty: 60 },
      { itemId: 'eggs', qty: 3 },
      { itemId: 'seasonal_fruit', qty: 1 },
      { itemId: 'greek_yogurt', qty: 150 },
      { itemId: 'nuts', qty: 15 },
    ],
    light: [
      { itemId: 'oats', qty: 40 },
      { itemId: 'eggs', qty: 2 },
      { itemId: 'seasonal_fruit', qty: 1 },
      { itemId: 'greek_yogurt', qty: 100 },
      { itemId: 'nuts', qty: 10 },
    ],
  },
  ln_alexandrian_liver: {
    standard: [
      { itemId: 'beef_liver', qty: 230 },
      { itemId: 'rice', qty: 200 },
      { itemId: 'bell_pepper', qty: 2 },
      { itemId: 'olive_oil', qty: 2 },
      { itemId: 'tomatoes', qty: 1 },
      { itemId: 'cucumbers', qty: 1 },
    ],
    light: [
      { itemId: 'beef_liver', qty: 155 },
      { itemId: 'rice', qty: 140 },
      { itemId: 'bell_pepper', qty: 1 },
      { itemId: 'olive_oil', qty: 1.5 },
      { itemId: 'tomatoes', qty: 1 },
      { itemId: 'cucumbers', qty: 1 },
    ],
  },
  ln_chicken_freekeh: {
    standard: [
      { itemId: 'chicken_breast', qty: 250 },
      { itemId: 'freekeh', qty: 90 },
      { itemId: 'olive_oil', qty: 2 },
      { itemId: 'tomatoes', qty: 1 },
      { itemId: 'cucumbers', qty: 1 },
      { itemId: 'greens', qty: 0.5 },
    ],
    light: [
      { itemId: 'chicken_breast', qty: 165 },
      { itemId: 'freekeh', qty: 60 },
      { itemId: 'olive_oil', qty: 1.5 },
      { itemId: 'tomatoes', qty: 1 },
      { itemId: 'cucumbers', qty: 1 },
      { itemId: 'greens', qty: 0.5 },
    ],
  },
  ln_mackerel_oven: {
    standard: [
      { itemId: 'mackerel_fish', qty: 260 },
      { itemId: 'potatoes', qty: 240 },
      { itemId: 'olive_oil', qty: 1 },
      { itemId: 'tomatoes', qty: 1 },
      { itemId: 'cucumbers', qty: 1 },
      { itemId: 'greens', qty: 0.5 },
    ],
    light: [
      { itemId: 'mackerel_fish', qty: 175 },
      { itemId: 'potatoes', qty: 165 },
      { itemId: 'olive_oil', qty: 0.5 },
      { itemId: 'tomatoes', qty: 1 },
      { itemId: 'cucumbers', qty: 1 },
      { itemId: 'greens', qty: 0.5 },
    ],
  },
  ln_stuffed_zucchini: {
    standard: [
      { itemId: 'lean_beef_mince', qty: 210 },
      { itemId: 'zucchini', qty: 250 },
      { itemId: 'rice', qty: 200 },
      { itemId: 'tomatoes', qty: 2 },
      { itemId: 'cucumbers', qty: 1 },
    ],
    light: [
      { itemId: 'lean_beef_mince', qty: 145 },
      { itemId: 'zucchini', qty: 200 },
      { itemId: 'rice', qty: 140 },
      { itemId: 'tomatoes', qty: 1.5 },
      { itemId: 'cucumbers', qty: 1 },
    ],
  },
  sn_sweet_potato_yogurt: {
    standard: [
      { itemId: 'sweet_potato', qty: 180 },
      { itemId: 'greek_yogurt', qty: 170 },
      { itemId: 'nuts', qty: 10 },
    ],
    light: [
      { itemId: 'sweet_potato', qty: 130 },
      { itemId: 'greek_yogurt', qty: 120 },
      { itemId: 'nuts', qty: 8 },
    ],
  },
  sn_protein_eggs_apple: {
    standard: [
      { itemId: 'eggs', qty: 2 },
      { itemId: 'seasonal_fruit', qty: 1 },
      { itemId: 'nuts', qty: 15 },
    ],
    light: [
      { itemId: 'eggs', qty: 1 },
      { itemId: 'seasonal_fruit', qty: 1 },
      { itemId: 'nuts', qty: 10 },
    ],
  },
  dn_baba_ghanoush_eggs: {
    standard: [
      { itemId: 'eggplant', qty: 200 },
      { itemId: 'tahini', qty: 1 },
      { itemId: 'greek_yogurt', qty: 40 },
      { itemId: 'eggs', qty: 2 },
      { itemId: 'qareesh', qty: 120 },
      { itemId: 'baladi_bread', qty: 0.5 },
    ],
    light: [
      { itemId: 'eggplant', qty: 150 },
      { itemId: 'tahini', qty: 0.5 },
      { itemId: 'greek_yogurt', qty: 35 },
      { itemId: 'eggs', qty: 2 },
      { itemId: 'qareesh', qty: 80 },
      { itemId: 'baladi_bread', qty: 0.25 },
    ],
  },
  dn_shish_wrap: {
    standard: [
      { itemId: 'chicken_breast', qty: 190 },
      { itemId: 'baladi_bread', qty: 1 },
      { itemId: 'greek_yogurt', qty: 80 },
      { itemId: 'cucumbers', qty: 1 },
      { itemId: 'greens', qty: 0.5 },
    ],
    light: [
      { itemId: 'chicken_breast', qty: 135 },
      { itemId: 'baladi_bread', qty: 0.75 },
      { itemId: 'greek_yogurt', qty: 60 },
      { itemId: 'cucumbers', qty: 1 },
      { itemId: 'greens', qty: 0.5 },
    ],
  },
  dn_kofta_salad: {
    standard: [
      { itemId: 'lean_beef_mince', qty: 190 },
      { itemId: 'tahini', qty: 1 },
      { itemId: 'greens', qty: 0.5 },
      { itemId: 'tomatoes', qty: 1 },
      { itemId: 'cucumbers', qty: 1 },
      { itemId: 'baladi_bread', qty: 0.25 },
    ],
    light: [
      { itemId: 'lean_beef_mince', qty: 135 },
      { itemId: 'tahini', qty: 0.5 },
      { itemId: 'greens', qty: 0.5 },
      { itemId: 'tomatoes', qty: 1 },
      { itemId: 'cucumbers', qty: 1 },
    ],
  },
};

export function formatQty(val) {
  const n = Number(val) || 0;
  if (Math.abs(n - Math.round(n)) < 0.01) return String(Math.round(n));
  return Number(n.toFixed(1)).toString();
}

export function getRecipeStockUsage(recipeId, planId) {
  const key = planId === 'doha_postpartum' || planId === 'light' ? 'light' : 'standard';
  const entry = RECIPE_STOCK_USAGE[recipeId];
  const rawList = entry?.[key] || entry?.standard || [];
  return rawList
    .map((u) => {
      const meta = PANTRY_MAP[u.itemId];
      if (!meta) return null;
      return {
        itemId: u.itemId,
        name: meta.name,
        unit: meta.unit,
        qty: u.qty,
        category: meta.category,
      };
    })
    .filter(Boolean);
}

/**
 * Resolves the exact list of household portion entries for a given familySize & linked householdMembers.
 * - Uses linked members' exact plans first (e.g. George standard + Doha light).
 * - If familySize > linked members (e.g. kids/extra family without accounts), adds extra portions cleanly.
 * - If familySize === 1, uses only the current user's planId.
 */
export function resolveFamilyPortionPlans(planId, familySize = 1, householdMembers = null) {
  const count = Math.max(1, Math.min(12, Math.round(Number(familySize) || 1)));
  if (count === 1) {
    return [{ name: 'حصتك', planId: planId || 'male_main' }];
  }

  const members = Array.isArray(householdMembers) ? householdMembers : [];
  if (members.length === 0) {
    return Array.from({ length: count }, (_, idx) => ({
      name: idx === 0 ? 'حصتك' : `فرد ${idx + 1}`,
      planId: planId || 'male_main',
    }));
  }

  // Keep current user's plan first if familySize < members.length
  const sorted = [...members].sort((a, b) => {
    const aMatch = (a.planId || 'male_main') === planId ? 0 : 1;
    const bMatch = (b.planId || 'male_main') === planId ? 0 : 1;
    return aMatch - bMatch;
  });

  const list = sorted.slice(0, count).map((m) => ({
    name: m.name || 'فرد',
    planId: m.planId || 'male_main',
  }));

  while (list.length < count) {
    list.push({
      name: `فرد ${list.length + 1}`,
      planId: 'light', // average family/additional member portion
    });
  }
  return list;
}

/**
 * Computes exact recipe ingredient quantities scaled for `familySize` household members,
 * including per-member breakdown when multiple household members have different plans.
 */
export function getScaledRecipeStockUsage(
  recipeId,
  planId,
  familySize = 1,
  householdMembers = null
) {
  const plans = resolveFamilyPortionPlans(planId, familySize, householdMembers);
  if (plans.length === 1) {
    return getRecipeStockUsage(recipeId, plans[0].planId).map((u) => ({
      ...u,
      breakdown: null,
    }));
  }

  const totals = {};
  const breakdowns = {};
  plans.forEach((member) => {
    const usage = getRecipeStockUsage(recipeId, member.planId);
    usage.forEach((u) => {
      totals[u.itemId] = Number(((totals[u.itemId] || 0) + u.qty).toFixed(2));
      if (!breakdowns[u.itemId]) breakdowns[u.itemId] = [];
      breakdowns[u.itemId].push({ name: member.name, qty: u.qty });
    });
  });

  return Object.entries(totals)
    .map(([itemId, qty]) => {
      const meta = PANTRY_MAP[itemId];
      if (!meta) return null;
      return {
        itemId,
        name: meta.name,
        unit: meta.unit,
        qty,
        category: meta.category,
        breakdown: breakdowns[itemId] || null,
      };
    })
    .filter(Boolean);
}

/**
 * Computes effective scaling multiplier relative to the current user's single portion
 * (e.g. George standard + Doha light ≈ 1.68x George's single portion; 3 solo standard = 3x).
 */
export function getFamilyScaleFactor(planId, familySize = 1, householdMembers = null) {
  const plans = resolveFamilyPortionPlans(planId, familySize, householdMembers);
  if (plans.length <= 1) return 1;
  const weightOf = (pid) => (pid === 'doha_postpartum' || pid === 'light' ? 0.68 : 1);
  const myWeight = weightOf(planId);
  const totalWeight = plans.reduce((sum, p) => sum + weightOf(p.planId), 0);
  return Number((totalWeight / myWeight).toFixed(2));
}

/**
 * Scales Arabic/Western numbers and common Egyptian fractions ("نص", "ربع", "¾") inside
 * recipe ingredient amount strings cleanly for family cooking!
 */
export function scaleArabicAmountText(amountText, multiplier = 1) {
  if (!amountText || Math.abs(multiplier - 1) < 0.01) return amountText;
  const toWestern = (s) =>
    String(s).replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));

  let str = toWestern(amountText);
  // Replace Arabic fraction words before units when standalone
  str = str.replace(/(^|\s)نص(?=\s)/g, '$10.5');
  str = str.replace(/(^|\s)ربع(?=\s)/g, '$10.25');
  str = str.replace(/¾/g, '0.75');

  const formatScaledNum = (n) => {
    const scaled = n * multiplier;
    if (scaled >= 50) return String(Math.round(scaled / 5) * 5);
    if (scaled >= 10) return String(Math.round(scaled));
    const roundedHalf = Math.round(scaled * 2) / 2;
    return Number.isInteger(roundedHalf) ? String(roundedHalf) : roundedHalf.toFixed(1);
  };

  let replaced = false;
  const out = str.replace(
    /(\d+(?:\.\d+)?)(?:\s*[–-]\s*(\d+(?:\.\d+)?))?(\s*[%٪°])?/g,
    (match, a, b, suffix) => {
      // Never scale percentages (e.g. "10% دهن") or oven temperatures (e.g. "190°")
      if (suffix) return match;
      replaced = true;
      const na = parseFloat(a);
      if (b !== undefined) {
        const nb = parseFloat(b);
        return `${formatScaledNum(na)}–${formatScaledNum(nb)}`;
      }
      return formatScaledNum(na);
    }
  );

  if (!replaced) {
    return `${amountText} (×${formatQty(multiplier)})`;
  }
  return out;
}

/**
 * Evaluates a recipe against current kitchen pantry stock for `familySize` members.
 * Returns { rows: [{ itemId, name, unit, qty, available, remaining, enough, breakdown }], missingCount, allEnough, hasAnyStock, familySize }
 */
export function evaluateRecipeStock(
  recipeId,
  planId,
  pantry = {},
  familySize = 1,
  householdMembers = null
) {
  const usage = getScaledRecipeStockUsage(recipeId, planId, familySize, householdMembers);
  const hasAnyStock = Object.values(pantry || {}).some((v) => Number(v) > 0);
  const rows = usage.map((u) => {
    const available = Math.max(0, Number(pantry?.[u.itemId] || 0));
    const remaining = Number((available - u.qty).toFixed(2));
    const enough = available >= u.qty;
    return {
      ...u,
      available,
      remaining,
      enough,
      shortage: enough ? 0 : Number((u.qty - available).toFixed(2)),
    };
  });
  const missingCount = rows.filter((r) => !r.enough).length;
  return {
    rows,
    missingCount,
    allEnough: missingCount === 0 && rows.length > 0,
    hasAnyStock,
    familySize: Math.max(1, Math.round(Number(familySize) || 1)),
  };
}

/**
 * Returns combined stock usage for a recipe across all members in a household.
 */
export function getCombinedFamilyUsage(recipeId, householdMembers = [], familySize = null, fallbackPlanId = 'male_main') {
  const effectiveCount = Math.max(
    1,
    Math.round(Number(familySize) || (Array.isArray(householdMembers) ? householdMembers.length : 1))
  );
  if (effectiveCount <= 1) return null;
  return getScaledRecipeStockUsage(recipeId, fallbackPlanId, effectiveCount, householdMembers);
}

/**
 * Aggregates all ingredients needed across a list of dateKeys' selected meals,
 * subtracting current kitchen stock to produce smart missing shopping quantities
 * scaled cleanly by `familySize` and linked `householdMembers`!
 */
export function calculateMissingForDates(
  dateKeys,
  dailyLogs,
  planId,
  pantry = {},
  householdMembers = null,
  sharedMealsByDate = null,
  familySize = 1
) {
  const needed = {};
  const effectiveCount = Math.max(
    1,
    Math.round(Number(familySize) || (Array.isArray(householdMembers) ? householdMembers.length : 1))
  );
  const plans = resolveFamilyPortionPlans(planId, effectiveCount, householdMembers);

  dateKeys.forEach((dk) => {
    const log = dailyLogs?.[dk];
    const selected = sharedMealsByDate?.[dk] || log?.mealsSelected || {};
    const deducted = log?.deductedSlots || {};
    Object.entries(selected).forEach(([slotId, recipeId]) => {
      if (deducted[slotId]) return;
      plans.forEach((member) => {
        const usage = getRecipeStockUsage(recipeId, member.planId);
        usage.forEach((u) => {
          needed[u.itemId] = Number(((needed[u.itemId] || 0) + u.qty).toFixed(2));
        });
      });
    });
  });

  const missing = {};
  Object.entries(needed).forEach(([itemId, reqQty]) => {
    const have = Math.max(0, Number(pantry?.[itemId] || 0));
    const diff = Number((reqQty - have).toFixed(2));
    if (diff > 0) {
      missing[itemId] = diff;
    }
  });
  return missing;
}

