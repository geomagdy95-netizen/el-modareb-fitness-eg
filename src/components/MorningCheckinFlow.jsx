import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Minus, Plus, X } from 'lucide-react';
import { usePlan } from '../data/plansRegistry';
import { getLatestWeightStats, getTodayKey } from '../utils/storage';

/**
 * 15-Second 3-Step Guided Morning Check-In Flow (Weight/Body Comp -> Joints -> Energy).
 */
export default function MorningCheckinFlow({
  open,
  state,
  onClose,
  onSaveCheckin,
  onShowToast,
}) {
  const { USER_PROFILE } = usePlan();
  const latest = getLatestWeightStats(state.bodyEntries, USER_PROFILE.startWeightKg).current;
  const [step, setStep] = useState(1);
  const [weightKg, setWeightKg] = useState(latest);
  const [bodyFatPct, setBodyFatPct] = useState('');
  const [muscleMassKg, setMuscleMassKg] = useState('');
  const [waistCm, setWaistCm] = useState('');
  const [shoulder, setShoulder] = useState(1);
  const [back, setBack] = useState(2);
  const [energy, setEnergy] = useState(4);

  useEffect(() => {
    if (!open) return undefined;
    setWeightKg(latest);
    setStep(1);
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, latest, onClose]);

  if (!open) return null;

  const handleFinish = () => {
    onSaveCheckin({
      id: `entry-${Date.now()}`,
      date: getTodayKey(),
      weightKg: Number(Number(weightKg).toFixed(1)),
      bodyFatPct: bodyFatPct ? Number(parseFloat(bodyFatPct).toFixed(1)) : null,
      muscleMassKg: muscleMassKg ? Number(parseFloat(muscleMassKg).toFixed(1)) : null,
      waistCm: waistCm ? Number(parseFloat(waistCm).toFixed(1)) : null,
      shoulderPain: shoulder,
      backTightness: back,
      energy,
      notes: 'تسجيل الصبح السريع',
    });
    setStep(1);
    setBodyFatPct('');
    setMuscleMassKg('');
    setWaistCm('');
    onShowToast('تم تسجيل قياس الصبح ✓');
    onClose();
  };

  return (
    <div
      className="q-sheet-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="تسجيل الصبح السريع"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="q-sheet">
        <div className="q-section-head" style={{ marginBottom: 0 }}>
          <div>
            <span className="q-pill q-pill-emerald">خطوة {step} من ٣</span>
            <h2 className="q-section-title" style={{ marginTop: 6, fontSize: '1.08rem' }}>
              {step === 1
                ? 'وزنك النهاردة الصبح'
                : step === 2
                ? `حالة ${USER_PROFILE.joint1Label} و${USER_PROFILE.joint2Label}`
                : 'طاقتك النهاردة عاملة إيه؟'}
            </h2>
          </div>
          <button type="button" className="q-icon-btn" aria-label="إغلاق" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <div className="q-bar-track">
          <div className="q-bar-fill" style={{ width: `${Math.round((step / 3) * 100)}%` }} />
        </div>

        {step === 1 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="q-stepper-box" style={{ padding: 16 }}>
              <span className="q-quiet">الوزن الصباحي (كجم)</span>
              <div className="q-stepper-row" style={{ marginTop: 6 }}>
                <button
                  type="button"
                  className="q-step-circle"
                  onClick={() => setWeightKg((w) => Number((w - 0.1).toFixed(1)))}
                >
                  <Minus size={17} />
                </button>
                <span className="num" style={{ fontSize: '2rem', fontWeight: 700, minWidth: 96, textAlign: 'center' }}>
                  {weightKg.toFixed(1)}
                </span>
                <button
                  type="button"
                  className="q-step-circle"
                  onClick={() => setWeightKg((w) => Number((w + 0.1).toFixed(1)))}
                >
                  <Plus size={17} />
                </button>
              </div>
            </div>

            <div className="q-grid-2">
              <div>
                <label className="q-quiet" style={{ display: 'block', marginBottom: 4 }}>
                  الدهون % (اختياري)
                </label>
                <input
                  type="number"
                  step="0.1"
                  className="q-input"
                  placeholder="من الميزان"
                  value={bodyFatPct}
                  onChange={(e) => setBodyFatPct(e.target.value)}
                />
              </div>
              <div>
                <label className="q-quiet" style={{ display: 'block', marginBottom: 4 }}>
                  العضلات كجم (اختياري)
                </label>
                <input
                  type="number"
                  step="0.1"
                  className="q-input"
                  placeholder="من الميزان"
                  value={muscleMassKg}
                  onChange={(e) => setMuscleMassKg(e.target.value)}
                />
              </div>
            </div>

            <div>
              <label className="q-quiet" style={{ display: 'block', marginBottom: 4 }}>
                مقاس الوسط عند السرة (سم — مرة كل أسبوعين، اختياري)
              </label>
              <input
                type="number"
                step="0.5"
                className="q-input"
                placeholder="سيبه فاضي لو مش يوم القياس"
                value={waistCm}
                onChange={(e) => setWaistCm(e.target.value)}
              />
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="q-list">
            <div className="q-list-row" style={{ flexWrap: 'wrap' }}>
              <span style={{ fontWeight: 700, fontSize: '0.92rem' }}>{USER_PROFILE.joint1Label}</span>
              <div style={{ display: 'flex', gap: 6 }}>
                {[
                  { v: 1, lbl: 'مرتاح', cls: 'q-pill-emerald' },
                  { v: 3, lbl: 'خفيف', cls: 'q-pill-amber' },
                  { v: 5, lbl: 'شدّاد', cls: 'q-pill-red' },
                ].map((o) => (
                  <button
                    key={o.v}
                    type="button"
                    className={`q-pill ${shoulder === o.v ? o.cls : 'q-pill-subtle'}`}
                    style={{ padding: '7px 14px' }}
                    onClick={() => setShoulder(o.v)}
                  >
                    {o.lbl}
                  </button>
                ))}
              </div>
            </div>

            <div className="q-list-row" style={{ flexWrap: 'wrap' }}>
              <span style={{ fontWeight: 700, fontSize: '0.92rem' }}>{USER_PROFILE.joint2Label}</span>
              <div style={{ display: 'flex', gap: 6 }}>
                {[
                  { v: 1, lbl: 'مرتاح', cls: 'q-pill-emerald' },
                  { v: 3, lbl: 'خفيف', cls: 'q-pill-amber' },
                  { v: 5, lbl: 'شدّاد', cls: 'q-pill-red' },
                ].map((o) => (
                  <button
                    key={o.v}
                    type="button"
                    className={`q-pill ${back === o.v ? o.cls : 'q-pill-subtle'}`}
                    style={{ padding: '7px 14px' }}
                    onClick={() => setBack(o.v)}
                  >
                    {o.lbl}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {step === 3 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {[
              { v: 5, lbl: '٥ — طاقة عالية ونشيط جداً' },
              { v: 4, lbl: '٤ — كويس وجاهز للتمرين' },
              { v: 3, lbl: '٣ — عادي' },
              { v: 2, lbl: '٢ — تعبان شوية' },
              { v: 1, lbl: '١ — مرهق ومحتاج نوم' },
            ].map((o) => (
              <button
                key={o.v}
                type="button"
                className={`q-option-row ${energy === o.v ? 'selected' : ''}`}
                onClick={() => setEnergy(o.v)}
              >
                <strong style={{ fontSize: '0.9rem' }}>{o.lbl}</strong>
              </button>
            ))}
          </div>
        )}

        <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
          {step > 1 && (
            <button type="button" className="q-btn q-btn-subtle" onClick={() => setStep((s) => s - 1)}>
              <ArrowRight size={16} />
            </button>
          )}
          {step < 3 ? (
            <button type="button" className="q-btn q-btn-primary" style={{ flex: 1 }} onClick={() => setStep((s) => s + 1)}>
              <span>التالي</span>
              <ArrowLeft size={16} />
            </button>
          ) : (
            <button type="button" className="q-btn q-btn-emerald" style={{ flex: 1 }} onClick={handleFinish}>
              <Check size={17} /> حفظ وابدأ يومك
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
