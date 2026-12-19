import React, { createContext, useContext } from 'react';
import {
  USER_PROFILE as MALE_PROFILE,
  PHASES as MALE_PHASES,
  WARMUP_DRILLS as MALE_WARMUP,
  WORKOUT_DAYS as MALE_DAYS,
  EGYPTIAN_MEALS as MALE_MEALS,
  QUICK_EGYPTIAN_FOODS as SHARED_QUICK_FOODS,
  KITCHEN_SWAPS as SHARED_KITCHEN_SWAPS,
  MILESTONES as MALE_MILESTONES,
  EMERGENCY_BACK_ROUTINE as MALE_BACK,
  DAILY_COACH_TIPS as MALE_TIPS,
} from './planData';
import { EXERCISE_SCIENCE as MALE_SCIENCE } from './exerciseScience';
import {
  DOHA_USER_PROFILE,
  DOHA_PHASES,
  DOHA_WARMUP_DRILLS,
  DOHA_WORKOUT_DAYS,
  DOHA_EGYPTIAN_MEALS,
  DOHA_EMERGENCY_BACK_ROUTINE,
  DOHA_DAILY_COACH_TIPS,
  DOHA_EXERCISE_SCIENCE,
} from './dohaPlanData';

const DOHA_MILESTONES = [
  {
    month: 1,
    title: 'نهاية الشهر الأول',
    weightRange: '٨٢ – ٨٣.٥ كجم',
    targetWeight: 82.8,
    waistDelta: '-١ إلى -٢ سم',
    summary: 'تهدئة واضحة في وجع مكان حقنة الضهر، تفعيل البطن العميق بالتنفس، وتثبيت عادة التمرين ١٥ دقيقة يومياً.',
  },
  {
    month: 2,
    title: 'نهاية الشهر الثاني',
    weightRange: '٧٩.٥ – ٨١.٥ كجم',
    targetWeight: 80.5,
    waistDelta: '-٣ إلى -٤ سم',
    summary: 'ثبات أكبر في الحوض وقاع الحوض، وتحسّن ملحوظ في قوام الضهر والرقبة أثناء شيل البيبي.',
  },
  {
    month: 3,
    title: 'نهاية الشهر الثالث',
    weightRange: '٧٦.٥ – ٧٩ كجم',
    targetWeight: 77.8,
    waistDelta: '-٥ إلى -٦ سم',
    summary: 'بداية شد واضح في الدراعات والفخاد والجلوتس، والانتقال لـ ٣ مجموعات ودامبلز ٣–٥ كجم بأمان كامل.',
  },
  {
    month: 4,
    title: 'نهاية الشهر الرابع',
    weightRange: '٧٤ – ٧٦.٥ كجم',
    targetWeight: 75.2,
    waistDelta: '-٧ إلى -٩ سم',
    summary: 'فرق ملحوظ جداً في مقاس الهدوم، ضهر مرتاح، وتحمّل عالي في المهام اليومية.',
  },
  {
    month: 5,
    title: 'نهاية الشهر الخامس',
    weightRange: '٧١ – ٧٤ كجم',
    targetWeight: 72.5,
    waistDelta: '-٩ إلى -١١ سم',
    summary: 'نحت أوضح للخصر والبطن العميقة بدون أي ألم في الجرح، و٧,٥٠٠–٨,٥٠٠ خطوة يومياً بسهولة.',
  },
  {
    month: 6,
    title: 'نهاية الشهر السادس 🏆',
    weightRange: '٦٨ – ٧٣ كجم',
    targetWeight: 70.5,
    waistDelta: '-١١ إلى -١٤ سم',
    summary: 'جسم مشدود وصحي، تعافي كامل بعد القيصرية، وعادات أكل وحركة مستمرة مدى الحياة.',
  },
];

export const PLANS = {
  male_main: {
    id: 'male_main',
    label: 'خطة التأسيس وحرق الدهون (دامبلز + كيتل بيل)',
    shortLabel: 'خطة دامبلز وكيتل بيل',
    USER_PROFILE: {
      planId: 'male_main',
      displayName: 'البطل',
      sex: 'male',
      hasKettlebell: true,
      supportsBreastfeedingMode: false,
      breastfeedingExtraKcal: 0,
      joint1Label: 'الكتف الشمال',
      joint2Label: 'يمين الضهر',
      backFlowTitle: 'فكّ الضهر السريع (٥ دقايق)',
      ...MALE_PROFILE,
    },
    PHASES: MALE_PHASES,
    WARMUP_DRILLS: MALE_WARMUP,
    WORKOUT_DAYS: MALE_DAYS,
    EGYPTIAN_MEALS: MALE_MEALS,
    QUICK_EGYPTIAN_FOODS: SHARED_QUICK_FOODS,
    KITCHEN_SWAPS: SHARED_KITCHEN_SWAPS,
    MILESTONES: MALE_MILESTONES,
    EMERGENCY_BACK_ROUTINE: MALE_BACK,
    DAILY_COACH_TIPS: MALE_TIPS,
    EXERCISE_SCIENCE: MALE_SCIENCE,
  },
  doha_postpartum: {
    id: 'doha_postpartum',
    label: 'خطة ضحى — تعافي القيصرية وشد الجسم (٥ شهور بعد الولادة)',
    shortLabel: 'خطة ضحى (تعافي القيصرية)',
    USER_PROFILE: DOHA_USER_PROFILE,
    PHASES: DOHA_PHASES,
    WARMUP_DRILLS: DOHA_WARMUP_DRILLS,
    WORKOUT_DAYS: DOHA_WORKOUT_DAYS,
    EGYPTIAN_MEALS: DOHA_EGYPTIAN_MEALS,
    QUICK_EGYPTIAN_FOODS: SHARED_QUICK_FOODS,
    KITCHEN_SWAPS: SHARED_KITCHEN_SWAPS,
    MILESTONES: DOHA_MILESTONES,
    EMERGENCY_BACK_ROUTINE: DOHA_EMERGENCY_BACK_ROUTINE,
    DAILY_COACH_TIPS: DOHA_DAILY_COACH_TIPS,
    EXERCISE_SCIENCE: { ...MALE_SCIENCE, ...DOHA_EXERCISE_SCIENCE },
  },
};

export const PLAN_LIST = Object.values(PLANS).map((p) => ({
  id: p.id,
  label: p.label,
  shortLabel: p.shortLabel,
}));

export function getPlanById(planId) {
  return PLANS[planId] || PLANS.male_main;
}

const PlanContext = createContext(PLANS.male_main);

export function PlanProvider({ planId, children }) {
  const plan = getPlanById(planId);
  return <PlanContext.Provider value={plan}>{children}</PlanContext.Provider>;
}

export function usePlan() {
  return useContext(PlanContext);
}
