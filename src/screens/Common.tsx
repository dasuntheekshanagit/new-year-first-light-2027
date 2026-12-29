import type { JSX, MouseEvent, PointerEvent, WheelEvent } from 'react';
import { useEffect, useRef, useState } from 'react';
import { ASSETS, Branch, ECHO_OPENING, ECHO_QA, ROUTES, Route, VEGA_CAUTION, VOICES } from '../data/content';
import { Feedback, Img, Modal, Speaker, beep, useCheck } from '../components/ui';
import { apiClient, EchoQuestionOption } from '../api/client';
import { isPreviewMode } from '../data/mockApi';
import { playVoice, stopVoice } from '../utils/voice';

export function Choices({ route, onPick }: { route: Route; onPick: (b: Branch) => void }) {
  const [picking, setPicking] = useState(false);
  const handlePick = async (b: Branch) => {
    if (picking) return;
    setPicking(true);
    if (!isPreviewMode()) {
      try {
        if (route === 'CONTACT') {
          await apiClient.submitChallenge('CONTACT_ECHO', { acknowledged: true });
        }
        await apiClient.selectBranch(b);
      } catch {
        setPicking(false);
        return;
      }
    }
    onPick(b);
  };
  return (
    <div className="choices">
      {ROUTES[route].branches.map(([b, label]) => (
        <button key={b} className="btn gold" disabled={picking} onClick={() => handlePick(b)}>{label}</button>
      ))}
    </div>
  );
}

/* Hotspot boxes are % of the 16:9 photograph (office-corrupted.jpeg). */
const SPOTS = [
  { id: 'door', x: 75, y: 27, w: 10, h: 50, cx: 80, cy: 52, title: 'Reflected Door', label: 'Door in the mirror is open, the real door is closed' },
  { id: 'clock', x: 86, y: 27, w: 9, h: 16, cx: 90.5, cy: 35, title: 'Reflected Clock', label: 'Mirror clock reads 00:01, the real clock reads 23:59' },
  { id: 'card', x: 87, y: 63, w: 7, h: 9, cx: 90.5, cy: 67.5, title: 'Ghost Access Card', label: 'Blue access card exists only in the reflection' },
];

const OfficeArt = () => (
  <svg viewBox="0 0 400 260" preserveAspectRatio="none" className="office">
    <rect width="400" height="260" fill="#0d1a30" /><rect y="200" width="400" height="60" fill="#09111f" />
    <rect x="212" y="12" width="176" height="212" fill="#163257" stroke="#8fdcff" strokeWidth="4" />
    {/* real room */}
    <rect x="18" y="45" width="66" height="150" fill="#3b2d27" stroke="#8a6c57" strokeWidth="3" /><circle cx="73" cy="122" r="3" fill="#ffc861" />
    <circle cx="146" cy="47" r="23" fill="#dfe8f2" /><text x="146" y="52" textAnchor="middle" className="clk">23:59</text>
    <rect x="92" y="172" width="108" height="12" fill="#5b4636" /><path d="M100 184v40M192 184v40" stroke="#5b4636" strokeWidth="6" />
    <rect x="160" y="158" width="14" height="14" fill="#8a94a6" />
    {/* reflection */}
    <rect x="292" y="45" width="62" height="150" fill="#03060c" /><path d="M354 45l20 10v134l-20 6z" fill="#3b2d27" stroke="#8a6c57" />
    <circle cx="250" cy="47" r="23" fill="#dfe8f2" /><text x="250" y="52" textAnchor="middle" className="clk">00:01</text>
    <rect x="215" y="180" width="102" height="12" fill="#5b4636" /><rect x="229" y="174" width="34" height="8" rx="1" fill="#2f9bff" />
    <rect x="231" y="158" width="14" height="14" fill="#8a94a6" opacity="0" />
  </svg>
);

function Lens({ commonCompleted, onBranch }: { commonCompleted?: boolean; onBranch: (b: Branch) => void }) {
  const [found, setFound] = useState<string[]>(() => (commonCompleted ? SPOTS.map((s) => s.id) : []));
  const [miss, setMiss] = useState(false);
  const [confirmed, setConfirmed] = useState(!!commonCompleted);
  const [cursor, setCursor] = useState<{ x: number; y: number; active: boolean }>({ x: 50, y: 50, active: false });
  const [ping, setPing] = useState<{ id: number; x: number; y: number; hit: boolean } | null>(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const dragRef = useRef<{ active: boolean; moved: boolean; startX: number; startY: number; origX: number; origY: number }>({
    active: false, moved: false, startX: 0, startY: 0, origX: 0, origY: 0,
  });
  const done = found.length === 3;

  const clampPan = (nx: number, ny: number, z: number) => {
    const limit = ((z - 1) / z) * 50;
    return {
      x: Math.max(-limit, Math.min(limit, nx)),
      y: Math.max(-limit, Math.min(limit, ny)),
    };
  };

  const changeZoom = (next: number) => {
    const z = Math.max(1, Math.min(3, +(next).toFixed(2)));
    setZoom(z);
    setPan((p) => (z === 1 ? { x: 0, y: 0 } : clampPan(p.x, p.y, z)));
  };

  const triggerPing = (x: number, y: number, hit: boolean) => {
    setPing({ id: Date.now(), x, y, hit });
  };

  const markSpot = async (id: string, x: number, y: number) => {
    if (found.includes(id)) return;
    triggerPing(x, y, true);
    const next = [...found, id];
    setFound(next);
    if (next.length === 3) {
      if (!isPreviewMode()) {
        try {
          await apiClient.submitChallenge('LENS_ANOMALIES', {
            selectedHotspots: ['MIRROR_DOOR', 'MIRROR_CLOCK', 'REFLECTED_BLUE_CARD'],
          });
        } catch {
          return;
        }
      }
      setConfirmed(true);
    }
  };

  const handlePhotoClick = (e: MouseEvent<HTMLDivElement>) => {
    if (dragRef.current.moved) {
      dragRef.current.moved = false;
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setMiss(true);
    triggerPing(x, y, false);
    beep(240);
  };

  const handleMove = (e: MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setCursor({
      x: ((e.clientX - rect.left) / rect.width) * 100,
      y: ((e.clientY - rect.top) / rect.height) * 100,
      active: true,
    });
  };

  const handleWheel = (e: WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    changeZoom(zoom + (e.deltaY < 0 ? 0.35 : -0.35));
  };

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (zoom <= 1) return;
    dragRef.current = { active: true, moved: false, startX: e.clientX, startY: e.clientY, origX: pan.x, origY: pan.y };
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active || zoom <= 1) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    if (Math.hypot(dx, dy) > 4) dragRef.current.moved = true;
    const px = ((dx / rect.width) * 100) / zoom;
    const py = ((dy / rect.height) * 100) / zoom;
    setPan(clampPan(dragRef.current.origX + px, dragRef.current.origY + py, zoom));
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
  };

  return (
    <>
      <div className="lens-toolbar">
        <span className="lens-zoom-label">OPTICAL ZOOM: <strong>{zoom.toFixed(1)}×</strong></span>
        <div className="lens-zoom-controls">
          <button type="button" className="ghost" aria-label="Zoom out" disabled={zoom <= 1} onClick={() => changeZoom(zoom - 0.5)}>−</button>
          <button type="button" className="ghost" aria-label="Reset zoom" disabled={zoom === 1} onClick={() => changeZoom(1)}>1×</button>
          <button type="button" className="ghost" aria-label="Zoom in" disabled={zoom >= 3} onClick={() => changeZoom(zoom + 0.5)}>+</button>
        </div>
      </div>
      <div
        className={`photo panel lens-stage ${zoom > 1 ? 'zoomed' : ''}`}
        onWheel={handleWheel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onMouseLeave={() => { dragRef.current.active = false; setCursor((c) => ({ ...c, active: false })); }}
      >
        <div
          className="lens-canvas"
          style={{ transform: `scale(${zoom}) translate(${pan.x}%, ${pan.y}%)` }}
          onMouseMove={handleMove}
          onClick={handlePhotoClick}
        >
          <Img src={ASSETS.office} alt="Recovered office photograph" className="fill"><OfficeArt /></Img>
          {cursor.active && (
            <div className="lens-reticle" style={{ left: `${cursor.x}%`, top: `${cursor.y}%`, transform: `translate(-50%, -50%) scale(${1 / zoom})` }} aria-hidden="true" />
          )}
          {ping && (
            <span
              key={ping.id}
              className={`scan-ping ${ping.hit ? 'hit' : 'miss'}`}
              style={{ left: `${ping.x}%`, top: `${ping.y}%` }}
              aria-hidden="true"
            />
          )}
          {SPOTS.map((s) => {
            const isFound = found.includes(s.id);
            return (
              <button
                key={s.id}
                type="button"
                className={`hotspot ${isFound ? 'found' : ''}`}
                style={{ left: `${s.x}%`, top: `${s.y}%`, width: `${s.w}%`, height: `${s.h}%` }}
                aria-label={isFound ? `Logged anomaly: ${s.label}` : 'Inspect photograph area'}
                onClick={(e) => {
                  e.stopPropagation();
                  if (dragRef.current.moved) { dragRef.current.moved = false; return; }
                  setMiss(false);
                  beep(isFound ? 520 : 760);
                  markSpot(s.id, s.cx, s.cy);
                }}
              >
                {isFound && <span className="spot-badge">✓</span>}
              </button>
            );
          })}
        </div>
      </div>
      <div className="lens-hud">
        <p role="status" className={`feedback ${done ? 'ok' : miss ? 'error' : ''}`}>
          {done ? '✓ ALL 3 ANOMALIES LOGGED' : miss ? `✕ Nothing irregular detected · ${found.length}/3` : `Examine the photograph · ${found.length}/3 logged`}
        </p>
        <div className="anomaly-dots" aria-hidden="true">
          {[0, 1, 2].map((i) => <i key={i} className={i < found.length ? 'on' : ''} />)}
        </div>
      </div>
      {zoom > 1 && <p className="help lens-pan-hint">Drag to pan while zoomed · Scroll or use + / − to adjust.</p>}
      {found.length > 0 && (
        <ul className="found-list cards">
          {SPOTS.filter((s) => found.includes(s.id)).map((s) => (
            <li key={s.id}><strong>{s.title}:</strong> {s.label}.</li>
          ))}
        </ul>
      )}
      {confirmed && <Choices route="LENS" onPick={onBranch} />}
    </>
  );
}

type FreqFrame = { id: string; src: string; alt: string; fallbackArt: JSX.Element };

const FREQ_FRAMES: FreqFrame[] = [
  { id: 'C', src: ASSETS.signalFrameC, alt: 'Intercepted transmission frame', fallbackArt: <><path d="M40 46V18M28 46h24M27 10q13-12 26 0" /><circle cx="40" cy="17" r="6" className="green" /></> },
  { id: 'A', src: ASSETS.signalFrameA, alt: 'Intercepted transmission frame', fallbackArt: <><rect x="44" y="10" width="28" height="32" rx="3" /><circle cx="24" cy="26" r="8" /><path d="M32 26h18m-6 0v7" /></> },
  { id: 'D', src: ASSETS.signalFrameD, alt: 'Intercepted transmission frame', fallbackArt: <path d="M4 25q9-30 18 0t18 0 18 0 18 0" /> },
  { id: 'B', src: ASSETS.signalFrameB, alt: 'Intercepted transmission frame', fallbackArt: <><circle cx="40" cy="27" r="17" /><path d="M40 27l9-11M14 22q4-16 20-18m-7-2l8 2-4 7" /></> },
];

/* Exact % bounding boxes of the 5 slots at the bottom of final-wave-form.jpeg (2688×1512). */
const WAVE_SLOTS = [
  { left: 8.89, width: 14.36 },
  { left: 25.87, width: 14.27 },
  { left: 42.82, width: 14.27 },
  { left: 59.84, width: 14.25 },
  { left: 76.71, width: 14.34 },
];

function ZoomModal({ frame, onClose }: { frame: FreqFrame; onClose: () => void }) {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const dragRef = useRef<{ active: boolean; startX: number; startY: number; origX: number; origY: number }>({
    active: false, startX: 0, startY: 0, origX: 0, origY: 0,
  });

  const clampPan = (nx: number, ny: number, z: number) => {
    const limit = ((z - 1) / z) * 50;
    return { x: Math.max(-limit, Math.min(limit, nx)), y: Math.max(-limit, Math.min(limit, ny)) };
  };

  const changeZoom = (next: number) => {
    const z = Math.max(1, Math.min(4, +(next).toFixed(2)));
    setZoom(z);
    setPan((p) => (z === 1 ? { x: 0, y: 0 } : clampPan(p.x, p.y, z)));
  };

  const handleWheel = (e: WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    changeZoom(zoom + (e.deltaY < 0 ? 0.35 : -0.35));
  };

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (zoom <= 1) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = { active: true, startX: e.clientX, startY: e.clientY, origX: pan.x, origY: pan.y };
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active || zoom <= 1) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    const px = ((dx / rect.width) * 100) / zoom;
    const py = ((dy / rect.height) * 100) / zoom;
    setPan(clampPan(dragRef.current.origX + px, dragRef.current.origY + py, zoom));
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
  };

  return (
    <Modal title="Inspect Transmission Frame" onClose={onClose} className="zoom-modal">
      <div className="lens-toolbar">
        <span className="lens-zoom-label">ZOOM: <strong>{zoom.toFixed(1)}×</strong></span>
        <div className="lens-zoom-controls">
          <button type="button" className="ghost" aria-label="Zoom out" disabled={zoom <= 1} onClick={() => changeZoom(zoom - 0.5)}>−</button>
          <button type="button" className="ghost" aria-label="Reset zoom" disabled={zoom === 1} onClick={() => changeZoom(1)}>1×</button>
          <button type="button" className="ghost" aria-label="Zoom in" disabled={zoom >= 4} onClick={() => changeZoom(zoom + 0.5)}>+</button>
        </div>
      </div>
      <div
        className={`zoom-modal-stage ${zoom > 1 ? 'zoomed' : ''}`}
        onWheel={handleWheel}
        onClick={() => { if (zoom === 1) changeZoom(2); }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      >
        <div className="zoom-modal-canvas" style={{ transform: `scale(${zoom}) translate(${pan.x}%, ${pan.y}%)` }}>
          <Img src={frame.src} alt={frame.alt} className="fill">
            <svg viewBox="0 0 80 50" className="frame" aria-hidden="true">{frame.fallbackArt}</svg>
          </Img>
        </div>
      </div>
      <p className="help freq-help">
        {zoom > 1 ? 'Drag to pan · Scroll or use + / − to zoom.' : 'Click image, scroll, or use + / − to zoom in.'}
      </p>
    </Modal>
  );
}

function WaveformOverlay({ restored }: { restored: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const clarityRef = useRef(restored ? 1 : 0);
  const targetRef = useRef(restored ? 1 : 0);

  useEffect(() => {
    targetRef.current = restored ? 1 : 0;
  }, [restored]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    let phase = 0;
    let last = performance.now();

    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      phase += dt;

      // Smoothly interpolate distortion -> clean sine wave
      const target = targetRef.current;
      clarityRef.current += (target - clarityRef.current) * (reduced ? 1 : Math.min(1, dt * 2.8));
      if (Math.abs(target - clarityRef.current) < 0.002) clarityRef.current = target;
      const c = clarityRef.current;
      const noise = 1 - c;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cw = canvas.clientWidth;
      const ch = canvas.clientHeight;
      if (canvas.width !== Math.round(cw * dpr) || canvas.height !== Math.round(ch * dpr)) {
        canvas.width = Math.max(1, Math.round(cw * dpr));
        canvas.height = Math.max(1, Math.round(ch * dpr));
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cw, ch);

      const midY = ch / 2;
      const baseAmp = ch * 0.22;
      const steps = Math.max(180, Math.round(cw / 2));

      const sampleY = (t: number, time: number, extraJitter: number) => {
        // Clean target sine wave (3 full cycles smoothly traveling across the screen)
        const clean = Math.sin(t * Math.PI * 6 - time * 2.6) * baseAmp;
        // Distorted harmonics + jagged spikes + static jitter
        const h1 = Math.sin(t * Math.PI * 15 + time * 5.2) * ch * 0.14;
        const h2 = Math.sin(t * Math.PI * 31 - time * 9.1) * ch * 0.09;
        const h3 = Math.cos(t * Math.PI * 57 + time * 13.7) * ch * 0.055;
        const spike = Math.pow(Math.abs(Math.sin(t * Math.PI * 7.3 + time * 3.4)), 14)
          * Math.sign(Math.sin(t * 91.7 + time * 11)) * ch * 0.28;
        const jitter = (Math.sin(t * 213.3 + time * 47.0) + Math.cos(t * 347.1 - time * 31.0)) * ch * 0.032 * extraJitter;
        // Edge fade so wave enters/exits cleanly inside the screen brackets
        const env = Math.min(1, t * 14, (1 - t) * 14);
        return midY + (clean + (h1 + h2 + h3 + spike + jitter) * noise) * env;
      };

      // Secondary ghost / harmonic echo trace
      ctx.save();
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const x = t * cw;
        const y = sampleY(t, phase - 0.14, 1.4);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = `rgba(79, 216, 255, ${0.18 + c * 0.12})`;
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.restore();

      // Main outer glow stroke
      ctx.save();
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const x = t * cw;
        const y = sampleY(t, phase, 1.0);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      const glowGrad = ctx.createLinearGradient(0, 0, cw, 0);
      glowGrad.addColorStop(0, '#4fd8ff');
      glowGrad.addColorStop(0.5, c > 0.5 ? '#b8f4ff' : '#7ae3ff');
      glowGrad.addColorStop(1, '#4fd8ff');

      ctx.strokeStyle = glowGrad;
      ctx.lineWidth = 5.5;
      ctx.globalAlpha = 0.28 + c * 0.16;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.shadowColor = '#4fd8ff';
      ctx.shadowBlur = 16;
      ctx.stroke();

      // Crisp core stroke
      ctx.globalAlpha = 1;
      ctx.lineWidth = 2.2 + c * 0.5;
      ctx.shadowBlur = 8;
      ctx.strokeStyle = c > 0.7 ? '#d8f9ff' : '#80e6ff';
      ctx.stroke();
      ctx.restore();

      if (!reduced) {
        raf = requestAnimationFrame(draw);
      }
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className={`freq-waveform ${restored ? 'is-restored' : 'is-distorted'}`}
      aria-hidden="true"
    />
  );
}

function Frequency({ commonCompleted, onBranch }: { commonCompleted?: boolean; onBranch: (b: Branch) => void }) {
  const [done, setDone] = useState(!!commonCompleted);
  const [placed, setPlaced] = useState<(string | null)[]>([null, null, null, null]);
  const [picked, setPicked] = useState<string | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const [dragOverSlot, setDragOverSlot] = useState<number | null>(null);
  const [inspectFrame, setInspectFrame] = useState<FreqFrame | null>(null);
  const { status, submit, reset } = useCheck('FREQUENCY', () => setDone(true));
  const locked = status === 'ok' || status === 'loading' || !!commonCompleted;
  const restored = done || status === 'ok' || !!commonCompleted;

  const byId = (id: string) => FREQ_FRAMES.find((f) => f.id === id)!;
  const pool = FREQ_FRAMES.filter((f) => !placed.includes(f.id));

  const place = (slot: number, id: string | null) => {
    if (locked || slot < 0 || slot > 3) return;
    reset();
    setPicked(null);
    setDragId(null);
    setDragOverSlot(null);
    beep(id ? 620 : 380, 90);
    setPlaced((prev) => {
      const next = prev.map((x) => (x === id ? null : x));
      if (id) {
        const from = prev.indexOf(id);
        if (from >= 0) next[from] = prev[slot];
      }
      next[slot] = id;
      return next;
    });
  };

  const togglePick = (id: string) => {
    if (locked) return;
    beep(480, 60);
    setPicked((cur) => (cur === id ? null : id));
  };

  return (
    <div className="freq-wrap">
      <figure className="freq-console-frame">
        <div className="freq-console" aria-label="Waveform console with 5 slots">
          <img src={ASSETS.finalWaveForm} alt="Waveform display console" className="freq-console-bg" draggable={false} />
          <WaveformOverlay restored={restored} />

          {[0, 1, 2, 3].map((slotIdx) => {
            const box = WAVE_SLOTS[slotIdx];
            const id = placed[slotIdx];
            const frame = id ? byId(id) : null;
            const isPicked = !!id && picked === id;
            const isOver = dragOverSlot === slotIdx;
            const canPlacePicked = !!picked && picked !== id;

            return (
              <div
                key={slotIdx}
                className={`freq-slot ${frame ? 'is-filled' : ''} ${canPlacePicked ? 'is-ready' : ''} ${isOver ? 'is-drag-over' : ''} ${isPicked ? 'is-picked' : ''}`}
                style={{ left: `${box.left}%`, width: `${box.width}%` }}
                onDragOver={(e) => {
                  if (locked) return;
                  e.preventDefault();
                  if (dragOverSlot !== slotIdx) setDragOverSlot(slotIdx);
                }}
                onDragLeave={() => { if (dragOverSlot === slotIdx) setDragOverSlot(null); }}
                onDrop={(e) => {
                  e.preventDefault();
                  const droppedId = dragId ?? e.dataTransfer.getData('text/plain');
                  if (droppedId) place(slotIdx, droppedId);
                }}
              >
                {frame ? (
                  <div
                    className="freq-placed"
                    draggable={!locked}
                    role="button"
                    tabIndex={locked ? -1 : 0}
                    aria-label={`Slot ${slotIdx + 1}: placed frame. ${canPlacePicked ? 'Click to swap with selected frame.' : 'Click to select or drag to move.'}`}
                    onDragStart={(e) => {
                      setDragId(frame.id);
                      setPicked(null);
                      e.dataTransfer.effectAllowed = 'move';
                      e.dataTransfer.setData('text/plain', frame.id);
                    }}
                    onDragEnd={() => { setDragId(null); setDragOverSlot(null); }}
                    onClick={() => {
                      if (canPlacePicked) place(slotIdx, picked);
                      else togglePick(frame.id);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        if (canPlacePicked) place(slotIdx, picked);
                        else togglePick(frame.id);
                      }
                    }}
                  >
                    <Img src={frame.src} alt={frame.alt} className="fill">
                      <svg viewBox="0 0 80 50" className="frame" aria-hidden="true">{frame.fallbackArt}</svg>
                    </Img>
                    <div className="freq-placed-actions" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        className="freq-mini-btn"
                        aria-label={`Zoom frame in slot ${slotIdx + 1}`}
                        onClick={() => setInspectFrame(frame)}
                      >
                        ⊕
                      </button>
                      <button
                        type="button"
                        className="freq-mini-btn remove"
                        aria-label={`Remove frame from slot ${slotIdx + 1}`}
                        disabled={locked}
                        onClick={() => place(slotIdx, null)}
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    className="freq-slot-target"
                    disabled={locked}
                    aria-label={canPlacePicked ? `Place selected frame in slot ${slotIdx + 1}` : `Empty slot ${slotIdx + 1}`}
                    onClick={() => { if (picked) place(slotIdx, picked); }}
                  >
                    <span className="freq-slot-num">{slotIdx + 1}</span>
                    {canPlacePicked && <span className="freq-slot-hint">PLACE</span>}
                  </button>
                )}
              </div>
            );
          })}

          <div
            className="freq-slot freq-slot-scan"
            style={{ left: `${WAVE_SLOTS[4].left}%`, width: `${WAVE_SLOTS[4].width}%` }}
            aria-label="Slot 5 scanning"
          >
            <span className="freq-scan-beam" aria-hidden="true" />
            <span className="freq-scan-ring" aria-hidden="true" />
            <span className="freq-scan-text">LOADING...</span>
          </div>
        </div>
      </figure>

      {!commonCompleted && (
        <div className="freq-tray" aria-label="Available transmission frames">
          {pool.length ? pool.map((f) => {
            const isPicked = picked === f.id;
            return (
              <div
                key={f.id}
                className={`freq-card ${isPicked ? 'picked' : ''} ${dragId === f.id ? 'dragging' : ''}`}
                draggable={!locked}
                role="button"
                tabIndex={locked ? -1 : 0}
                aria-pressed={isPicked}
                aria-label={`Transmission frame. ${isPicked ? 'Selected. Choose a slot on the waveform console above.' : 'Click to select or drag to a slot.'}`}
                onDragStart={(e) => {
                  setDragId(f.id);
                  setPicked(null);
                  e.dataTransfer.effectAllowed = 'move';
                  e.dataTransfer.setData('text/plain', f.id);
                }}
                onDragEnd={() => { setDragId(null); setDragOverSlot(null); }}
                onClick={() => togglePick(f.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    togglePick(f.id);
                  }
                }}
              >
                <span className="freq-card-media">
                  <Img src={f.src} alt={f.alt} className="fill">
                    <svg viewBox="0 0 80 50" className="frame" aria-hidden="true">{f.fallbackArt}</svg>
                  </Img>
                </span>
                <div className="freq-card-bar">
                  <span className="freq-card-state">{isPicked ? 'SELECTED' : 'DRAG / SELECT'}</span>
                  <button
                    type="button"
                    className="freq-zoom-btn"
                    aria-label="Zoom transmission frame"
                    onClick={(e) => { e.stopPropagation(); setInspectFrame(f); }}
                    onDragStart={(e) => e.preventDefault()}
                  >
                    ZOOM
                  </button>
                </div>
              </div>
            );
          }) : (
            <p className="help freq-tray-empty">All 4 frames placed.</p>
          )}
        </div>
      )}

      {!commonCompleted ? (
        <div className="freq-actions">
          <button
            type="button"
            className="btn"
            disabled={placed.includes(null) || locked}
            onClick={() => submit(placed.join(','))}
          >
            CONFIRM ORDER
          </button>
          <Feedback status={status} ok="SIGNAL PARTIALLY RESTORED" />
        </div>
      ) : (
        <p role="status" className="feedback ok">✓ SIGNAL PARTIALLY RESTORED</p>
      )}

      {done && <Choices route="FREQUENCY" onPick={onBranch} />}
      {inspectFrame && <ZoomModal frame={inspectFrame} onClose={() => setInspectFrame(null)} />}
    </div>
  );
}

type EchoChatRole = 'echo' | 'user' | 'vega' | 'system';
type EchoChatMessage = {
  id: string;
  role: EchoChatRole;
  sender: string;
  avatar?: string;
  text: string;
};

type TrustOutcome = null | 'insufficient' | 'busted' | 'granted';

function avatarForRole(role: EchoChatRole): string | undefined {
  if (role === 'echo') return ASSETS.echo;
  if (role === 'vega') return ASSETS.vega;
  return undefined;
}

function Contact({ commonCompleted, onBranch }: { commonCompleted?: boolean; onBranch: (b: Branch) => void }) {
  const [queue, setQueue] = useState<EchoChatMessage[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [typedLen, setTypedLen] = useState(0);
  const [questionSequence, setQuestionSequence] = useState<string[]>([]);
  const [nextQuestions, setNextQuestions] = useState<EchoQuestionOption[]>([]);
  const [statusLabel, setStatusLabel] = useState('CONNECTING...');
  const [hasProof, setHasProof] = useState(false);
  const [canDecide, setCanDecide] = useState(false);
  const [loading, setLoading] = useState(true);
  const [requestError, setRequestError] = useState<string | null>(null);
  const [outcomeMessage, setOutcomeMessage] = useState<string | null>(null);
  const [trustOutcome, setTrustOutcome] = useState<TrustOutcome>(null);
  const [picking, setPicking] = useState(false);
  const logRef = useRef<HTMLDivElement>(null);

  const reducedMotion = useRef(
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );

  const currentMsg = queue[activeIndex];
  const isTyping = !!currentMsg && typedLen < currentMsg.text.length;
  const isBusted = trustOutcome === 'busted';
  const showChoices = canDecide;

  const loadInitialChannel = async () => {
    setLoading(true);
    setRequestError(null);
    setTrustOutcome(null);
    setOutcomeMessage(null);
    try {
      const res = await apiClient.echoStep([]);
      setQuestionSequence(res.askedIds);
      setNextQuestions(res.nextQuestions);
      setHasProof(res.hasProof);
      setCanDecide(res.canDecide);
      setStatusLabel(res.statusLabel);
      setQueue(
        res.messages.map((m) => ({
          ...m,
          avatar: avatarForRole(m.role),
        })),
      );
      setActiveIndex(0);
      setTypedLen(0);
    } catch {
      setRequestError('Unable to reach the TCB communication backend. Make sure the backend server is running.');
      setStatusLabel('OFFLINE');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInitialChannel();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Type out the active message character by character
  useEffect(() => {
    if (!currentMsg) return;
    if (reducedMotion.current) {
      setTypedLen(currentMsg.text.length);
      if (activeIndex < queue.length - 1) {
        setActiveIndex((i) => i + 1);
        setTypedLen(0);
      }
      return;
    }

    if (typedLen < currentMsg.text.length) {
      const char = currentMsg.text[typedLen];
      const baseSpeed = currentMsg.role === 'user' ? 16 : currentMsg.role === 'system' ? 18 : 21;
      const pause = char === '.' || char === '?' || char === '!' ? 140 : char === ',' ? 70 : 0;
      const timer = window.setTimeout(() => {
        setTypedLen((len) => len + 1);
      }, baseSpeed + pause);
      return () => clearTimeout(timer);
    }

    if (activeIndex < queue.length - 1) {
      const timer = window.setTimeout(() => {
        setActiveIndex((i) => i + 1);
        setTypedLen(0);
      }, 320);
      return () => clearTimeout(timer);
    }
  }, [currentMsg, typedLen, activeIndex, queue.length]);

  // Keep monitor scrolled to the newest message
  useEffect(() => {
    const el = logRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [activeIndex, typedLen, queue.length]);

  // Play matching voice clip when an ECHO or Vega line starts typing
  useEffect(() => {
    if (!currentMsg) return;
    const text = currentMsg.text.trim();
    const voiceMap: Record<string, string> = {
      [ECHO_OPENING]: VOICES.echoOpening,
      [ECHO_QA[0][1]]: VOICES.echoQaTrust,
      [ECHO_QA[1][1]]: VOICES.echoQaChronos,
      [ECHO_QA[2][1]]: VOICES.echoQaWho,
      [VEGA_CAUTION]: VOICES.vegaCaution,
    };
    const match = voiceMap[text];
    if (match) playVoice(match);
  }, [activeIndex, currentMsg?.text]);

  useEffect(() => () => stopVoice(), []);

  const appendMessages = (additions: EchoChatMessage[]) => {
    if (additions.length === 0) return;
    const prevLen = queue.length;
    setQueue((prev) => [...prev, ...additions]);
    if (!isTyping && activeIndex === prevLen - 1) {
      setActiveIndex(prevLen);
      setTypedLen(0);
    }
  };

  const askQuestion = async (option: EchoQuestionOption) => {
    if (loading || isBusted) return;
    beep(option.target === 'vega' ? 640 : 520, 70);
    setLoading(true);
    setRequestError(null);
    setTrustOutcome(null);
    setOutcomeMessage(null);

    const nextSeq = [...questionSequence, option.id];
    try {
      const res = await apiClient.echoStep(nextSeq);
      setQuestionSequence(res.askedIds);
      setNextQuestions(res.nextQuestions);
      setHasProof(res.hasProof);
      setCanDecide(res.canDecide);
      setStatusLabel(res.statusLabel);
      appendMessages(
        res.latestMessages.map((m) => ({
          ...m,
          id: `${m.id}-${res.askedIds.length}`,
          avatar: avatarForRole(m.role),
        })),
      );
    } catch {
      setRequestError('Transmission interrupted. Could not reach the backend.');
    } finally {
      setLoading(false);
    }
  };

  const rebootChannel = () => {
    beep(420, 120);
    loadInitialChannel();
  };

  const commitBranch = async (b: Branch) => {
    if (picking || loading) return;
    const choice = b === 'TRUST' ? 'TRUST' : 'VERIFY';

    setPicking(true);
    setRequestError(null);

    try {
      const decision = await apiClient.echoDecide(questionSequence, choice);
      if (decision.outcome === 'busted') {
        beep(180, 260);
        setTrustOutcome('busted');
        setOutcomeMessage(decision.message);
        appendMessages([
          {
            id: `sys-busted-${Date.now()}`,
            role: 'system',
            sender: 'TCB SECURITY TRACE',
            text: decision.message,
          },
        ]);
        setPicking(false);
        return;
      }
      if (decision.outcome === 'insufficient') {
        beep(280, 140);
        setTrustOutcome('insufficient');
        setOutcomeMessage(decision.message);
        appendMessages([
          {
            id: `sys-insufficient-${Date.now()}`,
            role: 'system',
            sender: 'TCB PROTOCOL ALERT',
            text: decision.message,
          },
        ]);
        setPicking(false);
        return;
      }

      setTrustOutcome(b === 'TRUST' ? 'granted' : null);

      if (!isPreviewMode()) {
        if (!commonCompleted) {
          await apiClient.submitChallenge('CONTACT_ECHO', { acknowledged: true });
        }
        await apiClient.selectBranch(b);
      }
      onBranch(b);
    } catch {
      setRequestError('Failed to verify decision with the backend.');
      setPicking(false);
    }
  };

  const visibleMessages = queue.slice(0, activeIndex + 1);

  return (
    <div className="echo-contact">
      <figure className="echo-monitor-frame panel">
        <div
          className={`echo-monitor-stage ${isBusted ? 'is-busted' : ''}`}
          aria-label="ECHO holographic communication monitor"
        >
          <img
            src={ASSETS.echoIntro}
            alt="Holographic monitor inside the TCB communication room"
            className="echo-monitor-bg"
            draggable={false}
          />
          <div className="echo-monitor-screen" role="log" aria-live="polite" aria-label="ECHO transmission log">
            <div className="echo-monitor-header">
              <span className="echo-monitor-title">
                <span className={`live ${isBusted ? 'is-alert' : ''}`} aria-hidden="true" />
                {isBusted ? 'TRACE LOCKED · BUSTED' : isTyping ? 'INCOMING TRANSMISSION' : 'CHANNEL OPEN · ECHO'}
              </span>
              <span className={`echo-monitor-status ${hasProof && !isBusted ? 'is-proof' : ''}`}>
                {isBusted ? 'LOCKOUT' : isTyping ? 'TYPING...' : statusLabel}
              </span>
            </div>

            <div className="echo-monitor-log" ref={logRef}>
              {visibleMessages.map((msg, idx) => {
                const isCurrent = idx === activeIndex;
                const displayText = isCurrent ? msg.text.slice(0, typedLen) : msg.text;
                const showCursor = isCurrent && isTyping;
                return (
                  <div key={msg.id} className={`echo-msg echo-msg-${msg.role}`}>
                    {msg.avatar && (
                      <img
                        src={msg.avatar}
                        alt={msg.sender}
                        className={`echo-msg-avatar echo-avatar-${msg.role}`}
                      />
                    )}
                    <div className="echo-msg-body">
                      <span className="echo-msg-sender">{msg.sender}</span>
                      <p className="echo-msg-text">
                        {displayText}
                        {showCursor && <span className="echo-cursor" aria-hidden="true" />}
                      </p>
                    </div>
                  </div>
                );
              })}
              {visibleMessages.length === 0 && loading && (
                <p className="echo-msg-text">Establishing encrypted link...</p>
              )}
            </div>
          </div>
        </div>
      </figure>

      {requestError && (
        <div className="panel echo-busted-card" role="alert">
          <p className="feedback error">{requestError}</p>
          <button type="button" className="btn ghost" onClick={loadInitialChannel}>
            RETRY CONNECTION
          </button>
        </div>
      )}

      {isBusted ? (
        <div className="panel echo-busted-card" role="alert">
          <p className="eyebrow echo-busted-title">⚠ Security Lockout · You Are Busted</p>
          <p className="lead">{outcomeMessage}</p>
          <div className="choices">
            <button type="button" className="btn" onClick={rebootChannel}>
              REBOOT CHANNEL &amp; RETRY
            </button>
            <button
              type="button"
              className="btn ghost"
              disabled={picking}
              onClick={() => commitBranch('VERIFY')}
            >
              SALVAGE: VERIFY THE RECORDS
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="echo-questions" role="group" aria-label="Ask ECHO or Director Vega a question">
            <p className="eyebrow echo-q-label">
              {loading && nextQuestions.length === 0
                ? 'Loading channel...'
                : nextQuestions.length > 0
                  ? 'Choose your next question'
                  : 'All leads exhausted · Make your decision'}
            </p>
            {nextQuestions.length > 0 && (
              <div className="chips">
                {nextQuestions.map((opt) => {
                  const isVega = opt.target === 'vega';
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      className={`echo-q-chip ${isVega ? 'is-vega' : ''}`}
                      disabled={loading}
                      onClick={() => askQuestion(opt)}
                    >
                      <span className="echo-q-badge">{isVega ? 'VEGA' : 'ECHO'}</span>
                      <span>{opt.question}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {trustOutcome === 'insufficient' && outcomeMessage && (
            <p className="feedback error echo-outcome-note" role="alert">
              {outcomeMessage}
            </p>
          )}

          {showChoices && (
            <div className="choices">
              {ROUTES.CONTACT.branches.map(([b, label]) => (
                <button
                  key={b}
                  type="button"
                  className="btn gold"
                  disabled={picking || loading}
                  onClick={() => commitBranch(b)}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}

export function CommonPuzzle({ route, commonCompleted, onBranch }: { route: Route; commonCompleted?: boolean; onBranch: (b: Branch) => void }) {
  if (route === 'LENS') return <Lens commonCompleted={commonCompleted} onBranch={onBranch} />;
  if (route === 'FREQUENCY') return <Frequency commonCompleted={commonCompleted} onBranch={onBranch} />;
  return <Contact commonCompleted={commonCompleted} onBranch={onBranch} />;
}
