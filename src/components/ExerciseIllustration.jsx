import React, { useEffect, useState } from 'react';

const GIF_CDN = 'https://cdn.jsdelivr.net/gh/JahelCuadrado/ExerciseGymGifsDB@main/';
const REPDB_CDN = 'https://cdn.jsdelivr.net/gh/RepDB/exercise-dataset@main/';

/**
 * Full-motion animated human exercise GIFs from ExerciseGymGifsDB (jsDelivr CDN),
 * with crisp static WebP thumbnails for pause state and RepDB fallback where needed.
 */
const EXERCISE_GIFS = {
  // Warm-up & Mobility
  'cat-cow': {
    repdbFrames: ['images/flat/cat-cow-main.webp', 'images/flat/cat-stretch-main.webp'],
    caption: 'تحريك مرن للفقرات على اليدين والركبتين مع النفس',
  },
  'child-pose': {
    repdbFrames: ['images/flat/childs-pose-main.webp'],
    caption: 'وضع الطفل لإطالة أسفل الضهر وإرخاء الفقرات',
  },
  'open-book': {
    gif: 'glutes/bent-knee-lying-twist-male.gif',
    thumb: 'glutes/bent-knee-lying-twist-male.thumb.webp',
    caption: 'دوران لطيف لمنتصف الضهر وفتح الصدر',
  },
  'wall-slide': {
    gif: 'lats/one-arm-against-wall.gif',
    thumb: 'lats/one-arm-against-wall.thumb.webp',
    caption: 'فتح الكتف وتثبيت لوح الكتف على الحيطة بدون ألم',
  },
  'glute-bridge': {
    gif: 'glutes/pelvic-tilt-into-bridge.gif',
    thumb: 'glutes/pelvic-tilt-into-bridge.thumb.webp',
    caption: 'رفع الحوض وعصر الألوية (الجلوتس)',
  },

  // Day 1 — Lower Body
  squat: {
    gif: 'quads/dumbbell-goblet-squat.gif',
    thumb: 'quads/dumbbell-goblet-squat.thumb.webp',
    caption: 'السكوات الأمامي بظهر مفرود وكعب ثابت',
  },
  rdl: {
    gif: 'glutes/dumbbell-romanian-deadlift.gif',
    thumb: 'glutes/dumbbell-romanian-deadlift.thumb.webp',
    caption: 'دفع الحوض لورا بظهر مستقيم تماماً',
  },
  'split-squat': {
    gif: 'glutes/dumbbell-rear-lunge.gif',
    thumb: 'glutes/dumbbell-rear-lunge.thumb.webp',
    caption: 'نزول رأسي متوازن بدون ضغط على الركبة',
  },

  // Day 2 — Upper Pull & Shoulder Rehab
  row: {
    gif: 'upper-back/dumbbell-one-arm-bent-over-row.gif',
    thumb: 'upper-back/dumbbell-one-arm-bent-over-row.thumb.webp',
    caption: 'سحب الدامبل ناحية الوسط لحماية الكتف',
  },
  'prone-ytw': {
    repdbFrames: ['images/flat/superman-start.webp', 'images/flat/superman-peak.webp'],
    caption: 'رفع الذراعين على البطن لتقوية مثبّتات لوح الكتف',
  },
  'hammer-curl': {
    gif: 'biceps/dumbbell-hammer-curl.gif',
    thumb: 'biceps/dumbbell-hammer-curl.thumb.webp',
    caption: 'قبضة محايدة آمنة لوتر الكتف الشمال',
  },
  'ext-rotation': {
    gif: 'delts/dumbbell-lying-external-shoulder-rotation.gif',
    thumb: 'delts/dumbbell-lying-external-shoulder-rotation.thumb.webp',
    caption: 'دوران خارجي بوزن خفيف لتأهيل الكتف',
  },
  'dead-bug': {
    gif: 'abs/dead-bug.gif',
    thumb: 'abs/dead-bug.thumb.webp',
    caption: 'أسفل الضهر لازق في الأرض طول الحركة',
  },

  // Day 3 — Back Decompression & Core
  crocodile: {
    gif: 'spine/sphinx.gif',
    thumb: 'spine/sphinx.thumb.webp',
    caption: 'استرخاء وفكّ تشنج عضلات أسفل الضهر',
  },
  'bird-dog': {
    repdbFrames: [
      'images/flat/bird-dog-start.webp',
      'images/flat/bird-dog-peak.webp',
    ],
    caption: 'مد الذراع والرجل العكسية مع ثبات الحوض',
  },
  'side-plank': {
    gif: 'abs/bodyweight-incline-side-plank.gif',
    thumb: 'abs/bodyweight-incline-side-plank.thumb.webp',
    caption: 'تقوية عضلات الجنب لتوازن يمين وشمال الضهر',
  },
  'thread-needle': {
    repdbFrames: [
      'images/flat/thread-the-needle-flow-start.webp',
      'images/flat/thread-the-needle-flow-peak.webp',
    ],
    caption: 'تمرين الإبرة والخيط لفك وتفريغ شد منتصف الضهر',
  },
  wipers: {
    gif: 'glutes/bent-knee-lying-twist-male.gif',
    thumb: 'glutes/bent-knee-lying-twist-male.thumb.webp',
    caption: 'مسّاحات الزجاج ببطء لإرخاء أسفل الضهر',
  },

  // Day 4 — Full Body Kettlebell
  'kb-deadlift': {
    gif: 'glutes/dumbbell-deadlift.gif',
    thumb: 'glutes/dumbbell-deadlift.thumb.webp',
    caption: 'الرفعة الميتة بضهر مفرود وشد البطن',
  },
  'floor-press': {
    gif: 'pectorals/kettlebell-alternating-press-on-floor.gif',
    thumb: 'pectorals/kettlebell-alternating-press-on-floor.thumb.webp',
    caption: 'ضغط أرضي بزاوية كوع ٤٥° لحماية الكتف',
  },
  'around-world': {
    gif: 'abs/kettlebell-figure-8.gif',
    thumb: 'abs/kettlebell-figure-8.thumb.webp',
    caption: 'تحكم في الكيتل بيل وثبات الكور',
  },
  'suitcase-carry': {
    gif: 'quads/farmers-walk.gif',
    thumb: 'quads/farmers-walk.thumb.webp',
    caption: 'مشي بقامة مفرودة بدون ميلان',
  },

  // Day 5 — Upper Push & Core
  'incline-pushup': {
    gif: 'pectorals/incline-push-up.gif',
    thumb: 'pectorals/incline-push-up.thumb.webp',
    caption: 'ضغط مائل على سطح مرتفع بزاوية مريحة للكتف',
  },
  'dual-row': {
    gif: 'upper-back/dumbbell-one-arm-bent-over-row.gif',
    thumb: 'upper-back/dumbbell-one-arm-bent-over-row.thumb.webp',
    caption: 'تجديف مسنود وعصر لوحي الكتف بدون إجهاد لأسفل الضهر',
  },
  'rear-delt': {
    gif: 'delts/dumbbell-rear-lateral-raise.gif',
    thumb: 'delts/dumbbell-rear-lateral-raise.thumb.webp',
    caption: 'رفرفة خلفية بوزن خفيف لتوازن الكتف',
  },
  kickback: {
    gif: 'triceps/dumbbell-one-arm-kickback.gif',
    thumb: 'triceps/dumbbell-one-arm-kickback.thumb.webp',
    caption: 'تثبيت الكوع وفرد الترايسبس للخلف',
  },
  plank: {
    gif: 'abs/power-point-plank.gif',
    thumb: 'abs/power-point-plank.thumb.webp',
    caption: 'ثبات البلانك مع شد البطن والجلوتس',
  },

  'hip-flexor': {
    repdbFrames: [
      'images/flat/half-kneeling-hip-flexor-rock-start.webp',
      'images/flat/half-kneeling-hip-flexor-rock-peak.webp',
    ],
    caption: 'إطالة مقدمة الحوض على ركبة واحدة لفك شد أسفل الضهر',
  },

  // Day 6 & Day 7 — Conditioning & Recovery
  'reverse-lunge': {
    gif: 'glutes/dumbbell-rear-lunge.gif',
    thumb: 'glutes/dumbbell-rear-lunge.thumb.webp',
    caption: 'خطوة طعن للخلف آمنة ومريحة على الركبة',
  },
  'emom-march': {
    gif: 'cardio/high-knee-against-wall.gif',
    thumb: 'cardio/high-knee-against-wall.thumb.webp',
    caption: 'رفع نبض القلب بدون أي نطّ',
  },
  'farmer-carry': {
    gif: 'quads/farmers-walk.gif',
    thumb: 'quads/farmers-walk.thumb.webp',
    caption: 'مشي المزارع بوزنين وقامة مستقيمة',
  },
  walk: {
    repdbFrames: ['images/flat/walking-main.webp'],
    caption: 'مشي هادي ومستمر لتنشيط الدورة الدموية وحرق الدهون',
  },

  // Postpartum & Toning Additions
  'pelvic-tilt': {
    gif: 'abs/pelvic-tilt.gif',
    thumb: 'abs/pelvic-tilt.thumb.webp',
    caption: 'إمالة الحوض اللطيفة لتفعيل البطن العميق وإرخاء مكان حقنة الضهر',
  },
  'bridge-march': {
    gif: 'glutes/glute-bridge-march.gif',
    thumb: 'glutes/glute-bridge-march.thumb.webp',
    caption: 'رفع الحوض مع تبديل الرجلين ببطء وثبات بدون ضغط على القيصرية',
  },
  'wall-pushup': {
    gif: 'pectorals/push-up-wall.gif',
    thumb: 'pectorals/push-up-wall.thumb.webp',
    caption: 'ضغط واقف على الحيطة لشد الصدر والدراعات بأمان كامل للبطن',
  },
  'lateral-raise': {
    gif: 'delts/dumbbell-lateral-raise.gif',
    thumb: 'delts/dumbbell-lateral-raise.thumb.webp',
    caption: 'رفرفة جانبية خفيفة لشد الكتفين والدراعات',
  },
};

export default function ExerciseIllustration({
  type,
  compact = false,
  animated = true,
  paused = false,
}) {
  const item = EXERCISE_GIFS[type] || EXERCISE_GIFS.squat;
  const [repIdx, setRepIdx] = useState(0);

  // Fallback pose loop for the single RepDB-sourced bird-dog item
  useEffect(() => {
    if (!item.repdbFrames || paused || !animated) return undefined;
    const t = setInterval(() => {
      setRepIdx((p) => (p + 1) % item.repdbFrames.length);
    }, 1100);
    return () => clearInterval(t);
  }, [item, paused, animated]);

  const src = item.repdbFrames
    ? `${REPDB_CDN}${item.repdbFrames[paused ? 1 : repIdx]}`
    : `${GIF_CDN}${paused || !animated ? item.thumb : item.gif}`;

  // Live animated preview thumbnail inside EVERY exercise row
  if (compact) {
    return (
      <img
        src={src}
        alt={item.caption}
        loading="lazy"
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          display: 'block',
          background: '#ffffff',
        }}
      />
    );
  }

  // Full crisp continuously animated GIF player inside expanded exercise guide
  return (
    <div style={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
      <div className="q-media-frame">
        <img
          src={src}
          alt={item.caption}
          loading="eager"
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'contain',
            display: 'block',
            background: '#ffffff',
          }}
        />
      </div>
      <span className="q-pill q-pill-subtle">{item.caption}</span>
    </div>
  );
}
