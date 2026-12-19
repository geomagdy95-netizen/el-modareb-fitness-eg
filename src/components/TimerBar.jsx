import React, { useEffect, useRef, useState } from 'react';
import { Pause, Play, Plus, Timer, X } from 'lucide-react';

function playSoftChime() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.16);
    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.42);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.42);
  } catch {
    // Optional Web Audio chime
  }
}

export default function TimerBar({
  initialSec = 60,
  label = 'راحة',
  autoStartKey = 0,
  onClose,
}) {
  const [secondsLeft, setSecondsLeft] = useState(initialSec);
  const [running, setRunning] = useState(true);
  const [activeLabel, setActiveLabel] = useState(label);
  const intervalRef = useRef(null);

  useEffect(() => {
    setSecondsLeft(initialSec);
    setActiveLabel(label);
    setRunning(true);
  }, [autoStartKey, initialSec, label]);

  useEffect(() => {
    if (!running) return undefined;
    intervalRef.current = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(intervalRef.current);
          setRunning(false);
          playSoftChime();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(intervalRef.current);
  }, [running]);

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  return (
    <div className="q-rest-float" role="status" aria-live="polite" aria-label="مؤقت الراحة">
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
        <Timer size={17} style={{ color: 'var(--emerald)', flexShrink: 0 }} />
        <span
          style={{
            fontSize: '0.8rem',
            fontWeight: 600,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          {secondsLeft === 0 ? 'الراحة خلصت — يلا المجموعة الجاية!' : activeLabel}
        </span>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
        <span
          className="num"
          style={{
            fontSize: '1.05rem',
            fontWeight: 700,
            color: 'var(--emerald)',
            minWidth: 48,
            textAlign: 'center',
          }}
        >
          {mins}:{secs}
        </span>

        <button
          type="button"
          aria-label="زيادة ١٥ ثانية"
          onClick={() => setSecondsLeft((s) => s + 15)}
          style={{
            width: 30,
            height: 30,
            borderRadius: 999,
            background: 'rgba(128,128,128,0.22)',
            display: 'grid',
            placeItems: 'center',
          }}
          title="+١٥ ثانية"
        >
          <Plus size={14} />
        </button>

        <button
          type="button"
          aria-label={running ? 'إيقاف مؤقت' : 'تشغيل'}
          onClick={() => {
            if (secondsLeft === 0) setSecondsLeft(initialSec);
            setRunning((r) => !r);
          }}
          style={{
            width: 30,
            height: 30,
            borderRadius: 999,
            background: 'rgba(128,128,128,0.22)',
            display: 'grid',
            placeItems: 'center',
          }}
        >
          {running ? <Pause size={14} /> : <Play size={14} />}
        </button>

        <button
          type="button"
          aria-label="إغلاق المؤقت"
          onClick={onClose}
          style={{
            width: 30,
            height: 30,
            borderRadius: 999,
            background: 'rgba(128,128,128,0.22)',
            display: 'grid',
            placeItems: 'center',
          }}
        >
          <X size={14} />
        </button>
      </div>
    </div>
  );
}
