import React, { useState } from 'react';
import {
  Clock,
  Dumbbell,
  HeartHandshake,
  ShieldAlert,
  Sliders,
} from 'lucide-react';
import { EMERGENCY_BACK_ROUTINE } from '../data/planData';
import { getTrafficLight } from '../utils/storage';
import ExerciseIllustration from './ExerciseIllustration';
import TimerBar from './TimerBar';

export default function CoachTab({ state, onUpdateEquipment, onShowToast }) {
  const [testPain, setTestPain] = useState(2);
  const [timerReq, setTimerReq] = useState({ key: 0, sec: 60, label: 'مؤقّت فكّ الظهر السريع' });

  const [dbMin, setDbMin] = useState(String(state.equipment.dbMinKg));
  const [dbMax, setDbMax] = useState(String(state.equipment.dbMaxKg));
  const [kbWeight, setKbWeight] = useState(String(state.equipment.kettlebellKg));

  const light = getTrafficLight(testPain);

  const clampDb = (val) => {
    const minV = Math.max(1, Number(dbMin) || 2);
    const maxV = Math.max(minV, Number(dbMax) || 15);
    return Math.min(maxV, Math.max(minV, Math.round(val)));
  };

  const kbVal = Math.max(4, Number(kbWeight) || 12);

  const startingRecommendations = [
    {
      name: 'السكوات الأمامي (Goblet Squat)',
      weight: `${Math.min(kbVal, clampDb(kbVal * 0.85))} كجم (كيتل بيل أو دامبل واحد)`,
    },
    {
      name: 'الرفعة الميتة الرومانية (RDL)',
      weight: `${clampDb(kbVal * 0.6)} كجم في كل إيد (أو الكيتل بيل ${kbVal} كجم)`,
    },
    {
      name: 'تجديف بيد واحدة (Single-Arm Row)',
      weight: `${clampDb(kbVal * 0.65)} – ${clampDb(kbVal * 0.8)} كجم`,
    },
    {
      name: 'ضغط الصدر الأرضي (Neutral Floor Press)',
      weight: `${clampDb(kbVal * 0.5)} كجم في كل إيد (ابدأ خفيف عشان الكتف الشمال)`,
    },
    {
      name: 'مشي الحقيبة بيد واحدة (Suitcase Carry)',
      weight: `${kbVal} كجم (أو أثقل دامبل عندك بتحكم كامل)`,
    },
    {
      name: 'الدوران الخارجي للكتف (External Rotation)',
      weight: `١ – ٢ كجم فقط (أو زجاجة مية صغيرة)`,
    },
  ];

  const handleSaveEquipment = (e) => {
    e.preventDefault();
    onUpdateEquipment({
      dbMinKg: Number(dbMin) || 2,
      dbMaxKg: Number(dbMax) || 15,
      kettlebellKg: Number(kbWeight) || 12,
    });
    onShowToast('اتحفظت أوزان معداتك واتحدثت التوصيات ✓');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Traffic Light Joint Evaluator */}
      <section className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">
              <HeartHandshake size={20} color="#0F6B56" /> مقياس إشارة المرور لألم الكتف والضهر
            </h2>
            <p className="card-subtitle">
              حسيت بحاجة أثناء التمرين؟ حرّك المؤشر لدرجة إحساسك وشوف تعمل إيه فوراً
            </p>
          </div>
          <span className={`pill ${light.colorClass}`}>{light.label}</span>
        </div>

        <input
          type="range"
          min="0"
          max="10"
          className="pain-slider"
          value={testPain}
          onChange={(e) => setTestPain(Number(e.target.value))}
          style={{ marginBottom: 12 }}
        />

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: '0.75rem',
            color: '#78716C',
            marginBottom: 12,
            fontWeight: 700,
          }}
        >
          <span>٠ (مفيش أي ألم)</span>
          <span>٣ (عدم راحة خفيف)</span>
          <span>٦ (ألم واضح)</span>
          <span>١٠ (ألم شديد)</span>
        </div>

        <div
          className={light.level === 'red' ? 'mistake-callout' : 'joint-callout'}
          style={{ fontSize: '0.92rem', fontWeight: 600 }}
        >
          {light.advice}
        </div>
      </section>

      {/* 5-Minute Emergency Back Decompression */}
      <section className="card card-tint">
        <div className="card-header">
          <div>
            <h2 className="card-title">
              ضهرك شّاد النهاردة؟ روتين الفكّ السريع في ٥ دقايق
            </h2>
            <p className="card-subtitle">
              اعمله بعد قعدة شغل طويلة أو لما يمين نص/أسفل ضهرك يشد—شغّل التايمر وابدأ بالراحة
            </p>
          </div>
        </div>

        <div style={{ marginBottom: 14 }}>
          <TimerBar
            initialSec={timerReq.sec}
            label={timerReq.label}
            autoStartKey={timerReq.key}
          />
        </div>

        <div className="grid-2">
          {EMERGENCY_BACK_ROUTINE.map((step, i) => (
            <div
              key={step.id}
              style={{
                background: '#FFFFFF',
                border: '1px solid #c8e5da',
                borderRadius: 14,
                padding: 14,
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <strong style={{ fontSize: '0.95rem' }}>
                  {i + 1}. {step.nameAr}
                </strong>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() =>
                    setTimerReq((prev) => ({
                      key: prev.key + 1,
                      sec: step.durationSec,
                      label: step.nameAr,
                    }))
                  }
                >
                  <Clock size={13} /> ابدأ {step.durationSec} ث
                </button>
              </div>

              <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
                <div style={{ width: 120, flexShrink: 0 }}>
                  <ExerciseIllustration type={step.illustration} />
                </div>
                <p style={{ margin: 0, fontSize: '0.84rem', color: '#57534E', flex: 1, minWidth: 160 }}>
                  {step.cue}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Custom Equipment Calculator */}
      <div className="grid-2">
        <section className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">
                <Sliders size={18} color="#0F6B56" /> ظبّط أوزان معداتك في البيت
              </h3>
              <p className="card-subtitle">
                دخل أوزان الدامبلز والكيتل بيل اللي عندك عشان التطبيق يقترحلك أوزان البداية في الأسبوع الأول
              </p>
            </div>
          </div>

          <form onSubmit={handleSaveEquipment} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div className="grid-3" style={{ gap: 10 }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: 4 }}>
                  أخف دامبل (كجم)
                </label>
                <input
                  type="number"
                  min="1"
                  max="50"
                  className="input-field"
                  value={dbMin}
                  onChange={(e) => setDbMin(e.target.value)}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: 4 }}>
                  أثقل دامبل (كجم)
                </label>
                <input
                  type="number"
                  min="2"
                  max="60"
                  className="input-field"
                  value={dbMax}
                  onChange={(e) => setDbMax(e.target.value)}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: 4 }}>
                  وزن الكيتل بيل (كجم)
                </label>
                <input
                  type="number"
                  min="4"
                  max="48"
                  className="input-field"
                  value={kbWeight}
                  onChange={(e) => setKbWeight(e.target.value)}
                />
              </div>
            </div>

            <button type="submit" className="btn btn-primary btn-sm" style={{ alignSelf: 'flex-start' }}>
              <Dumbbell size={15} /> احفظ الأوزان وحدّث التوصيات
            </button>
          </form>

          <div className="divider" style={{ margin: '14px 0' }} />

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ fontWeight: 800, fontSize: '0.88rem' }}>أوزان البداية المقترحة ليك في الأسبوع ١:</div>
            {startingRecommendations.map((r, idx) => (
              <div
                key={idx}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  gap: 10,
                  background: '#f6f4ef',
                  padding: '8px 12px',
                  borderRadius: 10,
                  fontSize: '0.83rem',
                  flexWrap: 'wrap',
                }}
              >
                <strong>{r.name}</strong>
                <span style={{ color: '#0F6B56', fontWeight: 700 }}>{r.weight}</span>
              </div>
            ))}
          </div>
        </section>

        {/* Medical Red Flags Card */}
        <section className="card card-warm">
          <div className="card-header">
            <h3 className="card-title">
              <ShieldAlert size={19} color="#B91C1C" /> إمتى لازم تكشف عند علاج طبيعي أو دكتور؟
            </h3>
          </div>
          <ul className="steps-list" style={{ gap: 10 }}>
            <li>لو ألم الكتف الشمال زاد بعد التمارين أو بدأ يصحّيك من النوم بالليل.</li>
            <li>لو حسيت بطقطقة مؤلمة أو ضعف مفاجئ في رفع الذراع الشمال.</li>
            <li>لو شد يمين الضهر اتحول لألم حاد زي الكهرباء أو تنميل نازل في الرجل.</li>
            <li>لو مفيش أي تحسن في راحة الكتف أو الضهر بعد ٣–٤ أسابيع من الالتزام بالتمارين الخفيفة.</li>
          </ul>
          <div className="joint-callout" style={{ marginTop: 14, background: '#FFFFFF' }}>
            <strong>قاعدة المدرّب:</strong> التمرين الذكي بيخليك تخرج من الحصة حاسس إن مفاصلك أخف وطاقتك أعلى، مش مكسّر. لو تمرين واحد مش مريحك، عندك دايماً بديل آمن.
          </div>
        </section>
      </div>
    </div>
  );
}
