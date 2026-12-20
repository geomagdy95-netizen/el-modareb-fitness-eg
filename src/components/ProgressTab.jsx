import React, { useState } from 'react';
import { Bluetooth, Plus, Trash2, X } from 'lucide-react';
import { usePlan } from '../data/plansRegistry';
import {
  getExerciseLastSession,
  getLatestWeightStats,
  getTodayKey,
} from '../utils/storage';

function MinimalWeightChart({ entries, profile }) {
  const width = 600;
  const height = 190;
  const padL = 38;
  const padR = 16;
  const padT = 18;
  const padB = 30;

  const weights = entries.map((e) => e.weightKg);
  const minW = Math.min(profile.targetWeightMin - 2, ...weights) - 2;
  const maxW = Math.max(profile.startWeightKg + 2, ...weights) + 2;

  const mapX = (i) => {
    if (entries.length <= 1) return padL + (width - padL - padR) / 2;
    return padL + (i / (entries.length - 1)) * (width - padL - padR);
  };
  const mapY = (w) => padT + ((maxW - w) / (maxW - minW)) * (height - padT - padB);

  const pathD = entries
    .map((e, i) => `${i === 0 ? 'M' : 'L'} ${mapX(i).toFixed(1)} ${mapY(e.weightKg).toFixed(1)}`)
    .join(' ');

  const targetTopY = mapY(profile.targetWeightMax);
  const targetBottomY = mapY(profile.targetWeightMin);

  const span = profile.startWeightKg - profile.targetWeightMin;
  const step = Math.max(4, Math.round(span / 3));
  const ticks = [
    profile.startWeightKg,
    profile.startWeightKg - step,
    profile.startWeightKg - step * 2,
    profile.targetWeightMin,
  ];

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      style={{ width: '100%', height: 'auto', display: 'block' }}
      role="img"
      aria-label="منحنى تقدم الوزن"
    >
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

      {ticks.map((val) => {
        const y = mapY(val);
        return (
          <g key={val}>
            <line x1={padL} y1={y} x2={width - padR} y2={y} stroke="var(--hairline)" strokeDasharray="3 3" />
            <text x={padL - 8} y={y + 4} textAnchor="end" fontSize="10" fill="var(--quiet)" fontWeight="600">
              {val}
            </text>
          </g>
        );
      })}

      {entries.length > 1 && (
        <path d={pathD} fill="none" stroke="var(--emerald)" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
      )}

      {entries.map((e, i) => {
        const cx = mapX(i);
        const cy = mapY(e.weightKg);
        return (
          <g key={e.id || i}>
            <circle cx={cx} cy={cy} r="5" fill="var(--surface)" stroke="var(--emerald)" strokeWidth="2.8" />
            <text x={cx} y={cy - 10} textAnchor="middle" fontSize="10" fill="var(--ink)" fontWeight="700">
              {e.weightKg}
            </text>
            {(i === 0 || i === entries.length - 1 || entries.length <= 6) && (
              <text x={cx} y={height - 8} textAnchor="middle" fontSize="9.5" fill="var(--quiet)">
                {e.date.slice(5)}
              </text>
            )}
          </g>
        );
      })}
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
  const [modalOpen, setModalOpen] = useState(false);

  const [date, setDate] = useState(getTodayKey());
  const [weightKg, setWeightKg] = useState(String(weightStats.current));
  const [bodyFatPct, setBodyFatPct] = useState('');
  const [muscleMassKg, setMuscleMassKg] = useState('');
  const [waistCm, setWaistCm] = useState('');
  const [shoulderPain, setShoulderPain] = useState('2');
  const [backTightness, setBackTightness] = useState('3');
  const [energy, setEnergy] = useState('4');
  const [notes, setNotes] = useState('');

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
      {/* Weight Hero + Smart Scale Body Composition + Chart */}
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

        <MinimalWeightChart entries={weightStats.entries} profile={USER_PROFILE} />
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
                  <th>كتف / ضهر</th>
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
                <label className="q-quiet" style={{ display: 'block', marginBottom: 4 }}>الكتف (٠–١٠)</label>
                <input type="number" min="0" max="10" className="q-input" value={shoulderPain} onChange={(e) => setShoulderPain(e.target.value)} />
              </div>
              <div>
                <label className="q-quiet" style={{ display: 'block', marginBottom: 4 }}>الضهر (٠–١٠)</label>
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
