/**
 * Smart Scale (Web Bluetooth) & Health Export (Fitdays / OKOK / Renpho / Huawei Health)
 * Parsing and State Merge Utilities for Qawam
 */

import { getTodayKey } from './storage';

export function isWebBluetoothSupported() {
  return typeof navigator !== 'undefined' && typeof navigator.bluetooth?.requestDevice === 'function';
}

function parseStandardWeightMeasurement(dataView) {
  if (!dataView || dataView.byteLength < 3) return null;
  const flags = dataView.getUint8(0);
  const isImperial = (flags & 0x01) !== 0;
  const raw = dataView.getUint16(1, true);
  if (!raw || raw === 0xffff) return null;
  const kg = isImperial ? (raw * 0.01) * 0.45359237 : raw * 0.005;
  if (kg < 25 || kg > 260) return null;
  return { weightKg: Number(kg.toFixed(1)), stabilized: true };
}

function parseStandardBodyComp(dataView) {
  if (!dataView || dataView.byteLength < 4) return null;
  const flags = dataView.getUint16(0, true);
  const isImperial = (flags & 0x0001) !== 0;
  const fatRaw = dataView.getUint16(2, true);
  const res = {};
  if (fatRaw > 0 && fatRaw < 800) {
    res.bodyFatPct = Number((fatRaw * 0.1).toFixed(1));
  }
  // Optional weight / muscle fields vary by bitmask; keep safe
  if (dataView.byteLength >= 6 && (flags & 0x0400) !== 0) {
    const wRaw = dataView.getUint16(dataView.byteLength - 2, true);
    const kg = isImperial ? wRaw * 0.01 * 0.45359237 : wRaw * 0.005;
    if (kg >= 25 && kg <= 260) res.weightKg = Number(kg.toFixed(1));
  }
  return Object.keys(res).length > 0 ? res : null;
}

function parseVendorScaleFrame(dataView) {
  if (!dataView || dataView.byteLength < 6) return null;
  const bytes = new Uint8Array(dataView.buffer, dataView.byteOffset, dataView.byteLength);

  // QN-Scale / Fitdays / Renpho / IComon protocol (0x10 weight frame)
  if (bytes[0] === 0x10 && bytes.length >= 6) {
    const raw = (bytes[3] << 8) | bytes[4];
    const stabilized = bytes[5] === 1 || bytes[5] === 0x01;
    // Scale factor can be 100 (0.01 kg) or 20 (0.05 kg)
    let kg = raw / 100;
    if (kg < 25 || kg > 260) kg = raw / 10;
    if (kg >= 25 && kg <= 260) {
      return { weightKg: Number(kg.toFixed(1)), stabilized };
    }
  }

  // Chipsea / OKOK / MovingLife common frames (0xCA / 0xAC / 0xCF)
  if ((bytes[0] === 0xca || bytes[0] === 0xac || bytes[0] === 0xcf) && bytes.length >= 6) {
    const candidates = [
      ((bytes[2] << 8) | bytes[3]) / 100,
      ((bytes[3] << 8) | bytes[4]) / 100,
      ((bytes[4] << 8) | bytes[5]) / 100,
      ((bytes[2] << 8) | bytes[3]) / 10,
      ((bytes[3] << 8) | bytes[4]) / 10,
    ];
    const match = candidates.find((v) => v >= 30 && v <= 250);
    if (match) {
      const stabilized = bytes[1] === 0x00 || bytes[1] === 0x01 || bytes[bytes.length - 1] === 0x00;
      return { weightKg: Number(match.toFixed(1)), stabilized };
    }
  }

  // Generic 16-bit big-endian fallback check on bytes [1..2] or [2..3]
  const fallbackCandidates = [
    ((bytes[1] << 8) | bytes[2]) / 100,
    ((bytes[2] << 8) | bytes[3]) / 100,
  ];
  const fb = fallbackCandidates.find((v) => v >= 35 && v <= 220);
  if (fb) {
    return { weightKg: Number(fb.toFixed(1)), stabilized: false };
  }

  return null;
}

/**
 * Connect to a Bluetooth Smart Scale via Web Bluetooth API (Android Chrome / Desktop Chrome)
 */
export async function connectBluetoothScale({ onStatus, onReading }) {
  if (!isWebBluetoothSupported()) {
    throw new Error('المتصفح ده لا يدعم البلوتوث المباشر. افتح قَوَام من Google Chrome على أندرويد.');
  }

  onStatus?.('اختار الميزان من قائمة البلوتوث واقف عليه...');

  const device = await navigator.bluetooth.requestDevice({
    acceptAllDevices: true,
    optionalServices: [
      0x181d, // Standard Weight Scale
      0x181b, // Standard Body Composition
      0xfff0, // Fitdays / Renpho / QN-Scale / IComon
      0xffe0, // OKOK / Chipsea
      0xffb0, // MovingLife / Yunmai variants
      '0000fff0-0000-1000-8000-00805f9b34fb',
      '0000ffe0-0000-1000-8000-00805f9b34fb',
      '0000ffb0-0000-1000-8000-00805f9b34fb',
    ],
  });

  const deviceName = device.name || 'ميزان بلوتوث';
  onStatus?.(`جاري الاتصال بـ ${deviceName}...`);

  const server = await device.gatt.connect();
  const activeChars = [];

  const serviceUuids = [0x181d, 0x181b, 0xfff0, 0xffe0, 0xffb0];
  let attachedAny = false;

  for (const svcUuid of serviceUuids) {
    try {
      const service = await server.getPrimaryService(svcUuid);
      const chars = await service.getCharacteristics();
      for (const ch of chars) {
        if (!ch.properties.notify && !ch.properties.indicate) continue;
        const uuidLower = String(ch.uuid || '').toLowerCase();
        const handler = (event) => {
          const dv = event.target.value;
          let parsed = null;
          if (uuidLower.includes('2a9d')) {
            parsed = parseStandardWeightMeasurement(dv);
          } else if (uuidLower.includes('2a9c')) {
            parsed = parseStandardBodyComp(dv);
          } else {
            parsed = parseVendorScaleFrame(dv) || parseStandardWeightMeasurement(dv);
          }
          if (parsed && (parsed.weightKg || parsed.bodyFatPct)) {
            onReading?.({ ...parsed, deviceName });
          }
        };
        ch.addEventListener('characteristicvaluechanged', handler);
        await ch.startNotifications();
        activeChars.push({ ch, handler });
        attachedAny = true;
      }
    } catch {
      // Service not present on this specific scale model — continue probing others
    }
  }

  if (!attachedAny) {
    try {
      device.gatt.disconnect();
    } catch {
      // ignore
    }
    throw new Error(
      `اتصلنا بـ "${deviceName}" بس الميزان بيستخدم بروتوكول مشفر. استخدم مزامنة Health Connect أو استيراد ملف CSV من تطبيق الميزان.`
    );
  }

  onStatus?.(`متصل بـ ${deviceName} — اقف على الميزان وثبّت جسمك ثواني...`);

  const disconnect = () => {
    activeChars.forEach(({ ch, handler }) => {
      try {
        ch.removeEventListener('characteristicvaluechanged', handler);
        ch.stopNotifications().catch(() => {});
      } catch {
        // ignore
      }
    });
    try {
      if (device.gatt.connected) device.gatt.disconnect();
    } catch {
      // ignore
    }
  };

  return { deviceName, disconnect };
}

/* ============================================================================
 * Smart CSV & JSON Importer (Fitdays / OKOK / Renpho / MovingLife / Huawei Health)
 * ============================================================================ */

function normalizeDateKey(raw) {
  if (!raw) return null;
  const s = String(raw).trim().replace(/^["']|["']$/g, '');
  if (!s) return null;

  // YYYY-MM-DD or YYYY/MM/DD or YYYY.MM.DD
  let m = s.match(/(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
  if (m) {
    const y = Number(m[1]);
    const mo = String(Number(m[2])).padStart(2, '0');
    const d = String(Number(m[3])).padStart(2, '0');
    if (y >= 2015 && y <= 2035) return `${y}-${mo}-${d}`;
  }

  // DD/MM/YYYY or MM/DD/YYYY (assume DD/MM/YYYY for Egypt if first part > 12, else check Date)
  m = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})/);
  if (m) {
    const a = Number(m[1]);
    const b = Number(m[2]);
    const y = Number(m[3]);
    if (y >= 2015 && y <= 2035) {
      const day = a > 12 ? a : b > 12 ? b : a;
      const month = a > 12 ? b : b > 12 ? a : b;
      return `${y}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    }
  }

  const parsed = new Date(s);
  if (!Number.isNaN(parsed.getTime())) {
    const y = parsed.getFullYear();
    const mo = String(parsed.getMonth() + 1).padStart(2, '0');
    const d = String(parsed.getDate()).padStart(2, '0');
    if (y >= 2015 && y <= 2035) return `${y}-${mo}-${d}`;
  }

  return null;
}

function parseNumericCell(raw) {
  if (raw === null || raw === undefined) return null;
  const cleaned = String(raw)
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/,/g, '.')
    .match(/-?\d+(\.\d+)?/);
  if (!cleaned) return null;
  const n = parseFloat(cleaned[0]);
  return Number.isFinite(n) ? n : null;
}

function splitCsvLine(line, delimiter) {
  const out = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === delimiter && !inQuotes) {
      out.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur.trim());
  return out;
}

export function parseHealthImportText(rawText, fileName = '') {
  const text = String(rawText || '').replace(/^\uFEFF/, '').trim();
  if (!text) {
    return { records: [], weightCount: 0, watchCount: 0, error: 'الملف فاضي.' };
  }

  // 1. Try JSON first
  if (text.startsWith('{') || text.startsWith('[')) {
    try {
      const parsed = JSON.parse(text);
      const list = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed.records)
        ? parsed.records
        : Array.isArray(parsed.data)
        ? parsed.data
        : [parsed];

      const records = [];
      for (const item of list) {
        if (!item || typeof item !== 'object') continue;
        const date = normalizeDateKey(item.date || item.timestamp || item.time) || getTodayKey();
        const weightKg = parseNumericCell(item.weightKg ?? item.weight_kg ?? item.weight);
        const bodyFatPct = parseNumericCell(item.bodyFatPct ?? item.body_fat_pct ?? item.bodyFat ?? item.body_fat);
        const muscleMassKg = parseNumericCell(item.muscleMassKg ?? item.muscle_mass_kg ?? item.muscleMass ?? item.muscle_mass);
        const steps = parseNumericCell(item.steps ?? item.stepCount ?? item.step_count);
        const activeCalories = parseNumericCell(item.activeCalories ?? item.active_calories ?? item.calories);
        const heartRateAvg = parseNumericCell(item.heartRateAvg ?? item.heart_rate ?? item.heartRate ?? item.hr);
        const restingHr = parseNumericCell(item.restingHr ?? item.resting_hr);

        if (weightKg || bodyFatPct || muscleMassKg || steps !== null || activeCalories !== null || heartRateAvg) {
          records.push({
            date,
            ...(weightKg && weightKg >= 30 && weightKg <= 260 ? { weightKg: Number(weightKg.toFixed(1)) } : {}),
            ...(bodyFatPct && bodyFatPct >= 3 && bodyFatPct <= 70 ? { bodyFatPct: Number(bodyFatPct.toFixed(1)) } : {}),
            ...(muscleMassKg && muscleMassKg >= 10 && muscleMassKg <= 130 ? { muscleMassKg: Number(muscleMassKg.toFixed(1)) } : {}),
            ...(steps !== null && steps >= 0 ? { steps: Math.round(steps) } : {}),
            ...(activeCalories !== null && activeCalories >= 0 ? { activeCalories: Math.round(activeCalories) } : {}),
            ...(heartRateAvg && heartRateAvg >= 30 && heartRateAvg <= 230 ? { heartRateAvg: Math.round(heartRateAvg) } : {}),
            ...(restingHr && restingHr >= 30 && restingHr <= 150 ? { restingHr: Math.round(restingHr) } : {}),
            source: item.source || 'json_import',
          });
        }
      }

      if (records.length === 0) {
        return { records: [], weightCount: 0, watchCount: 0, error: 'ملف JSON مش فيه حقول وزن أو خطوات معروفة.' };
      }

      return {
        records,
        weightCount: records.filter((r) => r.weightKg).length,
        watchCount: records.filter((r) => r.steps !== undefined || r.activeCalories !== undefined || r.heartRateAvg !== undefined).length,
        detectedSource: 'ملف JSON',
        error: null,
      };
    } catch {
      return { records: [], weightCount: 0, watchCount: 0, error: 'صيغة ملف JSON غير صالحة.' };
    }
  }

  // 2. Parse CSV (Fitdays, Renpho, OKOK, MovingLife, Huawei Health)
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  if (lines.length < 2) {
    return { records: [], weightCount: 0, watchCount: 0, error: 'الملف مفيهوش سطور بيانات كافية.' };
  }

  const firstLine = lines[0];
  const delimiter =
    (firstLine.match(/;/g) || []).length > (firstLine.match(/,/g) || []).length
      ? ';'
      : (firstLine.match(/\t/g) || []).length > (firstLine.match(/,/g) || []).length
      ? '\t'
      : ',';

  const headers = splitCsvLine(firstLine, delimiter).map((h) => h.toLowerCase());
  const findCol = (patterns) =>
    headers.findIndex((h) => patterns.some((p) => h.includes(p)));

  const colDate = findCol(['time', 'date', 'تاريخ', 'الوقت', 'التاريخ']);
  const colWeight = findCol(['weight', 'الوزن', 'وزن']);
  const colFat = findCol(['body fat', 'bodyfat', 'fat(', 'fat %', 'fat_pct', 'نسبة الدهون', 'الدهون']);
  const colMuscle = findCol(['muscle mass', 'skeletal muscle', 'muscle(', 'muscle_mass', 'الكتلة العضلية', 'العضلات']);
  const colSteps = findCol(['steps', 'step count', 'step_count', 'الخطوات', 'خطوات']);
  const colCals = findCol(['active cal', 'calories', 'burned', 'السعرات', 'سعرات']);
  const colHr = findCol(['heart rate', 'avg hr', 'heart_rate', 'النبض', 'نبض']);

  const weightIsLb = colWeight >= 0 && (headers[colWeight].includes('lb') || headers[colWeight].includes('pound'));
  const muscleIsPct = colMuscle >= 0 && (headers[colMuscle].includes('%') || headers[colMuscle].includes('rate'));

  const recordsByDate = new Map();

  for (let i = 1; i < lines.length; i++) {
    const cols = splitCsvLine(lines[i], delimiter);
    if (cols.length < 2) continue;

    const date = (colDate >= 0 ? normalizeDateKey(cols[colDate]) : null) || normalizeDateKey(cols[0]);
    if (!date) continue;

    let weightKg = colWeight >= 0 ? parseNumericCell(cols[colWeight]) : null;
    if (weightKg !== null && weightIsLb) weightKg = weightKg * 0.45359237;
    if (weightKg !== null && (weightKg < 30 || weightKg > 260)) weightKg = null;

    let bodyFatPct = colFat >= 0 ? parseNumericCell(cols[colFat]) : null;
    if (bodyFatPct !== null && (bodyFatPct < 3 || bodyFatPct > 70)) bodyFatPct = null;

    let muscleMassKg = colMuscle >= 0 ? parseNumericCell(cols[colMuscle]) : null;
    if (muscleMassKg !== null && muscleIsPct && weightKg) {
      muscleMassKg = (weightKg * muscleMassKg) / 100;
    }
    if (muscleMassKg !== null && (muscleMassKg < 10 || muscleMassKg > 130)) muscleMassKg = null;

    const steps = colSteps >= 0 ? parseNumericCell(cols[colSteps]) : null;
    const activeCalories = colCals >= 0 ? parseNumericCell(cols[colCals]) : null;
    const heartRateAvg = colHr >= 0 ? parseNumericCell(cols[colHr]) : null;

    if (
      weightKg === null &&
      bodyFatPct === null &&
      muscleMassKg === null &&
      steps === null &&
      activeCalories === null &&
      heartRateAvg === null
    ) {
      continue;
    }

    const prev = recordsByDate.get(date) || { date, source: 'csv_import' };
    if (weightKg !== null) prev.weightKg = Number(weightKg.toFixed(1));
    if (bodyFatPct !== null) prev.bodyFatPct = Number(bodyFatPct.toFixed(1));
    if (muscleMassKg !== null) prev.muscleMassKg = Number(muscleMassKg.toFixed(1));
    if (steps !== null && steps >= 0 && steps <= 200000) prev.steps = Math.round(steps);
    if (activeCalories !== null && activeCalories >= 0 && activeCalories <= 10000) {
      prev.activeCalories = Math.round(activeCalories);
    }
    if (heartRateAvg !== null && heartRateAvg >= 30 && heartRateAvg <= 230) {
      prev.heartRateAvg = Math.round(heartRateAvg);
    }
    recordsByDate.set(date, prev);
  }

  const records = Array.from(recordsByDate.values()).sort((a, b) => a.date.localeCompare(b.date));
  if (records.length === 0) {
    return {
      records: [],
      weightCount: 0,
      watchCount: 0,
      error: 'لم يتم التعرف على أعمدة الوزن أو الخطوات في الملف. تأكد إن الملف CSV مصدّر من Fitdays أو OKOK أو Renpho أو Huawei Health.',
    };
  }

  const lowerName = String(fileName || '').toLowerCase();
  const detectedSource = lowerName.includes('fitday')
    ? 'Fitdays'
    : lowerName.includes('renpho')
    ? 'Renpho'
    : lowerName.includes('okok')
    ? 'OKOK'
    : lowerName.includes('huawei')
    ? 'Huawei Health'
    : 'ملف CSV';

  return {
    records,
    weightCount: records.filter((r) => r.weightKg).length,
    watchCount: records.filter((r) => r.steps !== undefined || r.activeCalories !== undefined || r.heartRateAvg !== undefined).length,
    detectedSource,
    error: null,
  };
}

/**
 * Merge synced/imported records cleanly into Qawam state without losing existing logs
 */
export function mergeHealthRecordsIntoState(prevState, records) {
  const dailyLogs = { ...(prevState.dailyLogs || {}) };
  const bodyEntries = Array.isArray(prevState.bodyEntries) ? [...prevState.bodyEntries] : [];
  const nowIso = new Date().toISOString();

  for (const rec of records || []) {
    if (!rec || !rec.date) continue;
    const dateKey = rec.date;
    const source = rec.source || 'device_sync';

    if (
      rec.steps !== undefined ||
      rec.activeCalories !== undefined ||
      rec.heartRateAvg !== undefined ||
      rec.restingHr !== undefined
    ) {
      const cur = dailyLogs[dateKey] || {};
      dailyLogs[dateKey] = {
        ...cur,
        ...(rec.steps !== undefined ? { steps: Math.round(rec.steps) } : {}),
        ...(rec.activeCalories !== undefined ? { activeCalories: Math.round(rec.activeCalories) } : {}),
        ...(rec.heartRateAvg !== undefined ? { heartRateAvg: Math.round(rec.heartRateAvg) } : {}),
        ...(rec.restingHr !== undefined ? { restingHr: Math.round(rec.restingHr) } : {}),
        lastDeviceSyncAt: nowIso,
        lastDeviceSource: source,
      };
    }

    if (rec.weightKg || rec.bodyFatPct || rec.muscleMassKg) {
      const existingIdx = bodyEntries.findIndex((e) => e.date === dateKey && e.id !== 'baseline');
      if (existingIdx >= 0) {
        bodyEntries[existingIdx] = {
          ...bodyEntries[existingIdx],
          ...(rec.weightKg ? { weightKg: rec.weightKg } : {}),
          ...(rec.bodyFatPct ? { bodyFatPct: rec.bodyFatPct } : {}),
          ...(rec.muscleMassKg ? { muscleMassKg: rec.muscleMassKg } : {}),
          source,
        };
      } else if (rec.weightKg) {
        bodyEntries.push({
          id: `dev_${dateKey}_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
          date: dateKey,
          weightKg: rec.weightKg,
          bodyFatPct: rec.bodyFatPct || null,
          muscleMassKg: rec.muscleMassKg || null,
          waistCm: null,
          shoulderPain: null,
          backTightness: null,
          energy: null,
          notes:
            source === 'bluetooth_scale'
              ? 'قراءة بلوتوث مباشرة من الميزان'
              : 'مستورد من الميزان الذكي',
          source,
        });
      }
    }
  }

  return {
    ...prevState,
    dailyLogs,
    bodyEntries,
  };
}
