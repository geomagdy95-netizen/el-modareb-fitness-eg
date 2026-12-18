import React, { useRef, useState } from 'react';
import {
  Award,
  Download,
  PlusCircle,
  Scale,
  Target,
  Trash2,
  TrendingDown,
  Upload,
} from 'lucide-react';
import { MILESTONES, USER_PROFILE, WORKOUT_DAYS } from '../data/planData';
import {
  exportStateAsJson,
  getExerciseLastSession,
  getLatestWeightStats,
  getTodayKey,
} from '../utils/storage';

function WeightTrendChart({ entries }) {
  const width = 620;
  const height = 210;
  const padL = 42;
  const padR = 20;
  const padT = 18;
  const padB = 34;

  const weights = entries.map((e) => e.weightKg);
  const minW = Math.min(92, ...weights) - 2;
  const maxW = Math.max(114, ...weights) + 2;

  const mapX = (i) => {
    if (entries.length <= 1) return padL + (width - padL - padR) / 2;
    return padL + (i / (entries.length - 1)) * (width - padL - padR);
  };
  const mapY = (w) => padT + ((maxW - w) / (maxW - minW)) * (height - padT - padB);

  const pathD = entries
    .map((e, i) => `${i === 0 ? 'M' : 'L'} ${mapX(i).toFixed(1)} ${mapY(e.weightKg).toFixed(1)}`)
    .join(' ');

  const targetTopY = mapY(USER_PROFILE.targetWeightMax);
  const targetBottomY = mapY(USER_PROFILE.targetWeightMin);

  return (
    <div className="chart-box">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        style={{ width: '100%', minWidth: 320, height: 'auto', display: 'block' }}
        role="img"
        aria-label="رسم بياني لتقدم الوزن"
      >
        {/* Target weight band (94–100 kg) */}
        <rect
          x={padL}
          y={targetTopY}
          width={width - padL - padR}
          height={Math.max(18, targetBottomY - targetTopY)}
          fill="#DCFCE7"
          opacity="0.78"
          rx="4"
        />
        <text
          x={(padL + (width - padR)) / 2}
          y={targetTopY + 13}
          textAnchor="middle"
          fontSize="10"
          fill="#15803D"
          fontWeight="700"
        >
          هدف ٦ شهور (٩٤–١٠٠ كجم)
        </text>

        {/* Horizontal gridlines */}
        {[112, 106, 100, 94].map((val) => {
          const y = mapY(val);
          return (
            <g key={val}>
              <line x1={padL} y1={y} x2={width - padR} y2={y} stroke="#E5E0D5" strokeDasharray="3 3" />
              <text x={padL - 8} y={y + 4} textAnchor="end" fontSize="10.5" fill="#78716C" fontWeight="700">
                {val}
              </text>
            </g>
          );
        })}

        {/* Trend Line */}
        {entries.length > 1 && (
          <path d={pathD} fill="none" stroke="#0F6B56" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        )}

        {/* Data points */}
        {entries.map((e, i) => {
          const cx = mapX(i);
          const cy = mapY(e.weightKg);
          return (
            <g key={e.id || i}>
              <circle cx={cx} cy={cy} r="5.5" fill="#FFFFFF" stroke="#0F6B56" strokeWidth="3" />
              <text x={cx} y={cy - 10} textAnchor="middle" fontSize="10" fill="#1C1917" fontWeight="800">
                {e.weightKg}
              </text>
              {(i === 0 || i === entries.length - 1 || entries.length <= 6) && (
                <text x={cx} y={height - 10} textAnchor="middle" fontSize="9.5" fill="#78716C">
                  {e.date.slice(5)}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export default function ProgressTab({
  state,
  onAddBodyEntry,
  onDeleteBodyEntry,
  onImportState,
  onShowToast,
}) {
  const weightStats = getLatestWeightStats(state.bodyEntries);
  const fileInputRef = useRef(null);

  const [date, setDate] = useState(getTodayKey());
  const [weightKg, setWeightKg] = useState(String(weightStats.current));
  const [waistCm, setWaistCm] = useState('');
  const [shoulderPain, setShoulderPain] = useState('2');
  const [backTightness, setBackTightness] = useState('3');
  const [energy, setEnergy] = useState('4');
  const [notes, setNotes] = useState('');

  // Collect 4 benchmark lifts
  const benchmarks = WORKOUT_DAYS.flatMap((d) => d.exercises).filter((e) => e.benchmark);

  const handleSubmit = (ev) => {
    ev.preventDefault();
    const w = parseFloat(weightKg);
    if (Number.isNaN(w) || w < 40 || w > 250) {
      onShowToast('اكتب وزن صحيح بالكيلو (مثلاً ١١١.٥)');
      return;
    }
    onAddBodyEntry({
      id: `entry-${Date.now()}`,
      date,
      weightKg: Number(w.toFixed(1)),
      waistCm: waistCm ? Number(parseFloat(waistCm).toFixed(1)) : null,
      shoulderPain: Number(shoulderPain),
      backTightness: Number(backTightness),
      energy: Number(energy),
      notes: notes.trim(),
    });
    setWaistCm('');
    setNotes('');
    onShowToast('تم تسجيل قياساتك بنجاح ✓');
  };

  const handleImportFile = (ev) => {
    const file = ev.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!parsed || typeof parsed !== 'object' || !parsed.dailyLogs) {
          throw new Error('invalid');
        }
        onImportState(parsed);
        onShowToast('تم استرجاع نسختك الاحتياطية بنجاح ✓');
      } catch {
        onShowToast('الملف ده مش نسخة احتياطية صالحة للتطبيق');
      }
    };
    reader.readAsText(file);
    ev.target.value = '';
  };

  const progressTowardGoal = Math.max(
    0,
    Math.min(
      100,
      Math.round(
        ((USER_PROFILE.startWeightKg - weightStats.weeklyAvg) /
          (USER_PROFILE.startWeightKg - USER_PROFILE.targetWeightMax)) *
          100
      )
    )
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Summary Tiles */}
      <div className="grid-4">
        <div className="stat-tile">
          <div className="stat-label">
            <Scale size={15} color="#0F6B56" /> آخر وزن متسجّل
          </div>
          <div className="stat-value num">{weightStats.current} كجم</div>
          <div className="stat-hint">البداية كانت {USER_PROFILE.startWeightKg} كجم</div>
        </div>

        <div className="stat-tile">
          <div className="stat-label">
            <TrendingDown size={15} color="#0F6B56" /> متوسط آخر ٧ قياسات
          </div>
          <div className="stat-value num">{weightStats.weeklyAvg} كجم</div>
          <div className="stat-hint">ده الرقم الحقيقي بعيداً عن احتباس المية</div>
        </div>

        <div className="stat-tile">
          <div className="stat-label">
            <Target size={15} color="#C85A32" /> التغيير الكلي
          </div>
          <div className="stat-value num">
            {weightStats.deltaFromStart > 0 ? '+' : ''}
            {weightStats.deltaFromStart} كجم
          </div>
          <div className="stat-hint">تقدّم نحو ١٠٠ كجم: {progressTowardGoal}%</div>
        </div>

        <div className="stat-tile">
          <div className="stat-label">
            <Award size={15} color="#0F6B56" /> آخر مقاس وسط
          </div>
          <div className="stat-value num">
            {(() => {
              const withWaist = [...state.bodyEntries]
                .filter((e) => e.waistCm)
                .sort((a, b) => a.date.localeCompare(b.date));
              return withWaist.length > 0 ? `${withWaist[withWaist.length - 1].waistCm} سم` : 'لسه';
            })()}
          </div>
          <div className="stat-hint">قيس عند السرة مرة كل أسبوعين</div>
        </div>
      </div>

      {/* Add Entry Form + Chart */}
      <div className="grid-2">
        <section className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">
                <PlusCircle size={19} color="#0F6B56" /> سجّل وزنك ومقاساتك الصبح
              </h2>
              <p className="card-subtitle">
                اتوزن ٣–٤ أيام في الأسبوع الصبح (بعد الحمام وقبل الأكل والشرب)
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div className="grid-2" style={{ gap: 10 }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: 4 }}>
                  التاريخ
                </label>
                <input
                  type="date"
                  className="input-field"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: 4 }}>
                  الوزن الصباحي (كجم) *
                </label>
                <input
                  type="number"
                  step="0.1"
                  required
                  className="input-field"
                  value={weightKg}
                  onChange={(e) => setWeightKg(e.target.value)}
                />
              </div>
            </div>

            <div className="grid-3" style={{ gap: 10, alignItems: 'end' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: 4 }}>
                  الوسط (سم)
                </label>
                <input
                  type="number"
                  step="0.5"
                  placeholder="عند السرة"
                  className="input-field"
                  value={waistCm}
                  onChange={(e) => setWaistCm(e.target.value)}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: 4 }}>
                  الكتف الشمال (٠–١٠)
                </label>
                <input
                  type="number"
                  min="0"
                  max="10"
                  className="input-field"
                  value={shoulderPain}
                  onChange={(e) => setShoulderPain(e.target.value)}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: 4 }}>
                  يمين الضهر (٠–١٠)
                </label>
                <input
                  type="number"
                  min="0"
                  max="10"
                  className="input-field"
                  value={backTightness}
                  onChange={(e) => setBackTightness(e.target.value)}
                />
              </div>
            </div>

            <div className="grid-2" style={{ gap: 10 }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: 4 }}>
                  مستوى الطاقة (١–٥)
                </label>
                <select
                  className="input-field"
                  value={energy}
                  onChange={(e) => setEnergy(e.target.value)}
                >
                  <option value="5">٥ — طاقة عالية جداً 🔥</option>
                  <option value="4">٤ — نشيط ومرتاح</option>
                  <option value="3">٣ — عادي</option>
                  <option value="2">٢ — تعبان شوية</option>
                  <option value="1">١ — مرهق ومحتاج نوم</option>
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: 4 }}>
                  ملاحظة سريعة (اختياري)
                </label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="مثلاً: البنطلون وسع، ضهري أريح..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>
            </div>

            <button type="submit" className="btn btn-primary" style={{ marginTop: 4 }}>
              احفظ القياس النهاردة
            </button>
          </form>
        </section>

        <section className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">منحنى الوزن نحو هدف الـ ٦ شهور</h2>
              <p className="card-subtitle">كل ما تسجّل وزنك الصبح، الرسم هيتحدث تلقائياً</p>
            </div>
          </div>
          <WeightTrendChart entries={weightStats.entries} />
        </section>
      </div>

      {/* 4 Strength Benchmark Cards */}
      <section className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">
              <Award size={19} color="#C85A32" /> أرقامك في الـ ٤ تمارين القياسية للقوة
            </h2>
            <p className="card-subtitle">
              تتحدث تلقائياً لما تسجّل مجموعاتك في تاب "التمرين" — أكبر دليل إن عضلاتك بتقوى
            </p>
          </div>
        </div>

        <div className="grid-4">
          {benchmarks.map((ex) => {
            const last = getExerciseLastSession(state.exerciseHistory, ex.id);
            const maxWeight = last
              ? Math.max(...last.sets.map((s) => Number(s.weight) || 0))
              : null;
            const totalReps = last
              ? last.sets.map((s) => `${s.reps}${ex.isTimed ? 'ث' : ''}`).join(' / ')
              : null;
            return (
              <div key={ex.id} className="stat-tile" style={{ background: '#f6f4ef' }}>
                <div style={{ fontWeight: 800, fontSize: '0.88rem' }}>{ex.nameAr}</div>
                <div className="en-tag">{ex.nameEn}</div>
                <div className="stat-value num" style={{ color: '#0F6B56', marginTop: 6 }}>
                  {last ? (maxWeight ? `${maxWeight} كجم` : 'وزن جسم') : 'لسه متسجّلش'}
                </div>
                <div className="stat-hint">
                  {last ? `آخر جلسة (${last.date}): ${totalReps}` : 'سجّله من تاب التمرين'}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 6-Month Milestones */}
      <section className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">محطات الإنجاز خلال الـ ٦ شهور</h2>
            <p className="card-subtitle">أنت حالياً في الأسبوع {state.currentWeek} من ٢٦</p>
          </div>
        </div>
        <div className="grid-3">
          {MILESTONES.map((m) => {
            const reached = state.currentWeek >= m.month * 4 || weightStats.weeklyAvg <= m.targetWeight;
            return (
              <div
                key={m.month}
                style={{
                  background: reached ? '#ebf5f1' : '#f6f4ef',
                  border: `1px solid ${reached ? '#9ed4c1' : '#e5e0d5'}`,
                  borderRadius: 14,
                  padding: 14,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <strong style={{ fontSize: '0.94rem' }}>{m.title}</strong>
                  <span className={`pill ${reached ? 'pill-green' : 'pill-neutral'}`}>
                    {m.weightRange}
                  </span>
                </div>
                <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#0F6B56', marginBottom: 4 }}>
                  الوسط المتوقع: {m.waistDelta}
                </div>
                <p style={{ margin: 0, fontSize: '0.82rem', color: '#57534E' }}>{m.summary}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* History Log Table + Backup */}
      <div className="grid-2">
        <section className="card">
          <div className="card-header">
            <h3 className="card-title">سجل قياساتك</h3>
          </div>
          <div className="table-wrap">
            <table className="clean-table">
              <thead>
                <tr>
                  <th>التاريخ</th>
                  <th>الوزن</th>
                  <th>الوسط</th>
                  <th>الكتف/الضهر</th>
                  <th>ملاحظة</th>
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
                      </td>
                      <td className="num">{e.waistCm ? `${e.waistCm} سم` : '—'}</td>
                      <td className="num">
                        {e.shoulderPain ?? '—'} / {e.backTightness ?? '—'}
                      </td>
                      <td style={{ color: '#57534E' }}>{e.notes || '—'}</td>
                      <td>
                        {e.id !== 'baseline' && (
                          <button
                            type="button"
                            aria-label="حذف القياس"
                            onClick={() => onDeleteBodyEntry(e.id)}
                            style={{ color: '#B91C1C', padding: 4 }}
                          >
                            <Trash2 size={15} />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="card card-tint">
          <div className="card-header">
            <div>
              <h3 className="card-title">نسخة احتياطية لبياناتك (مهم لـ Cloudflare)</h3>
              <p className="card-subtitle">
                بياناتك محفوظة تلقائياً على جهازك ده. لو هتنقل لموبايل جديد أو عايز تحفظ نسخة كل أسبوعين، نزّل ملف النسخة الاحتياطية بضغطة واحدة.
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                exportStateAsJson(state);
                onShowToast('تم تنزيل ملف النسخة الاحتياطية ✓');
              }}
            >
              <Download size={16} /> تصدير نسخة احتياطية (JSON)
            </button>

            <button
              type="button"
              className="btn btn-outline"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload size={16} /> استيراد نسخة قديمة
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              style={{ display: 'none' }}
              onChange={handleImportFile}
            />
          </div>
        </section>
      </div>
    </div>
  );
}
