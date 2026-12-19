import React, { useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw, Timer, X } from 'lucide-react';

function playSoftChime() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.18);
    gain.gain.setValueAtTime(0.14, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.45);
  } catch {
    // Audio optional
  }
}

export default function TimerBar({
  initialSec = 60,
  label = 'مؤقّت الراحة والثبات',
  autoStartKey = 0,
  floating = false,
  onClose = null,
}) {
  const [secondsLeft, setSecondsLeft] = useState(initialSec);
  const [running, setRunning] = useState(false);
  const [activeLabel, setActiveLabel] = useState(label);
  const intervalRef = useRef(null);

  useEffect(() => {
    if (autoStartKey > 0) {
      setSecondsLeft(initialSec);
      setActiveLabel(label);
      setRunning(true);
    }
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

  const startPreset = (sec, text) => {
    setSecondsLeft(sec);
    setActiveLabel(text);
    setRunning(true);
  };

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  return (
    <div className={`timer-dock ${floating ? 'timer-floating' : ''}`} aria-label="مؤقت التمرين">
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <div
          style={{
            width: 36,
            height: 36,
            borderRadius: 10,
            background: 'rgba(142, 240, 211, 0.14)',
            display: 'grid',
            placeItems: 'center',
            color: '#8ef0d3',
          }}
        >
          <Timer size={18} />
        </div>
        <div>
          <div style={{ fontSize: '0.75rem', color: '#d6d3d1', fontWeight: 700 }}>{activeLabel}</div>
          <div className="timer-readout num">
            {mins}:{secs}
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
        {[30, 45, 60, 90].map((sec) => (
          <button
            key={sec}
            type="button"
            className="btn btn-light btn-sm"
            onClick={() => startPreset(sec, `مؤقّت ${sec} ثانية`)}
          >
            {sec} ث
          </button>
        ))}

        <button
          type="button"
          className="btn btn-accent btn-sm"
          onClick={() => {
            if (secondsLeft === 0) setSecondsLeft(60);
            setRunning((r) => !r);
          }}
        >
          {running ? <Pause size={14} /> : <Play size={14} />}
          {running ? 'إيقاف' : 'ابدأ'}
        </button>

        <button
          type="button"
          className="btn btn-light btn-sm"
          aria-label="تصفير المؤقت"
          onClick={() => {
            setRunning(false);
            setSecondsLeft(initialSec);
          }}
        >
          <RotateCcw size={14} />
        </button>

        {onClose && (
          <button
            type="button"
            className="btn btn-light btn-sm"
            aria-label="إغلاق المؤقت"
            onClick={onClose}
          >
            <X size={14} />
          </button>
        )}
      </div>
    </div>
  );
}
