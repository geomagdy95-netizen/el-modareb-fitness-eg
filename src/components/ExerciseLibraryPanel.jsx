import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Clock,
  Lock,
  Pause,
  Play,
  Search,
  Sparkles,
} from 'lucide-react';
import {
  getLibraryForPlan,
  LIBRARY_CATEGORIES,
  LIBRARY_STAGES,
} from '../data/exerciseLibrary';
import ExerciseIllustration from './ExerciseIllustration';

function LibraryExerciseRow({ ex, isOpen, onToggle, onStartTimer, isUnlocked }) {
  const [paused, setPaused] = useState(false);

  return (
    <article className={`q-ex-item ${isOpen ? 'open' : ''}`}>
      <button
        type="button"
        className="q-ex-trigger"
        aria-expanded={isOpen}
        onClick={onToggle}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 11, flex: 1, minWidth: 0 }}>
          <div className="q-ex-thumb" aria-hidden="true">
            <ExerciseIllustration type={ex.illustration} compact />
          </div>
          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
              <span style={{ fontWeight: 700, fontSize: '0.91rem' }}>
                {ex.order}. {ex.nameAr}
              </span>
            </div>
            <div className="q-quiet" style={{ marginTop: 2 }}>
              {ex.prescription}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
          {!isUnlocked && (
            <span className="q-pill q-pill-subtle" style={{ fontSize: '0.68rem', padding: '2px 7px' }}>
              مستقبلي
            </span>
          )}
          <span style={{ color: 'var(--quiet)' }}>
            {isOpen ? <ChevronUp size={17} /> : <ChevronDown size={17} />}
          </span>
        </div>
      </button>

      {isOpen && (
        <div className="q-ex-body" style={{ paddingTop: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
            <span className="en-sub">{ex.nameEn}</span>
            <div style={{ display: 'flex', gap: 6 }}>
              {(ex.durationSec || ex.restSec) && (
                <button
                  type="button"
                  className="q-btn q-btn-subtle q-btn-sm"
                  onClick={() =>
                    onStartTimer(
                      ex.durationSec || ex.restSec,
                      ex.durationSec ? `ثبات ${ex.nameAr}` : `راحة ${ex.nameAr}`
                    )
                  }
                >
                  <Clock size={13} /> {ex.durationSec ? `${ex.durationSec} ث` : `راحة ${ex.restSec} ث`}
                </button>
              )}
              <button
                type="button"
                className="q-btn q-btn-subtle q-btn-sm"
                onClick={() => setPaused((p) => !p)}
              >
                {paused ? <Play size={12} /> : <Pause size={12} />}
                <span>{paused ? 'تشغيل' : 'إيقاف'}</span>
              </button>
            </div>
          </div>

          <div className="q-anim-stage">
            <ExerciseIllustration type={ex.illustration} animated paused={paused} />
            {ex.tempo && (
              <div className="q-quiet" style={{ textAlign: 'center', fontWeight: 600 }}>
                الإيقاع: <span style={{ color: 'var(--ink)' }}>{ex.tempo}</span>
              </div>
            )}
          </div>

          {/* Clinical Rationale for User's Condition */}
          <div className="q-note-line">
            <strong>ليه التمرين ده لحالتك؟ </strong>
            {ex.whyForYou}
          </div>

          {/* Target Muscles */}
          <div style={{ fontSize: '0.82rem', color: 'var(--muted)' }}>
            <strong style={{ color: 'var(--ink)' }}>العضلات المستهدفة: </strong>
            {ex.muscles}
          </div>

          {/* Progression Chain (Prev -> Current -> Next) */}
          {(ex.progression?.prev || ex.progression?.next) && (
            <div
              style={{
                padding: '9px 11px',
                borderRadius: 12,
                background: 'var(--bg)',
                border: '1px solid var(--hairline)',
                fontSize: '0.78rem',
                display: 'flex',
                flexDirection: 'column',
                gap: 4,
              }}
            >
              <span style={{ fontWeight: 700, color: 'var(--emerald)', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <Sparkles size={13} /> مسار التدرّج العلمي:
              </span>
              {ex.progression.prev && (
                <div className="q-quiet">
                  قبل ده: <strong style={{ color: 'var(--ink)' }}>{ex.progression.prev}</strong>
                </div>
              )}
              {ex.progression.next && (
                <div className="q-quiet" style={{ display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap' }}>
                  <span>الترقية الجاية:</span>
                  <ArrowLeft size={12} color="var(--emerald)" />
                  <strong style={{ color: 'var(--ink)' }}>{ex.progression.next}</strong>
                </div>
              )}
            </div>
          )}

          {/* Execution Steps */}
          <ol className="q-steps" style={{ margin: 0 }}>
            {ex.steps.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ol>

          {/* Common Mistake Warning */}
          {ex.mistake && (
            <div className="q-note-warn">
              <strong>تجنّب الغلطة دي: </strong>
              {ex.mistake}
            </div>
          )}
        </div>
      )}
    </article>
  );
}

export default function ExerciseLibraryPanel({
  planId,
  currentWeek = 1,
  onStartTimer,
}) {
  const [selectedStage, setSelectedStage] = useState('all'); // 'all' | 1 | 2 | 3 | 4
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [query, setQuery] = useState('');
  const [openId, setOpenId] = useState(null);

  const allExercises = useMemo(() => getLibraryForPlan(planId), [planId]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allExercises.filter((ex) => {
      if (selectedStage !== 'all' && ex.stage !== selectedStage) return false;
      if (selectedCategory !== 'all' && ex.category !== selectedCategory) return false;
      if (q) {
        const hay = `${ex.nameAr} ${ex.nameEn} ${ex.muscles} ${ex.whyForYou}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [allExercises, selectedStage, selectedCategory, query]);

  const groupedByStage = useMemo(() => {
    return LIBRARY_STAGES.map((stage) => ({
      stage,
      items: filtered.filter((ex) => ex.stage === stage.id),
    })).filter((g) => g.items.length > 0);
  }, [filtered]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* Scientific Roadmap Header Card */}
      <section className="q-card q-card-tight" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div>
          <p className="q-quiet">
            أسبوعك الحالي: <strong className="num">{currentWeek}</strong> · إجمالي{' '}
            <strong className="num">{allExercises.length}</strong> تمرين متحرك
          </p>
          <h1 className="q-page-title" style={{ marginTop: 2 }}>
            مكتبة التمارين المرتّبة علمياً
          </h1>
          <p className="q-quiet" style={{ marginTop: 4, lineHeight: 1.6 }}>
            {planId === 'doha_postpartum'
              ? 'مفلترة ومرتبة بأمان ١٠٠% لتعافي ما بعد القيصرية وتهدئة وجع حقنة الظهر وشد الجسم بالتدريج (بدون أي كرانش أو نطّ أو بلانك أمامي تقيل).'
              : 'مترتبة بالتدريج من وضعك الحالي (فكّ شد يمين الضهر + تقوية البطن اليمين + حماية الكتف الشمال) لحد التمارين المتقدمة لما جسمك وكتفك يجهزوا.'}
          </p>
        </div>

        {/* Search Input */}
        <div style={{ position: 'relative' }}>
          <Search
            size={15}
            style={{
              position: 'absolute',
              right: 12,
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--quiet)',
              pointerEvents: 'none',
            }}
          />
          <input
            type="text"
            className="q-input"
            style={{ paddingRight: 36 }}
            placeholder="ابحث بالاسم أو العضلة (مثلاً: كتف، بطن، كيتل بيل)..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        {/* Stage Filter Pills */}
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <button
            type="button"
            className={`q-pill ${selectedStage === 'all' ? 'q-pill-emerald' : 'q-pill-subtle'}`}
            onClick={() => setSelectedStage('all')}
          >
            كل المراحل ({allExercises.length})
          </button>
          {LIBRARY_STAGES.map((st) => {
            const cnt = allExercises.filter((e) => e.stage === st.id).length;
            if (cnt === 0) return null;
            return (
              <button
                key={st.id}
                type="button"
                className={`q-pill ${selectedStage === st.id ? 'q-pill-emerald' : 'q-pill-subtle'}`}
                onClick={() => setSelectedStage(st.id)}
              >
                م{st.id} ({cnt})
              </button>
            );
          })}
        </div>

        {/* Muscle / Clinical Goal Filter Pills */}
        <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
          {LIBRARY_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              className={`q-pill ${selectedCategory === cat.id ? 'q-pill-emerald' : 'q-pill-subtle'}`}
              style={{ fontSize: '0.73rem' }}
              onClick={() => setSelectedCategory(cat.id)}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </section>

      {/* Stage-by-Stage Ordered List */}
      {groupedByStage.length === 0 ? (
        <section className="q-card" style={{ textAlign: 'center', padding: 28 }}>
          <p className="q-quiet">مفيش تمارين مطابقة للبحث ده — جرّب تمسح الفلتر.</p>
        </section>
      ) : (
        groupedByStage.map(({ stage, items }) => {
          const isUnlocked = currentWeek >= stage.minWeek;
          return (
            <section key={stage.id} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div className="q-card q-card-tight" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                  <span className={`q-pill ${isUnlocked ? 'q-pill-emerald' : 'q-pill-amber'}`}>
                    {isUnlocked ? 'متاح الآن ✓' : <><Lock size={11} /> مرحلة مستقبلية</>} · {stage.badge}
                  </span>
                  <span className="q-quiet num">{items.length} تمرين</span>
                </div>
                <h2 className="q-section-title" style={{ marginTop: 2 }}>
                  {stage.title}
                </h2>
                <p className="q-quiet" style={{ lineHeight: 1.55 }}>
                  {stage.subtitle}
                </p>
                <div
                  className="q-note-line"
                  style={{ marginTop: 2, fontSize: '0.77rem', paddingBlock: 6 }}
                >
                  {stage.unlockCriteria}
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {items.map((ex) => (
                  <LibraryExerciseRow
                    key={ex.id}
                    ex={ex}
                    isUnlocked={isUnlocked}
                    isOpen={openId === ex.id}
                    onToggle={() => setOpenId((prev) => (prev === ex.id ? null : ex.id))}
                    onStartTimer={onStartTimer}
                  />
                ))}
              </div>
            </section>
          );
        })
      )}
    </div>
  );
}
