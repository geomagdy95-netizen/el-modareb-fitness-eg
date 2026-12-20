import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  Bluetooth,
  Check,
  Copy,
  FileSpreadsheet,
  KeyRound,
  RefreshCw,
  Scale,
  Trash2,
  Upload,
  Watch,
} from 'lucide-react';
import {
  fetchDeviceTokenStatus,
  generateDeviceToken,
  pushHealthSync,
  revokeDeviceToken,
} from '../utils/api';
import {
  connectBluetoothScale,
  isWebBluetoothSupported,
  parseHealthImportText,
} from '../utils/deviceSync';
import { getTodayKey } from '../utils/storage';

function formatSyncTime(iso) {
  if (!iso) return 'لسه متعملش مزامنة';
  try {
    const dt = new Date(iso);
    return dt.toLocaleString('ar-EG', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export default function DeviceSyncPanel({
  onMergeRecords,
  onReloadCloudState,
  onShowToast,
}) {
  // 1. Bluetooth Smart Scale state
  const btSupported = isWebBluetoothSupported();
  const [btConnecting, setBtConnecting] = useState(false);
  const [btStatus, setBtStatus] = useState('');
  const [btError, setBtError] = useState('');
  const [btReading, setBtReading] = useState(null); // { weightKg, bodyFatPct, stabilized, deviceName }
  const [btFatInput, setBtFatInput] = useState('');
  const [btMuscleInput, setBtMuscleInput] = useState('');
  const btHandleRef = useRef(null);

  // 2. Webhook / Health Connect state
  const [tokenInfo, setTokenInfo] = useState({
    loading: true,
    hasToken: false,
    tokenPreview: null,
    lastSyncAt: null,
    lastSource: null,
  });
  const [freshToken, setFreshToken] = useState('');
  const [tokenBusy, setTokenBusy] = useState(false);
  const [copiedKey, setCopiedKey] = useState('');

  // Quick sync / live webhook test inputs
  const [showQuickPush, setShowQuickPush] = useState(false);
  const [qSteps, setQSteps] = useState('');
  const [qCals, setQCals] = useState('');
  const [qHr, setQHr] = useState('');
  const [qWeight, setQWeight] = useState('');
  const [qFat, setQFat] = useState('');
  const [qMuscle, setQMuscle] = useState('');
  const [pushBusy, setPushBusy] = useState(false);

  // 3. CSV / JSON file import state
  const csvInputRef = useRef(null);
  const [importPreview, setImportPreview] = useState(null);

  const loadTokenStatus = async () => {
    try {
      const res = await fetchDeviceTokenStatus();
      if (res.ok && res.data) {
        setTokenInfo({
          loading: false,
          hasToken: Boolean(res.data.hasToken),
          tokenPreview: res.data.tokenPreview || null,
          lastSyncAt: res.data.lastSyncAt || null,
          lastSource: res.data.lastSource || null,
        });
      } else {
        setTokenInfo((p) => ({ ...p, loading: false }));
      }
    } catch {
      setTokenInfo((p) => ({ ...p, loading: false }));
    }
  };

  useEffect(() => {
    loadTokenStatus();
    return () => {
      if (btHandleRef.current) {
        btHandleRef.current.disconnect();
        btHandleRef.current = null;
      }
    };
  }, []);

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const webhookUrl = `${origin}/api/sync/health`;
  const samplePayload = JSON.stringify(
    {
      date: getTodayKey(),
      steps: 8500,
      activeCalories: 420,
      heartRateAvg: 76,
      weightKg: 110.5,
      bodyFatPct: 28.2,
      muscleMassKg: 64.5,
      source: 'health_connect',
    },
    null,
    2
  );

  const copyText = async (key, text) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      onShowToast('تم النسخ ✓');
      setTimeout(() => setCopiedKey(''), 1800);
    } catch {
      onShowToast('انسخ النص يدوياً');
    }
  };

  // --- Bluetooth Scale Handlers ---
  const handleConnectBluetooth = async () => {
    setBtError('');
    setBtReading(null);
    setBtConnecting(true);
    try {
      const handle = await connectBluetoothScale({
        onStatus: (msg) => setBtStatus(msg),
        onReading: (reading) => {
          setBtReading((prev) => ({
            ...(prev || {}),
            ...reading,
          }));
          if (reading.bodyFatPct) setBtFatInput(String(reading.bodyFatPct));
          if (reading.stabilized) {
            setBtStatus(`تم تثبيت القراءة من ${reading.deviceName} ✓`);
          }
        },
      });
      btHandleRef.current = handle;
    } catch (err) {
      const msg = err?.name === 'NotFoundError'
        ? 'تم إلغاء اختيار الميزان.'
        : err?.message || 'حصل خطأ في الاتصال بالبلوتوث.';
      setBtError(msg);
      setBtStatus('');
    } finally {
      setBtConnecting(false);
    }
  };

  const handleDisconnectBluetooth = () => {
    if (btHandleRef.current) {
      btHandleRef.current.disconnect();
      btHandleRef.current = null;
    }
    setBtStatus('');
  };

  const handleSaveBluetoothReading = () => {
    if (!btReading?.weightKg) return;
    const fatVal = btFatInput ? Number(parseFloat(btFatInput).toFixed(1)) : btReading.bodyFatPct || undefined;
    const muscleVal = btMuscleInput ? Number(parseFloat(btMuscleInput).toFixed(1)) : undefined;
    onMergeRecords([
      {
        date: getTodayKey(),
        weightKg: btReading.weightKg,
        ...(fatVal ? { bodyFatPct: fatVal } : {}),
        ...(muscleVal ? { muscleMassKg: muscleVal } : {}),
        source: 'bluetooth_scale',
      },
    ]);
    handleDisconnectBluetooth();
    setBtReading(null);
    setBtFatInput('');
    setBtMuscleInput('');
    onShowToast(`تم تسجيل وزن ${btReading.weightKg} كجم من الميزان ✓`);
  };

  // --- Webhook Token Handlers ---
  const handleGenerateToken = async () => {
    setTokenBusy(true);
    try {
      const res = await generateDeviceToken();
      if (res.ok && res.data?.token) {
        setFreshToken(res.data.token);
        setTokenInfo({
          loading: false,
          hasToken: true,
          tokenPreview: res.data.tokenPreview,
          lastSyncAt: null,
          lastSource: null,
        });
        onShowToast('تم إنشاء مفتاح مزامنة شخصي ✓');
      } else {
        onShowToast(res.data?.error || 'حصل خطأ أثناء إنشاء المفتاح');
      }
    } finally {
      setTokenBusy(false);
    }
  };

  const handleRevokeToken = async () => {
    setTokenBusy(true);
    try {
      const res = await revokeDeviceToken();
      if (res.ok) {
        setFreshToken('');
        setTokenInfo({
          loading: false,
          hasToken: false,
          tokenPreview: null,
          lastSyncAt: null,
          lastSource: null,
        });
        onShowToast('تم إلغاء مفتاح المزامنة');
      }
    } finally {
      setTokenBusy(false);
    }
  };

  const handleQuickWebhookPush = async (e) => {
    e.preventDefault();
    const payload = {
      date: getTodayKey(),
      source: 'huawei_watch_scale',
    };
    if (qSteps) payload.steps = Number(qSteps);
    if (qCals) payload.activeCalories = Number(qCals);
    if (qHr) payload.heartRateAvg = Number(qHr);
    if (qWeight) payload.weightKg = Number(qWeight);
    if (qFat) payload.bodyFatPct = Number(qFat);
    if (qMuscle) payload.muscleMassKg = Number(qMuscle);

    if (Object.keys(payload).length <= 2) {
      onShowToast('اكتب رقم واحد على الأقل (خطوات أو وزن أو نبض أو سعرات)');
      return;
    }

    setPushBusy(true);
    try {
      const res = await pushHealthSync(payload, freshToken || null);
      if (res.ok) {
        if (res.data?.state && onReloadCloudState) {
          onReloadCloudState(res.data.state);
        } else {
          onMergeRecords([payload]);
        }
        setQSteps('');
        setQCals('');
        setQHr('');
        setQWeight('');
        setQFat('');
        setQMuscle('');
        setShowQuickPush(false);
        await loadTokenStatus();
        onShowToast('تمت المزامنة وحفظ بيانات الساعة والميزان ✓');
      } else {
        onShowToast(res.data?.error || 'فشلت المزامنة');
      }
    } finally {
      setPushBusy(false);
    }
  };

  // --- CSV / JSON Import Handlers ---
  const handleFileChange = (ev) => {
    const file = ev.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const parsed = parseHealthImportText(String(reader.result || ''), file.name);
      setImportPreview({ ...parsed, fileName: file.name });
    };
    reader.readAsText(file);
    ev.target.value = '';
  };

  const handleConfirmImport = () => {
    if (!importPreview || !importPreview.records?.length) return;
    onMergeRecords(importPreview.records);
    onShowToast(`تم استيراد ${importPreview.records.length} يوم من بيانات أجهزتك ✓`);
    setImportPreview(null);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* 1. Direct Web Bluetooth Smart Scale (Android Chrome) */}
      <div className="q-card q-card-tight" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Bluetooth size={17} color="var(--emerald)" />
            <strong style={{ fontSize: '0.92rem' }}>قراءة الميزان بالبلوتوث مباشرة</strong>
          </div>
          <span className={`q-pill ${btSupported ? 'q-pill-emerald' : 'q-pill-subtle'}`}>
            {btSupported ? 'مدعوم ✓' : 'Chrome أندرويد'}
          </span>
        </div>

        <p className="q-quiet" style={{ lineHeight: 1.65 }}>
          يدعم موازين البلوتوث المنتشرة (Fitdays / Renpho / OKOK / MovingLife / Xiaomi). افتح البلوتوث، اضغط اتصال، واقف على الميزان.
        </p>

        {btStatus && (
          <div className="q-note-line" style={{ fontSize: '0.82rem' }}>
            {btStatus}
          </div>
        )}

        {btError && (
          <div className="q-note-warn" style={{ fontSize: '0.82rem' }}>
            {btError}
          </div>
        )}

        {btReading && (
          <div
            style={{
              padding: 12,
              borderRadius: 14,
              background: 'var(--emerald-soft)',
              border: '1px solid var(--emerald-border)',
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
              <span className="q-quiet">{btReading.deviceName}</span>
              <span className="num" style={{ fontSize: '1.55rem', fontWeight: 800, color: 'var(--emerald)' }}>
                {btReading.weightKg} كجم
              </span>
            </div>

            <div className="q-grid-2">
              <div>
                <label className="q-quiet" style={{ display: 'block', marginBottom: 3 }}>
                  نسبة الدهون % (اختياري)
                </label>
                <input
                  type="number"
                  step="0.1"
                  className="q-input"
                  placeholder="مثلاً 28.5"
                  value={btFatInput}
                  onChange={(e) => setBtFatInput(e.target.value)}
                />
              </div>
              <div>
                <label className="q-quiet" style={{ display: 'block', marginBottom: 3 }}>
                  العضلات كجم (اختياري)
                </label>
                <input
                  type="number"
                  step="0.1"
                  className="q-input"
                  placeholder="مثلاً 64.2"
                  value={btMuscleInput}
                  onChange={(e) => setBtMuscleInput(e.target.value)}
                />
              </div>
            </div>

            <button
              type="button"
              className="q-btn q-btn-primary q-btn-full q-btn-sm"
              onClick={handleSaveBluetoothReading}
            >
              <Check size={15} /> حفظ القراءة في سجل التقدّم
            </button>
          </div>
        )}

        <div style={{ display: 'flex', gap: 8 }}>
          <button
            type="button"
            className="q-btn q-btn-primary q-btn-sm"
            style={{ flex: 1 }}
            disabled={!btSupported || btConnecting}
            onClick={handleConnectBluetooth}
          >
            <Scale size={15} />
            <span>{btConnecting ? 'جاري البحث...' : 'اتصل بالميزان الآن'}</span>
          </button>
          {btHandleRef.current && (
            <button
              type="button"
              className="q-btn q-btn-subtle q-btn-sm"
              onClick={handleDisconnectBluetooth}
            >
              فصل
            </button>
          )}
        </div>
      </div>

      {/* 2. Automatic Sync Bridge: Huawei Watch + Scale via Android Health Connect Webhook */}
      <div className="q-card q-card-tight" style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Watch size={17} color="var(--emerald)" />
            <strong style={{ fontSize: '0.92rem' }}>المزامنة التلقائية (ساعة هواوي + الميزان)</strong>
          </div>
          {tokenInfo.hasToken && (
            <span className="q-pill q-pill-emerald">مفعّل</span>
          )}
        </div>

        <p className="q-quiet" style={{ lineHeight: 1.65 }}>
          أفضل طريقة أوتوماتيك على أندرويد هي تجميع بيانات <strong>Huawei Health</strong> و<strong>Fitdays / OKOK / Renpho</strong> في <strong>Health Connect</strong> وإرسالها لقَوَام عبر رابط المزامنة الشخصي:
        </p>

        <ol className="q-device-steps">
          <li>
            في <strong>Huawei Health</strong>: افتح <em>أنا ← إدارة الخصوصية ← مشاركة البيانات ← Health Connect</em> وفعّل الخطوات والنبض والسعرات.
          </li>
          <li>
            في تطبيق الميزان (<strong>Fitdays / OKOK / Renpho</strong>): افتح <em>الإعدادات ← Health Connect</em> وفعّل الوزن والدهون والعضلات.
          </li>
          <li>
            في تطبيق مجاني للربط على أندرويد (زي <strong>Health Connect Webhook</strong> أو <strong>MacroDroid</strong>): الصق رابط المزامنة والمفتاح تحت عشان يبعت البيانات يومياً أوتوماتيك.
          </li>
        </ol>

        {/* Sync Token Controls */}
        <div
          style={{
            padding: 11,
            borderRadius: 13,
            background: 'var(--bg)',
            border: '1px solid var(--hairline)',
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
            <span style={{ fontSize: '0.8rem', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <KeyRound size={14} color="var(--emerald)" />
              {tokenInfo.hasToken ? `المفتاح: ${tokenInfo.tokenPreview}` : 'لسه مفيش مفتاح مزامنة'}
            </span>
            <span className="q-quiet" style={{ fontSize: '0.73rem' }}>
              آخر مزامنة: {formatSyncTime(tokenInfo.lastSyncAt)}
            </span>
          </div>

          {freshToken && (
            <div className="q-note-line" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <span style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--emerald)' }}>
                احفظ المفتاح ده دلوقتي (بيظهر مرة واحدة بس للأمان):
              </span>
              <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                <code className="q-code-box" dir="ltr">{freshToken}</code>
                <button
                  type="button"
                  className="q-btn q-btn-subtle q-btn-sm"
                  onClick={() => copyText('token', freshToken)}
                >
                  {copiedKey === 'token' ? <Check size={14} /> : <Copy size={14} />}
                </button>
              </div>
            </div>
          )}

          {/* Webhook Endpoint URL */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span className="q-quiet" style={{ fontSize: '0.74rem' }}>رابط المزامنة (POST Webhook URL):</span>
            <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
              <code className="q-code-box" dir="ltr">{webhookUrl}</code>
              <button
                type="button"
                className="q-btn q-btn-subtle q-btn-sm"
                aria-label="نسخ رابط المزامنة"
                onClick={() => copyText('url', webhookUrl)}
              >
                {copiedKey === 'url' ? <Check size={14} /> : <Copy size={14} />}
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 2 }}>
            <button
              type="button"
              className="q-btn q-btn-primary q-btn-sm"
              style={{ flex: 1 }}
              disabled={tokenBusy}
              onClick={handleGenerateToken}
            >
              <RefreshCw size={14} />
              <span>{tokenInfo.hasToken ? 'تجديد المفتاح' : 'إنشاء مفتاح مزامنة'}</span>
            </button>
            <button
              type="button"
              className="q-btn q-btn-subtle q-btn-sm"
              onClick={() => copyText('json', samplePayload)}
            >
              {copiedKey === 'json' ? <Check size={14} /> : <Copy size={14} />}
              <span>نسخ قالب JSON</span>
            </button>
            {tokenInfo.hasToken && (
              <button
                type="button"
                className="q-btn q-btn-ghost q-btn-sm"
                style={{ color: 'var(--red)' }}
                disabled={tokenBusy}
                onClick={handleRevokeToken}
                aria-label="إلغاء المفتاح"
              >
                <Trash2 size={14} />
              </button>
            )}
          </div>
        </div>

        {/* Live Quick Sync / Webhook Tester */}
        <button
          type="button"
          className="q-btn q-btn-subtle q-btn-sm q-btn-full"
          style={{ whiteSpace: 'normal', height: 'auto', minHeight: 36, paddingBlock: 7 }}
          onClick={() => setShowQuickPush((p) => !p)}
        >
          <Activity size={14} />
          <span>{showQuickPush ? 'إخفاء الإرسال السريع' : 'إرسال قراءة سريعة / اختبار الربط'}</span>
        </button>

        {showQuickPush && (
          <form
            onSubmit={handleQuickWebhookPush}
            style={{
              padding: 12,
              borderRadius: 14,
              background: 'var(--bg)',
              border: '1px solid var(--hairline)',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            <p className="q-quiet" style={{ fontSize: '0.76rem' }}>
              بتبعت البيانات مباشرة لنفس رابط <code dir="ltr">/api/sync/health</code> عشان تختبر الربط أو تسجّل أرقام اليوم بسرعة:
            </p>
            <div className="q-grid-3">
              <div>
                <label className="q-quiet" style={{ display: 'block', marginBottom: 3 }}>الخطوات</label>
                <input type="number" className="q-input" placeholder="8500" value={qSteps} onChange={(e) => setQSteps(e.target.value)} />
              </div>
              <div>
                <label className="q-quiet" style={{ display: 'block', marginBottom: 3 }}>سعرات الحركة</label>
                <input type="number" className="q-input" placeholder="420" value={qCals} onChange={(e) => setQCals(e.target.value)} />
              </div>
              <div>
                <label className="q-quiet" style={{ display: 'block', marginBottom: 3 }}>متوسط النبض</label>
                <input type="number" className="q-input" placeholder="76" value={qHr} onChange={(e) => setQHr(e.target.value)} />
              </div>
            </div>
            <div className="q-grid-3">
              <div>
                <label className="q-quiet" style={{ display: 'block', marginBottom: 3 }}>الوزن (كجم)</label>
                <input type="number" step="0.1" className="q-input" placeholder="110.5" value={qWeight} onChange={(e) => setQWeight(e.target.value)} />
              </div>
              <div>
                <label className="q-quiet" style={{ display: 'block', marginBottom: 3 }}>الدهون (%)</label>
                <input type="number" step="0.1" className="q-input" placeholder="28.2" value={qFat} onChange={(e) => setQFat(e.target.value)} />
              </div>
              <div>
                <label className="q-quiet" style={{ display: 'block', marginBottom: 3 }}>العضلات (كجم)</label>
                <input type="number" step="0.1" className="q-input" placeholder="64.5" value={qMuscle} onChange={(e) => setQMuscle(e.target.value)} />
              </div>
            </div>
            <button type="submit" className="q-btn q-btn-primary q-btn-sm q-btn-full" disabled={pushBusy}>
              {pushBusy ? 'جاري المزامنة...' : 'مزامنة وحفظ الآن ✓'}
            </button>
          </form>
        )}
      </div>

      {/* 3. One-Tap CSV / JSON Import (Fitdays / OKOK / Renpho / MovingLife / Huawei Health) */}
      <div className="q-card q-card-tight" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <FileSpreadsheet size={17} color="var(--emerald)" />
          <strong style={{ fontSize: '0.92rem' }}>استيراد سجل كامل (CSV / JSON)</strong>
        </div>

        <p className="q-quiet" style={{ lineHeight: 1.65 }}>
          لو عندك سجل قديم على <strong>Fitdays</strong> أو <strong>OKOK</strong> أو <strong>Renpho</strong> أو <strong>Huawei Health</strong>، اعمل Export CSV من التطبيق وارفعه هنا وهيستورد الوزن ونسبة الدهون والعضلات والخطوات تلقائياً.
        </p>

        <input
          ref={csvInputRef}
          type="file"
          accept=".csv,.json,text/csv,application/json"
          style={{ display: 'none' }}
          onChange={handleFileChange}
        />

        <button
          type="button"
          className="q-btn q-btn-subtle q-btn-sm q-btn-full"
          onClick={() => csvInputRef.current?.click()}
        >
          <Upload size={15} /> اختيار ملف CSV أو JSON
        </button>

        {importPreview && (
          importPreview.error ? (
            <div className="q-note-warn" style={{ fontSize: '0.82rem' }}>
              {importPreview.error}
            </div>
          ) : (
            <div
              style={{
                padding: 11,
                borderRadius: 13,
                background: 'var(--emerald-soft)',
                border: '1px solid var(--emerald-border)',
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
              }}
            >
              <div style={{ fontSize: '0.83rem', fontWeight: 600 }}>
                جاهز للاستيراد من {importPreview.detectedSource} ({importPreview.fileName}):
              </div>
              <div className="q-quiet num">
                {importPreview.weightCount > 0 && `• ${importPreview.weightCount} قياس وزن/دهون/عضلات `}
                {importPreview.watchCount > 0 && `• ${importPreview.watchCount} يوم نشاط وساعة`}
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className="q-btn q-btn-primary q-btn-sm"
                  style={{ flex: 1 }}
                  onClick={handleConfirmImport}
                >
                  <Check size={14} /> تأكيد الاستيراد
                </button>
                <button
                  type="button"
                  className="q-btn q-btn-ghost q-btn-sm"
                  onClick={() => setImportPreview(null)}
                >
                  إلغاء
                </button>
              </div>
            </div>
          )
        )}
      </div>
    </div>
  );
}
