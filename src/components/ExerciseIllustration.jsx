import React, { useEffect, useState } from 'react';

const CDN_BASE = 'https://cdn.jsdelivr.net/gh/RepDB/exercise-dataset@main/';

/**
 * Verified 512x512 WebP human exercise illustrations from RepDB (repdb.co).
 * Dynamic exercises alternate smoothly between start & peak poses; holds/stretches
 * show crisp anatomical posture frames.
 */
const EXERCISE_MEDIA = {
  'cat-cow': {
    frames: ['images/flat/cat-cow-main.webp', 'images/flat/cat-stretch-main.webp'],
    labels: ['البقرة (شهيق)', 'القطة (زفير)'],
  },
  'child-pose': {
    frames: ['images/flat/childs-pose-main.webp'],
    labels: ['وضع الإطالة (امشي بإيديك شمال)'],
  },
  'open-book': {
    frames: ['images/flat/supine-spinal-twist-main.webp'],
    labels: ['فتح الصدر ودوران منتصف الضهر'],
  },
  'wall-slide': {
    frames: ['images/flat/dumbbell-face-pull-start.webp', 'images/flat/dumbbell-face-pull-peak.webp'],
    labels: ['البداية', 'انزلاق وتثبيت لوح الكتف'],
  },
  'glute-bridge': {
    frames: ['images/flat/glute-bridge-start.webp', 'images/flat/glute-bridge-peak.webp'],
    labels: ['وضع البداية', 'ذروة الحركة (اعصر الجلوتس)'],
  },
  squat: {
    frames: ['images/flat/goblet-squat-start.webp', 'images/flat/goblet-squat-peak.webp'],
    labels: ['وضع البداية', 'نزول السكوات (صدر مرفوع)'],
  },
  rdl: {
    frames: ['images/flat/dumbbell-romanian-deadlift-start.webp', 'images/flat/dumbbell-romanian-deadlift-peak.webp'],
    labels: ['الوقوف', 'دفع الحوض لورا (ضهر مفرود)'],
  },
  'kb-deadlift': {
    frames: ['images/flat/kettlebell-deadlift-start.webp', 'images/flat/kettlebell-deadlift-peak.webp'],
    labels: ['الإعداد (الكيتل بين القدمين)', 'الوقوف وعصر الجلوتس'],
  },
  'split-squat': {
    frames: ['images/flat/dumbbell-split-squat-start.webp', 'images/flat/dumbbell-split-squat-peak.webp'],
    labels: ['وضع البداية', 'النزول (جذع مستقيم)'],
  },
  'reverse-lunge': {
    frames: ['images/flat/bodyweight-reverse-lunge-start.webp', 'images/flat/bodyweight-reverse-lunge-peak.webp'],
    labels: ['الوقوف', 'خطوة الطعن للخلف'],
  },
  row: {
    frames: ['images/flat/single-arm-db-row-start.webp', 'images/flat/single-arm-db-row-peak.webp'],
    labels: ['مد الذراع بتحكم', 'السحب ناحية الوسط'],
  },
  'dual-row': {
    frames: ['images/flat/bent-over-db-row-start.webp', 'images/flat/bent-over-db-row-peak.webp'],
    labels: ['ثبات الضهر المفرود', 'عصر لوحي الكتف'],
  },
  'prone-ytw': {
    frames: ['images/flat/superman-start.webp', 'images/flat/superman-peak.webp'],
    labels: ['الاستلقاء بهدوء', 'رفع خفيف ٥–٨ سم فقط'],
  },
  'hammer-curl': {
    frames: ['images/flat/hammer-curl-start.webp', 'images/flat/hammer-curl-peak.webp'],
    labels: ['قبضة محايدة', 'الرفع بثبات الكوع'],
  },
  'ext-rotation': {
    frames: [
      'images/flat/band-shoulder-external-rotation-start.webp',
      'images/flat/band-shoulder-external-rotation-peak.webp',
    ],
    labels: ['البداية (كوع ٩٠°)', 'الدوران الخارجي للكتف'],
  },
  'dead-bug': {
    frames: ['images/flat/dead-bug-start.webp', 'images/flat/dead-bug-peak.webp'],
    labels: ['أسفل الضهر لازق في الأرض', 'مد الذراع والرجل العكسية'],
  },
  crocodile: {
    frames: ['images/flat/sphinx-pose-main.webp'],
    labels: ['تنفس بطني عميق لفك الضهر'],
  },
  'bird-dog': {
    frames: ['images/flat/bird-dog-start.webp', 'images/flat/bird-dog-peak.webp'],
    labels: ['وضع الأربع (ضهر مستقيم)', 'مد عكسي وثبات ثانيتين'],
  },
  'side-plank': {
    frames: ['images/flat/side-plank-main.webp'],
    labels: ['ثبات البلانك الجانبي'],
  },
  'thread-needle': {
    frames: [
      'images/flat/thread-the-needle-flow-start.webp',
      'images/flat/thread-the-needle-flow-peak.webp',
    ],
    labels: ['فتح الصدر', 'إدخال الذراع تحت الجسم'],
  },
  wipers: {
    frames: [
      'images/flat/supine-windshield-wipers-start.webp',
      'images/flat/supine-windshield-wipers-peak.webp',
      'images/flat/doorway-chest-stretch-main.webp',
    ],
    labels: ['مسّاحات الزجاج — يمين', 'مسّاحات الزجاج — شمال', 'إطالة الصدر عند الباب'],
  },
  'floor-press': {
    frames: ['images/flat/dumbbell-floor-press-start.webp', 'images/flat/dumbbell-floor-press-peak.webp'],
    labels: ['الكوع لامس الأرض (حماية الكتف)', 'الدفع لأعلى بقبضة محايدة'],
  },
  'around-world': {
    frames: ['images/flat/kettlebell-halo-start.webp', 'images/flat/kettlebell-halo-peak.webp'],
    labels: ['تحكم وثبات الجذع', 'تدوير الكيتل بيل بسلاسة'],
  },
  'suitcase-carry': {
    frames: ['images/flat/suitcase-carry-main.webp'],
    labels: ['مشي بوزن في يد واحدة بدون ميلان'],
  },
  'farmer-carry': {
    frames: ['images/flat/dumbbell-farmers-walk-main.webp'],
    labels: ['مشي المزارع بوزنين وقامة مفرودة'],
  },
  'incline-pushup': {
    frames: ['images/flat/incline-push-ups-start.webp', 'images/flat/incline-push-ups-peak.webp'],
    labels: ['جسم مستقيم على سطح مرتفع', 'النزول بكوع ٤٥°'],
  },
  'rear-delt': {
    frames: ['images/flat/rear-delt-fly-start.webp', 'images/flat/rear-delt-fly-peak.webp'],
    labels: ['البداية بضهر مستقيم', 'فتح الذراعين للكتف الخلفي'],
  },
  kickback: {
    frames: [
      'images/flat/one-arm-kettlebell-tricep-kickback-start.webp',
      'images/flat/one-arm-kettlebell-tricep-kickback-peak.webp',
    ],
    labels: ['تثبيت الكوع بزاوية ٩٠°', 'فرد الذراع للخلف وعصر الترايسبس'],
  },
  plank: {
    frames: ['images/flat/plank-main.webp'],
    labels: ['ثبات البلانك على الساعدين'],
  },
  'emom-march': {
    frames: ['images/flat/high-knees-main.webp'],
    labels: ['مشي سريع برفع الركب بدون نطّ'],
  },
  walk: {
    frames: ['images/flat/walking-main.webp'],
    labels: ['مشي هادي ومريح بقامة مفرودة'],
  },
};

export default function ExerciseIllustration({
  type,
  compact = false,
  animated = false,
  paused = false,
}) {
  const media = EXERCISE_MEDIA[type] || EXERCISE_MEDIA.squat;
  const frames = media.frames;
  const hasMotion = frames.length > 1;
  const [frameIdx, setFrameIdx] = useState(0);

  useEffect(() => {
    setFrameIdx(0);
  }, [type]);

  // Smoothly cycle poses when animated & not paused
  useEffect(() => {
    if (!animated || paused || !hasMotion) return undefined;
    const interval = setInterval(() => {
      setFrameIdx((prev) => (prev + 1) % frames.length);
    }, 1350);
    return () => clearInterval(interval);
  }, [animated, paused, hasMotion, frames.length]);

  // Compact square thumbnail for collapsed exercise list rows
  if (compact) {
    const thumbSrc = `${CDN_BASE}${frames[frames.length > 1 ? 1 : 0]}`;
    return (
      <img
        src={thumbSrc}
        alt="صورة التمرين"
        loading="lazy"
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          borderRadius: 10,
          display: 'block',
        }}
      />
    );
  }

  // Full crisp 512px interactive demo stage with smooth crossfade between poses
  return (
    <div style={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
      <div className="q-media-frame">
        {frames.map((path, idx) => (
          <img
            key={path}
            src={`${CDN_BASE}${path}`}
            alt={media.labels[idx] || 'عرض حركة التمرين'}
            loading={idx === 0 ? 'eager' : 'lazy'}
            className={`q-media-img ${idx === frameIdx ? 'active' : ''}`}
          />
        ))}
      </div>

      {/* Clear Pose Step Indicator & Direct Frame Selector */}
      {hasMotion ? (
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', justifyContent: 'center' }}>
          {media.labels.map((lbl, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setFrameIdx(idx)}
              className={`q-pill ${idx === frameIdx ? 'q-pill-emerald' : 'q-pill-subtle'}`}
              style={{ transition: 'all 0.16s ease' }}
            >
              {idx + 1}. {lbl}
            </button>
          ))}
        </div>
      ) : (
        <span className="q-pill q-pill-subtle">{media.labels[0]}</span>
      )}
    </div>
  );
}
