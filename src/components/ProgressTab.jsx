import React, { useEffect, useState } from 'react';
import { Bluetooth, ChevronDown, ChevronUp, Plus, Trash2, X } from 'lucide-react';
import { usePlan } from '../data/plansRegistry';
import {
  getExerciseLastSession,
  getLatestWeightStats,
  getTodayKey,
} from '../utils/storage';

function MinimalMetricChart({ entries, profile, metric = 'weightKg' }) {
  const width = 600;
  const height = 190;
  const padL = 42;
  const padR = 16;
  const padT = 18;
  const padB = 30;

  const isWeight = metric === 'weightKg';
  const isWaist = metric === 'waistCm';
  const unit = isWeight ? 'كجم' : isWaist ? 'سم' : '%';
  const label = isWeight ? 'منحنى تقدم الوزن' : isWaist ? 'منحنى مقاس الوسط' : 'منحنى نسبة الدهون';

  const points = (entries || [])
    .filter((e) => typeof e[metric] === 'number' && !Number.isNaN(e[metric]))
    .sort((a, b) => a.date.localeCompare(b.date));

  if (points.length === 0) {
    return (
      <div
        style={{
          padding: '28px 14px',
          textAlign: 'center',
          borderRadius: 14,
          background: 'var(--bg)',
          border: '1px dashed var(--hairline-strong)',
        }}
      >
        <p className="q-quiet">
          {isWaist
            ? 'لسه مفيش قياسات وسط متسجّلة — اضغط "سجّل قياس" أو اربط ميزانك الذكي.'
            : 'لسه مفيش قياسات نسبة دهون متسجّلة — اربط الميزان الذكي أو سجّلها يدوياً.'}
        </p>
      </div>
    );
  }

  const values = points.map((e) => e[metric]);
  const rawMin = isWeight ? Math.min(profile.targetWeightMin - 2, ...values) : Math.min(...values);
  const rawMax = isWeight ? Math.max(profile.startWeightKg + 2, ...values) : Math.max(...values);
  const padVal = isWeight ? 2 : Math.max(2, (rawMax - rawMin) * 0.2 || 3);
  const minV = rawMin - padVal;
  const maxV = rawMax + padVal;

  const mapX = (i) => {
    if (points.length <= 1) return padL + (width - padL - padR) / 2;
    return padL + (i / (points.length - 1)) * (width - padL - padR);
  };
  const mapY = (v) => padT + ((maxV - v) / Math.max(0.1, maxV - minV)) * (height - padT - padB);

  const pathD = points
    .map((e, i) => `${i === 0 ? 'M' : 'L'} ${mapX(i).toFixed(1)} ${mapY(e[metric]).toFixed(1)}`)
    .join(' ');

  const ticks = Array.from({ length: 4 }, (_, i) =>
    Number((maxV - ((maxV - minV) * i) / 3).toFixed(1))
  );

  const targetTopY = isWeight ? mapY(profile.targetWeightMax) : 0;
  const targetBottomY = isWeight ? mapY(profile.targetWeightMin) : 0;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      style={{ width: '100%', height: 'auto', display: 'block' }}
      role="img"
      aria-label={label}
    >
      {isWeight && (
        <>
          <rect
            x={padL}
            y={targetTopY}
            width={width - padL - padR}
            height={Math.max(18, targetBottomY - targetTopY)}
            fill="var(--emerald)"
            opacity="0.12"
            rx="6"
          />
          <text
            x={(padL + (width - padR)) / 2}
            y={targetTopY + 13}
            textAnchor="middle"
            fontSize="10"
            fill="var(--emerald)"
            fontWeight="600"
          >
            هدف ٦ شهور ({profile.targetWeightMin}–{profile.targetWeightMax} كجم)
          </text>
        </>
      )}

      {ticks.map((val, idx) => {
        const y = mapY(val);
        return (
          <g key={`${val}-${idx}`}>
            <line x1={padL} y1={y} x2={width - padR} y2={y} stroke="var(--hairline)" strokeDasharray="3 3" />
            <text x={padL - 8} y={y + 4} textAnchor="end" fontSize="10" fill="var(--quiet)" fontWeight="600">
              {val}
            </text>
          </g>
        );
      })}

      {points.length > 1 && (
        <path d={pathD} fill="none" stroke="var(--emerald)" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
      )}

      {points.map((e, i) => {
        const cx = mapX(i);
        const cy = mapY(e[metric]);
        return (
          <g key={e.id || i}>
            <circle cx={cx} cy={cy} r="5" fill="var(--surface)" stroke="var(--emerald)" strokeWidth="2.8" />
            <text x={cx} y={cy - 10} textAnchor="middle" fontSize="10" fill="var(--ink)" fontWeight="700">
              {e[metric]}{metric === 'bodyFatPct' ? '%' : ''}
            </text>
            {(i === 0 || i === points.length - 1 || points.length <= 6) && (
              <text x={cx} y={height - 8} textAnchor="middle" fontSize="9.5" fill="var(--quiet)">
                {e.date.slice(5)}
              </text>
            )}
          </g>
        );
      })}
      <text x={width - padR} y={12} textAnchor="end" fontSize="9.5" fill="var(--quiet)">
        ({unit})
      </text>
    </svg>
  );
}

export default function ProgressTab({
  state,
  onAddBodyEntry,
  onDeleteBodyEntry,
  onOpenSettings,
  onOpenDevices,
  onShowToast,
}) {
  const { MILESTONES, USER_PROFILE, WORKOUT_DAYS } = usePlan();
  const weightStats = getLatestWeightStats(state.bodyEntries, USER_PROFILE.startWeightKg);
  const [subTab, setSubTab] = useState('milestones');
  const [chartMetric, setChartMetric] = useState('weightKg'); // 'weightKg' | 'waistCm' | 'bodyFatPct'
  const [modalOpen, setModalOpen] = useState(false);
  const [calcOpen, setCalcOpen] = useState(false);

  const [date, setDate] = useState(getTodayKey());
  const [weightKg, setWeightKg] = useState(String(weightStats.current));
  const [bodyFatPct, setBodyFatPct] = useState('');
  const [muscleMassKg, setMuscleMassKg] = useState('');
  const [waistCm, setWaistCm] = useState('');
  const [shoulderPain, setShoulderPain] = useState('2');
  const [backTightness, setBackTightness] = useState('3');
  const [energy, setEnergy] = useState('4');
  const [notes, setNotes] = useState('');

  const [twoWeekLoss, setTwoWeekLoss] = useState(() =>
    weightStats.deltaFromStart < 0 ? Math.abs(weightStats.deltaFromStart).toFixed(1) : '1.0'
  );
  const [waistChanged, setWaistChanged] = useState('yes');

  useEffect(() => {
    if (!modalOpen) return undefined;
    setDate(getTodayKey());
    setWeightKg(String(weightStats.current));
    const onKey = (e) => {
      if (e.key === 'Escape') setModalOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [modalOpen, weightStats.current]);

  const targetCalories =
    USER_PROFILE.dailyCalories +
    (USER_PROFILE.supportsBreastfeedingMode && state.breastfeedingMode
      ? USER_PROFILE.breastfeedingExtraKcal || 350
      : 0);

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

  const calorieAdvice = getCalorieAdvice();

  const benchmarks = WORKOUT_DAYS.flatMap((d) => d.exercises).filter((e) => e.benchmark);

  const getLatestField = (field) => {
    const valid = [...state.bodyEntries]
      .filter((e) => e[field] !== null && e[field] !== undefined && e[field] !== '')
      .sort((a, b) => a.date.localeCompare(b.date));
    return valid.length > 0 ? valid[valid.length - 1][field] : null;
  };

  const latestWaistVal = getLatestField('waistCm');
  const latestFatVal = getLatestField('bodyFatPct');
  const latestMuscleVal = getLatestField('muscleMassKg');

  const handleSubmit = (ev) => {
    ev.preventDefault();
    const w = parseFloat(weightKg);
    if (Number.isNaN(w) || w < 35 || w > 250) {
      onShowToast('اكتب وزن صحيح بالكيلو');
      return;
    }
    onAddBodyEntry({
      id: `entry-${Date.now()}`,
      date,
      weightKg: Number(w.toFixed(1)),
      bodyFatPct: bodyFatPct ? Number(parseFloat(bodyFatPct).toFixed(1)) : null,
      muscleMassKg: muscleMassKg ? Number(parseFloat(muscleMassKg).toFixed(1)) : null,
      waistCm: waistCm ? Number(parseFloat(waistCm).toFixed(1)) : null,
      shoulderPain: Number(shoulderPain),
      backTightness: Number(backTightness),
      energy: Number(energy),
      notes: notes.trim(),
    });
    setBodyFatPct('');
    setMuscleMassKg('');
    setWaistCm('');
    setNotes('');
    setModalOpen(false);
    onShowToast('تم حفظ قياساتك ✓');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Weight Hero + Smart Scale Body Composition + Multi-Metric Chart */}
      <section className="q-card">
        <div className="q-section-head" style={{ marginBottom: 14, flexWrap: 'wrap', gap: 10 }}>
          <div>
            <p className="q-quiet">متوسط آخر ٧ قياسات</p>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
              <span className="num" style={{ fontSize: '2rem', fontWeight: 700, lineHeight: 1.15 }}>
                {weightStats.weeklyAvg}
              </span>
              <span className="q-quiet">كجم</span>
              {weightStats.deltaFromStart !== 0 && (
                <span className="q-pill q-pill-emerald num">
                  {weightStats.deltaFromStart > 0 ? '+' : ''}
                  {weightStats.deltaFromStart} كجم
                </span>
              )}
            </div>
            <div className="q-comp-strip">
              {latestFatVal !== null && (
                <span className="q-comp-chip num">
                  الدهون: <strong>{latestFatVal}%</strong>
                </span>
              )}
              {latestMuscleVal !== null && (
                <span className="q-comp-chip num">
                  العضلات: <strong>{latestMuscleVal} كجم</strong>
                </span>
              )}
              <span className="q-comp-chip num">
                الوسط: <strong>{latestWaistVal ? `${latestWaistVal} سم` : '—'}</strong>
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {onOpenDevices && (
              <button type="button" className="q-btn q-btn-subtle q-btn-sm" onClick={onOpenDevices}>
                <Bluetooth size={14} /> الميزان والساعة
              </button>
            )}
            <button type="button" className="q-btn q-btn-primary q-btn-sm" onClick={() => setModalOpen(true)}>
              <Plus size={15} /> سجّل قياس
            </button>
          </div>
        </div>

        {/* Chart Metric Switcher (Weight / Waist / Body Fat %) */}
        <div style={{ display: 'flex', gap: 6, marginBottom: 10, flexWrap: 'wrap' }}>
          {[
            { id: 'weightKg', label: 'الوزن (كجم)' },
            { id: 'waistCm', label: 'الوسط (سم)' },
            { id: 'bodyFatPct', label: 'الدهون (%)' },
          ].map((m) => (
            <button
              key={m.id}
              type="button"
              className={`q-pill ${chartMetric === m.id ? 'q-pill-emerald' : 'q-pill-subtle'}`}
              onClick={() => setChartMetric(m.id)}
            >
              {m.label}
            </button>
          ))}
        </div>

        <MinimalMetricChart entries={state.bodyEntries} profile={USER_PROFILE} metric={chartMetric} />
      </section>

      {/* Clean 2-Segment Switcher */}
      <div className="q-segmented">
        <button
          type="button"
          className={`q-seg-btn ${subTab === 'milestones' ? 'active' : ''}`}
          onClick={() => setSubTab('milestones')}
        >
          القوة والمحطات
        </button>
        <button
          type="button"
          className={`q-seg-btn ${subTab === 'history' ? 'active' : ''}`}
          onClick={() => setSubTab('history')}
        >
          السجل والنسخ
        </button>
      </div>

      {/* Milestones & Strength */}
      {subTab === 'milestones' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <section className="q-card">
            <h2 className="q-section-title" style={{ marginBottom: 12 }}>
              أرقامك القياسية في القوة
            </h2>
            <div className="q-list">
              {benchmarks.map((ex) => {
                const last = getExerciseLastSession(state.exerciseHistory, ex.id);
                const maxW = last ? Math.max(...last.sets.map((s) => Number(s.weight) || 0)) : null;
                return (
                  <div key={ex.id} className="q-list-row">
                    <div>
                      <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{ex.nameAr}</div>
                      <div className="q-quiet">{last ? `آخر مرة: ${last.date}` : 'لسه متسجّلش'}</div>
                    </div>
                    <strong className="num" style={{ color: last ? 'var(--emerald)' : 'var(--quiet)' }}>
                      {last ? (maxW ? `${maxW} كجم` : 'وزن جسم') : '—'}
                    </strong>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="q-card">
            <h2 className="q-section-title" style={{ marginBottom: 12 }}>
              محطات الـ ٦ شهور
            </h2>
            <div className="q-list">
              {MILESTONES.map((m) => {
                const reached =
                  state.currentWeek >= m.month * 4 || weightStats.weeklyAvg <= m.targetWeight;
                return (
                  <div key={m.month} className="q-list-row" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 4 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                      <strong style={{ fontSize: '0.9rem' }}>{m.title}</strong>
                      <span className={`q-pill ${reached ? 'q-pill-emerald' : 'q-pill-subtle'}`}>
                        {m.weightRange}
                      </span>
                    </div>
                    <p className="q-quiet">{m.summary}</p>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="q-disclosure-card">
            <button
              type="button"
              className="q-disclosure-head"
              aria-expanded={calcOpen}
              onClick={() => setCalcOpen((v) => !v)}
            >
              <div>
                <h2 className="q-section-title">حاسبة تعديل السعرات</h2>
                <p className="q-quiet">مراجعة كل أسبوعين — تكمل على {targetCalories} سعر ولا تعدّل؟</p>
              </div>
              <span style={{ color: 'var(--quiet)' }}>
                {calcOpen ? <ChevronUp size={17} /> : <ChevronDown size={17} />}
              </span>
            </button>

            {calcOpen && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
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
                  <span className={`q-pill ${calorieAdvice.pill}`} style={{ alignSelf: 'flex-start' }}>
                    {calorieAdvice.title}
                  </span>
                  <p style={{ margin: 0, fontSize: '0.86rem' }}>{calorieAdvice.body}</p>
                </div>
              </div>
            )}
          </section>
        </div>
      )}

      {/* History & Backup */}
      {subTab === 'history' && (
        <section className="q-card">
          <div className="q-section-head">
            <h2 className="q-section-title">سجل قياساتك</h2>
            <button type="button" className="q-btn q-btn-subtle q-btn-sm" onClick={onOpenSettings}>
              تصدير / استيراد نسخة
            </button>
          </div>

          <div className="q-table-wrap">
            <table className="q-table">
              <thead>
                <tr>
                  <th>التاريخ</th>
                  <th>الوزن</th>
                  <th>الوسط</th>
                  <th>{USER_PROFILE.planId === 'doha_postpartum' ? 'جرح / ضهر' : 'كتف / ضهر'}</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {[...state.bodyEntries]
                  .sort((a, b) => b.date.localeCompare(a.date))
                  .map((e) => (
                    <tr key={e.id}>
                      <td className="num">{e.date}</td>
                      <td className="num">
                        <strong>{e.weightKg} كجم</strong>
                        {(e.bodyFatPct || e.muscleMassKg) && (
                          <div className="q-quiet" style={{ fontSize: '0.7rem' }}>
                            {e.bodyFatPct ? `${e.bodyFatPct}% دهون` : ''}
                            {e.bodyFatPct && e.muscleMassKg ? ' · ' : ''}
                            {e.muscleMassKg ? `${e.muscleMassKg} عضلات` : ''}
                          </div>
                        )}
                      </td>
                      <td className="num">{e.waistCm ? `${e.waistCm} سم` : '—'}</td>
                      <td className="num">
                        {e.shoulderPain ?? '—'} / {e.backTightness ?? '—'}
                      </td>
                      <td>
                        {e.id !== 'baseline' && (
                          <button
                            type="button"
                            aria-label="حذف"
                            onClick={() => onDeleteBodyEntry(e.id)}
                            style={{ color: 'var(--red)', padding: 4 }}
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Clean Modal Sheet for Adding New Body Check-In */}
      {modalOpen && (
        <div
          className="q-sheet-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="تسجيل قياس جديد"
          onClick={(e) => {
            if (e.target === e.currentTarget) setModalOpen(false);
          }}
        >
          <form className="q-sheet" onSubmit={handleSubmit}>
            <div className="q-section-head" style={{ marginBottom: 0 }}>
              <h2 className="q-section-title" style={{ fontSize: '1.05rem' }}>
                سجّل قياس الصبح
              </h2>
              <button type="button" className="q-icon-btn" aria-label="إغلاق" onClick={() => setModalOpen(false)}>
                <X size={16} />
              </button>
            </div>

            <div className="q-grid-3">
              <div>
                <label className="q-quiet" style={{ display: 'block', marginBottom: 4 }}>التاريخ</label>
                <input type="date" className="q-input" value={date} onChange={(e) => setDate(e.target.value)} />
              </div>
              <div>
                <label className="q-quiet" style={{ display: 'block', marginBottom: 4 }}>الوزن (كجم) *</label>
                <input type="number" step="0.1" required className="q-input" value={weightKg} onChange={(e) => setWeightKg(e.target.value)} />
              </div>
              <div>
                <label className="q-quiet" style={{ display: 'block', marginBottom: 4 }}>الوسط (سم)</label>
                <input type="number" step="0.5" placeholder="اختياري" className="q-input" value={waistCm} onChange={(e) => setWaistCm(e.target.value)} />
              </div>
            </div>

            <div className="q-grid-2">
              <div>
                <label className="q-quiet" style={{ display: 'block', marginBottom: 4 }}>نسبة الدهون (%)</label>
                <input type="number" step="0.1" placeholder="من الميزان" className="q-input" value={bodyFatPct} onChange={(e) => setBodyFatPct(e.target.value)} />
              </div>
              <div>
                <label className="q-quiet" style={{ display: 'block', marginBottom: 4 }}>الكتلة العضلية (كجم)</label>
                <input type="number" step="0.1" placeholder="من الميزان" className="q-input" value={muscleMassKg} onChange={(e) => setMuscleMassKg(e.target.value)} />
              </div>
            </div>

            <div className="q-grid-3">
              <div>
                <label className="q-quiet" style={{ display: 'block', marginBottom: 4 }}>{USER_PROFILE.joint1Label} (٠–١٠)</label>
                <input type="number" min="0" max="10" className="q-input" value={shoulderPain} onChange={(e) => setShoulderPain(e.target.value)} />
              </div>
              <div>
                <label className="q-quiet" style={{ display: 'block', marginBottom: 4 }}>{USER_PROFILE.joint2Label} (٠–١٠)</label>
                <input type="number" min="0" max="10" className="q-input" value={backTightness} onChange={(e) => setBackTightness(e.target.value)} />
              </div>
              <div>
                <label className="q-quiet" style={{ display: 'block', marginBottom: 4 }}>الطاقة</label>
                <select className="q-input" value={energy} onChange={(e) => setEnergy(e.target.value)}>
                  <option value="5">٥ عالية</option>
                  <option value="4">٤ حلوة</option>
                  <option value="3">٣ عادية</option>
                  <option value="2">٢ قليلة</option>
                  <option value="1">١ مرهق</option>
                </select>
              </div>
            </div>

            <input
              type="text"
              className="q-input"
              placeholder="ملاحظة سريعة (اختياري)"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />

            <button type="submit" className="q-btn q-btn-primary q-btn-full">
              حفظ القياس
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
