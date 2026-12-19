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
  const [subTab, setSubTab] = useState('back'); // 'back' | 'pain' | 'equipment'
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
      weight: `${Math.min(kbVal, clampDb(kbVal * 0.85))} كجم`,
    },
    {
      name: 'الرفعة الميتة الرومانية (RDL)',
      weight: `${clampDb(kbVal * 0.6)} كجم / إيد (أو الكيتل بيل ${kbVal} كجم)`,
    },
    {
      name: 'تجديف بيد واحدة (Single-Arm Row)',
      weight: `${clampDb(kbVal * 0.65)} – ${clampDb(kbVal * 0.8)} كجم`,
    },
    {
      name: 'ضغط الصدر الأرضي (Floor Press)',
      weight: `${clampDb(kbVal * 0.5)} كجم / إيد (خفيف لراحة الكتف الشمال)`,
    },
    {
      name: 'مشي الحقيبة (Suitcase Carry)',
      weight: `${kbVal} كجم`,
    },
    {
      name: 'الدوران الخارجي للكتف',
      weight: '١ – ٢ كجم فقط (أو زجاجة مية)',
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
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Focused 3-Tab Switcher */}
      <div className="segmented" role="tablist" aria-label="أدوات المدرب">
        <button
          type="button"
          className={`segmented-btn ${subTab === 'back' ? 'active' : ''}`}
          onClick={() => setSubTab('back')}
        >
          فكّ الضهر (٥ دقايق)
        </button>
        <button
          type="button"
          className={`segmented-btn ${subTab === 'pain' ? 'active' : ''}`}
          onClick={() => setSubTab('pain')}
        >
          مقياس الألم والأمان
        </button>
        <button
          type="button"
          className={`segmented-btn ${subTab === 'equipment' ? 'active' : ''}`}
          onClick={() => setSubTab('equipment')}
        >
          أوزان معداتك
        </button>
      </div>

      {/* Sub-Tab 1: 5-Minute Back Decompression */}
      {subTab === 'back' && (
        <section className="card card-tint">
          <div className="card-header" style={{ marginBottom: 12 }}>
            <div>
              <h2 className="card-title">روتين فكّ الضهر السريع (٥ دقايق)</h2>
              <p className="card-subtitle">
                اعمله بعد الشغل أو لما يمين نص/أسفل ضهرك يشد — اضغط "ابدأ" في أي خطوة لتشغيل المؤقّت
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
                  border: '1px solid #cce6db',
                  borderRadius: 14,
                  padding: 14,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <strong style={{ fontSize: '0.92rem' }}>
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
                    <Clock size={13} /> {step.durationSec} ث
                  </button>
                </div>

                <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
                  <div style={{ width: 118, flexShrink: 0 }}>
                    <ExerciseIllustration type={step.illustration} />
                  </div>
                  <p style={{ margin: 0, fontSize: '0.83rem', color: '#57534E', flex: 1, minWidth: 150 }}>
                    {step.cue}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Sub-Tab 2: Pain Traffic Light & Safety */}
      {subTab === 'pain' && (
        <div className="grid-2">
          <section className="card">
            <div className="card-header" style={{ marginBottom: 12 }}>
              <div>
                <h2 className="card-title">
                  <HeartHandshake size={19} color="#0F6B56" /> مقياس إشارة المرور للألم
                </h2>
                <p className="card-subtitle">حرّك المؤشر لدرجة إحساس الكتف أو الضهر</p>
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
              style={{ marginBottom: 8 }}
            />

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: '0.74rem',
                color: '#78716C',
                marginBottom: 14,
                fontWeight: 700,
              }}
            >
              <span>٠ (مفيش ألم)</span>
              <span>٣ (خفيف)</span>
              <span>٦ (واضح)</span>
              <span>١٠ (شديد)</span>
            </div>

            <div
              className={light.level === 'red' ? 'mistake-callout' : 'joint-callout'}
              style={{ fontSize: '0.9rem', fontWeight: 600 }}
            >
              {light.advice}
            </div>
          </section>

          <section className="card card-warm">
            <div className="card-header" style={{ marginBottom: 10 }}>
              <h3 className="card-title">
                <ShieldAlert size={18} color="#B91C1C" /> إمتى تكشف عند دكتور أو علاج طبيعي؟
              </h3>
            </div>
            <ul className="steps-list" style={{ gap: 9 }}>
              <li>لو ألم الكتف الشمال زاد بعد التمارين أو بدأ يصحّيك من النوم بالليل.</li>
              <li>لو حسيت بطقطقة مؤلمة أو ضعف مفاجئ في رفع الذراع الشمال.</li>
              <li>لو شد يمين الضهر اتحول لألم حاد أو تنميل نازل في الرجل.</li>
              <li>لو مفيش تحسن بعد ٣–٤ أسابيع من الالتزام بالتمارين الخفيفة.</li>
            </ul>
          </section>
        </div>
      )}

      {/* Sub-Tab 3: Equipment Weight Setup */}
      {subTab === 'equipment' && (
        <section className="card">
          <div className="card-header" style={{ marginBottom: 12 }}>
            <div>
              <h2 className="card-title">
                <Sliders size={18} color="#0F6B56" /> أوزان معداتك في البيت
              </h2>
              <p className="card-subtitle">
                دخل أوزان الدامبلز والكيتل بيل اللي عندك عشان نقترحلك أوزان البداية الدقيقة
              </p>
            </div>
          </div>

          <form onSubmit={handleSaveEquipment} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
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
              <Dumbbell size={15} /> احفظ وحدّث التوصيات
            </button>
          </form>

          <div className="divider" style={{ margin: '16px 0' }} />

          <div className="grid-2" style={{ gap: 8 }}>
            {startingRecommendations.map((r, idx) => (
              <div
                key={idx}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  gap: 10,
                  background: '#f7f5f0',
                  padding: '10px 12px',
                  borderRadius: 10,
                  fontSize: '0.84rem',
                  flexWrap: 'wrap',
                }}
              >
                <strong>{r.name}</strong>
                <span style={{ color: '#0F6B56', fontWeight: 800 }}>{r.weight}</span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
