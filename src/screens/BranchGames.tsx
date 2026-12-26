import { useEffect, useRef, useState } from 'react';
import { ASSETS, Branch } from '../data/content';
import { Feedback, Img, Modal, beep, useCheck } from '../components/ui';

const MIRRORS = [
  { id: 'A', src: ASSETS.mirrorA, label: 'EXHIBIT A' },
  { id: 'B', src: ASSETS.mirrorB, label: 'EXHIBIT B' },
  { id: 'C', src: ASSETS.mirrorC, label: 'EXHIBIT C' },
];

function Mirror({ onSolved }: { onSolved: () => void }) {
  const [sel, setSel] = useState('');
  const [inspectSrc, setInspectSrc] = useState<{ label: string; src: string } | null>(null);
  const { status, submit, reset } = useCheck('MIRROR', onSolved);
  return (
    <>
      <section className="panel mirror-ref">
        <div className="row between">
          <strong className="eyebrow">Reference · Recovered Office</strong>
          <button type="button" className="ghost mirror-inspect-btn" onClick={() => setInspectSrc({ label: 'Recovered Office Photograph', src: ASSETS.office })}>
            ENLARGE
          </button>
        </div>
        <button type="button" className="mirror-ref-img" onClick={() => setInspectSrc({ label: 'Recovered Office Photograph', src: ASSETS.office })} aria-label="Enlarge recovered office photograph">
          <Img src={ASSETS.office} alt="Recovered office photograph for visual comparison" className="fill" />
        </button>
      </section>

      <div className="mirrors-grid">
        {MIRRORS.map((m) => (
          <div key={m.id} className={`mirror-card panel ${sel === m.id ? 'selected' : ''}`}>
            <button
              type="button"
              className="mirror-card-img"
              onClick={() => setInspectSrc({ label: m.label, src: m.src })}
              aria-label={`Inspect ${m.label}`}
            >
              <Img src={m.src} alt={m.label} className="fill" />
              <span className="zoom-chip">ZOOM</span>
            </button>
            <div className="row between mirror-card-foot">
              <strong>{m.label}</strong>
              <button
                type="button"
                className={sel === m.id ? 'btn gold' : 'ghost'}
                aria-pressed={sel === m.id}
                onClick={() => { setSel(m.id); reset(); }}
              >
                {sel === m.id ? 'SELECTED' : 'CHOOSE'}
              </button>
            </div>
          </div>
        ))}
      </div>

      <button
        type="button"
        className="btn"
        disabled={!sel || status === 'loading' || status === 'ok'}
        onClick={() => submit(sel)}
      >
        {sel ? `CONFIRM EXHIBIT ${sel}` : 'SELECT AN EXHIBIT'}
      </button>
      <Feedback status={status} ok="Match verified." error="Inconsistency detected. Compare the exhibit carefully against the reference photograph." />

      {inspectSrc && (
        <Modal title={inspectSrc.label} onClose={() => setInspectSrc(null)}>
          <div className="photo panel">
            <Img src={inspectSrc.src} alt={inspectSrc.label} className="fill" />
          </div>
        </Modal>
      )}
    </>
  );
}

const RADIO_TARGET = [7, 2, 0, 2] as const;
const RADIO_INITIAL = [1, 5, 4, 8];

function dialDistance(a: number, b: number): number {
  const diff = Math.abs(((a % 10) + 10) % 10 - b);
  return Math.min(diff, 10 - diff);
}

function RadioDial({
  index,
  value,
  disabled,
  onChange,
}: {
  index: number;
  value: number;
  disabled: boolean;
  onChange: (next: number) => void;
}) {
  const dragRef = useRef<{ startY: number; startVal: number } | null>(null);

  const step = (delta: number) => {
    if (disabled) return;
    const next = (((value + delta) % 10) + 10) % 10;
    onChange(next);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (disabled) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = { startY: e.clientY, startVal: value };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!dragRef.current || disabled) return;
    const deltaSteps = Math.round((dragRef.current.startY - e.clientY) / 18);
    const next = (((dragRef.current.startVal + deltaSteps) % 10) + 10) % 10;
    if (next !== value) onChange(next);
  };

  const handlePointerUp = () => {
    dragRef.current = null;
  };

  const angle = value * 36; // 0..9 mapped smoothly around 360°

  return (
    <div className="radio-dial-unit">
      <span className="radio-dial-label">DIAL 0{index + 1}</span>
      <button
        type="button"
        className="radio-knob-btn"
        disabled={disabled}
        aria-label={`Dial ${index + 1}, position ${value}`}
        aria-valuemin={0}
        aria-valuemax={9}
        aria-valuenow={value}
        role="spinbutton"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onWheel={(e) => {
          if (disabled) return;
          e.preventDefault();
          step(e.deltaY < 0 ? 1 : -1);
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowUp' || e.key === 'ArrowRight') {
            e.preventDefault();
            step(1);
          } else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') {
            e.preventDefault();
            step(-1);
          }
        }}
      >
        <svg viewBox="0 0 120 120" className="radio-knob-svg" aria-hidden="true">
          <circle cx="60" cy="60" r="54" className="knob-outer-ring" />
          {Array.from({ length: 10 }, (_, d) => {
            const rad = ((d * 36 - 90) * Math.PI) / 180;
            const x1 = 60 + Math.cos(rad) * 44;
            const y1 = 60 + Math.sin(rad) * 44;
            const x2 = 60 + Math.cos(rad) * 51;
            const y2 = 60 + Math.sin(rad) * 51;
            const tx = 60 + Math.cos(rad) * 35;
            const ty = 60 + Math.sin(rad) * 35;
            const active = d === value;
            return (
              <g key={d}>
                <line
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  className={active ? 'knob-tick active' : 'knob-tick'}
                />
                <text
                  x={tx}
                  y={ty}
                  textAnchor="middle"
                  dominantBaseline="central"
                  className={active ? 'knob-num active' : 'knob-num'}
                >
                  {d}
                </text>
              </g>
            );
          })}
          <circle cx="60" cy="60" r="24" className="knob-cap" />
          <g transform={`rotate(${angle} 60 60)`} className="knob-rotor">
            <line x1="60" y1="60" x2="60" y2="39" className="knob-needle" />
            <circle cx="60" cy="41" r="3" className="knob-dot" />
          </g>
        </svg>
      </button>
      <div className="radio-dial-controls">
        <button
          type="button"
          className="ghost radio-step-btn"
          aria-label={`Decrease dial ${index + 1}`}
          disabled={disabled}
          onClick={() => step(-1)}
        >
          −
        </button>
        <output className="radio-dial-digit" aria-live="polite">{value}</output>
        <button
          type="button"
          className="ghost radio-step-btn"
          aria-label={`Increase dial ${index + 1}`}
          disabled={disabled}
          onClick={() => step(1)}
        >
          +
        </button>
      </div>
    </div>
  );
}

function Radio({ onSolved }: { onSolved: () => void }) {
  const [dials, setDials] = useState<number[]>(RADIO_INITIAL);
  const [locked, setLocked] = useState(false);
  const [playingAudio, setPlayingAudio] = useState(false);
  const [noiseOn, setNoiseOn] = useState(false);
  const [userMutedNoise, setUserMutedNoise] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const noiseCtxRef = useRef<{
    ctx: AudioContext;
    gain: GainNode;
    filter: BiquadFilterNode;
    humGain: GainNode;
    source: AudioBufferSourceNode;
    hum: OscillatorNode;
  } | null>(null);

  // Use a no-op callback so the screen stays mounted while the intercepted audio plays!
  const { status, submit, reset } = useCheck('RADIO', () => {});

  // Overall signal clarity: 0 (heavy distortion) -> 1 (perfect 7202 lock)
  const distances = dials.map((v, i) => dialDistance(v, RADIO_TARGET[i]));
  const totalDist = distances.reduce((acc, d) => acc + d, 0); // max possible = 20
  const linearClarity = 1 - totalDist / 20;
  const clarity = Math.pow(Math.max(0, Math.min(1, linearClarity)), 1.35);
  const distortion = 1 - clarity;
  const strength = Math.round(6 + clarity * 94);
  const isAligned = totalDist === 0;

  // Refs for smooth animation inside requestAnimationFrame without restarting the loop
  const metricsRef = useRef({ clarity, distortion, distances, locked, playingAudio });
  metricsRef.current = { clarity, distortion, distances, locked, playingAudio };

  // Start / stop procedural radio static noise via Web Audio API
  const startStaticNoise = () => {
    if (locked || noiseCtxRef.current) return;
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      const bufferSize = ctx.sampleRate * 2;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        // Pinkish/crackly static noise
        const white = Math.random() * 2 - 1;
        const crackle = Math.random() > 0.996 ? (Math.random() * 2 - 1) * 1.8 : 0;
        data[i] = Math.max(-1, Math.min(1, white * 0.55 + crackle));
      }
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1400;
      filter.Q.value = 0.7;

      const gain = ctx.createGain();
      gain.gain.value = 0.08 * (1 - metricsRef.current.clarity * 0.92);

      // Subtle detuned carrier hum that settles cleanly when tuned
      const hum = ctx.createOscillator();
      hum.type = 'sine';
      hum.frequency.value = 260;
      const humGain = ctx.createGain();
      humGain.gain.value = 0.012;

      source.connect(filter).connect(gain).connect(ctx.destination);
      hum.connect(humGain).connect(ctx.destination);
      source.start();
      hum.start();
      noiseCtxRef.current = { ctx, gain, filter, humGain, source, hum };
      setNoiseOn(true);
    } catch {
      // AudioContext blocked or unavailable
    }
  };

  const stopStaticNoise = () => {
    const n = noiseCtxRef.current;
    if (!n) return;
    noiseCtxRef.current = null;
    try {
      n.source.stop();
      n.hum.stop();
      n.ctx.close();
    } catch {
      // ignore close errors
    }
    setNoiseOn(false);
  };

  // Continuously shape the static sound as the user turns the knobs
  useEffect(() => {
    const n = noiseCtxRef.current;
    if (!n) return;
    const now = n.ctx.currentTime;
    const targetNoiseGain = locked ? 0 : Math.max(0.004, 0.14 * Math.pow(distortion, 1.15));
    n.gain.gain.setTargetAtTime(targetNoiseGain, now, 0.08);
    n.filter.frequency.setTargetAtTime(900 + distortion * 1700, now, 0.1);
    n.filter.Q.setTargetAtTime(0.6 + clarity * 1.4, now, 0.1);
    n.hum.frequency.setTargetAtTime(220 + distortion * 420, now, 0.08);
    n.humGain.gain.setTargetAtTime(locked ? 0 : 0.008 + clarity * 0.01, now, 0.1);
  }, [distortion, clarity, locked]);

  useEffect(() => {
    return () => {
      stopStaticNoise();
      if (audioRef.current) {
        audioRef.current.pause();
      }
    };
  }, []);

  // Live oscilloscope animation rendered directly on the radio monitor screen
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let phase = 0;

    const render = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const targetW = Math.max(1, Math.round(rect.width * dpr));
      const targetH = Math.max(1, Math.round(rect.height * dpr));
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      const w = canvas.width;
      const h = canvas.height;
      const midY = h / 2;
      const { clarity: cl, distortion: dist, distances: ds, locked: isLocked, playingAudio: isPlaying } = metricsRef.current;

      ctx.clearRect(0, 0, w, h);

      // Subtle CRT monitor tint
      const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
      bgGrad.addColorStop(0, `rgba(4, 14, 24, ${0.42 + dist * 0.12})`);
      bgGrad.addColorStop(0.5, `rgba(8, 28, 42, ${0.28 + cl * 0.08})`);
      bgGrad.addColorStop(1, `rgba(4, 14, 24, ${0.45 + dist * 0.12})`);
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      // Subtle center baseline
      ctx.strokeStyle = isLocked ? 'rgba(255, 200, 97, 0.25)' : 'rgba(79, 216, 255, 0.16)';
      ctx.lineWidth = Math.max(1, dpr);
      ctx.beginPath();
      ctx.moveTo(0, midY);
      ctx.lineTo(w, midY);
      ctx.stroke();

      // Static snow specks proportional to distortion
      if (!isLocked && dist > 0.03) {
        const specks = Math.round(dist * 140);
        for (let i = 0; i < specks; i++) {
          const sx = Math.random() * w;
          const sy = Math.random() * h;
          const sw = (1 + Math.random() * 3.5) * dpr;
          const alpha = (0.08 + Math.random() * 0.35) * dist;
          ctx.fillStyle = Math.random() > 0.85 ? `rgba(255, 130, 110, ${alpha})` : `rgba(170, 235, 255, ${alpha})`;
          ctx.fillRect(sx, sy, sw, Math.max(1, dpr));
        }

        // Occasional horizontal glitch tear bars when very distorted
        if (dist > 0.32 && Math.random() < dist * 0.35) {
          const gy = Math.random() * h;
          const gh = (1 + Math.random() * 4) * dpr;
          ctx.fillStyle = `rgba(255, 123, 123, ${0.18 * dist})`;
          ctx.fillRect(0, gy, w, gh);
        }
      }

      // Compute primary waveform — smooths gradually as each dial approaches its target digit
      const points = 160;
      phase += isLocked ? (isPlaying ? 0.11 : 0.055) : 0.045 + dist * 0.16;

      // Secondary ghost wave for depth (fades into harmony as clarity rises)
      ctx.beginPath();
      for (let i = 0; i <= points; i++) {
        const t = i / points;
        const x = t * w;
        const segIdx = Math.min(3, Math.floor(t * 4));
        const localDist = ds[segIdx] / 5;
        const ampEnv = Math.sin(t * Math.PI);
        const cleanY = Math.sin(t * Math.PI * 6 - phase * 0.85) * h * 0.24 * (0.35 + 0.65 * ampEnv);
        const noiseY = (Math.sin(i * 1.9 + phase * 6.5) + (Math.random() - 0.5) * 2.2) * h * 0.24 * localDist;
        const y = midY + cleanY * (0.3 + 0.7 * cl) + noiseY * dist;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = isLocked ? 'rgba(255, 200, 97, 0.38)' : `rgba(255, 123, 123, ${0.12 + dist * 0.42})`;
      ctx.lineWidth = Math.max(1.2, 1.5 * dpr);
      ctx.stroke();

      // Primary glowing wave
      ctx.beginPath();
      for (let i = 0; i <= points; i++) {
        const t = i / points;
        const x = t * w;
        const segIdx = Math.min(3, Math.floor(t * 4));
        const localDist = ds[segIdx] / 5;
        const ampEnv = Math.sin(t * Math.PI);
        const audioBoost = isLocked && isPlaying ? 1 + Math.sin(phase * 1.7 + t * 14) * 0.22 : 1;
        const smoothWave = Math.sin(t * Math.PI * 6 - phase) * h * 0.26 * (0.45 + 0.55 * ampEnv) * audioBoost;
        const jaggedNoise =
          (Math.sin(t * 85 + phase * 5.2) * 0.5 +
            Math.cos(t * 140 - phase * 7.8) * 0.35 +
            (Math.random() - 0.5) * 1.4) *
          h *
          0.3 *
          (0.35 * dist + 0.65 * localDist);
        const y = midY + smoothWave * (0.25 + 0.75 * cl) + jaggedNoise * dist;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }

      const waveColor = isLocked
        ? '#ffd36e'
        : cl > 0.78
          ? '#6ee7ff'
          : cl > 0.45
            ? '#4fd8ff'
            : '#ff907a';
      ctx.strokeStyle = waveColor;
      ctx.lineWidth = Math.max(2, (isLocked ? 3.2 : 2.3) * dpr);
      ctx.shadowColor = waveColor;
      ctx.shadowBlur = (isLocked ? 18 : 10 + cl * 8) * dpr;
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Subtle CRT scanlines
      ctx.fillStyle = 'rgba(0, 0, 0, 0.14)';
      const stepY = Math.max(3, Math.round(4 * dpr));
      for (let sy = 0; sy < h; sy += stepY) {
        ctx.fillRect(0, sy, w, Math.max(1, dpr));
      }

      // Corner HUD readout directly on the monitor
      const fontSize = Math.max(10, Math.round(h * 0.08));
      ctx.font = `700 ${fontSize}px monospace`;
      ctx.textBaseline = 'top';
      ctx.fillStyle = isLocked ? 'rgba(255, 211, 110, 0.92)' : 'rgba(130, 224, 255, 0.85)';
      ctx.fillText(
        isLocked ? 'SIGNAL LOCKED · INTERCEPT ACTIVE' : `SIGNAL CLARITY ${strength}%`,
        w * 0.025,
        h * 0.06,
      );
      ctx.textAlign = 'right';
      ctx.fillStyle = isLocked ? 'rgba(255, 211, 110, 0.9)' : dist > 0.55 ? 'rgba(255, 130, 115, 0.9)' : 'rgba(130, 224, 255, 0.85)';
      ctx.fillText(
        isLocked ? (isPlaying ? '▶ PLAYING AUDIO' : '● READY') : dist > 0.6 ? 'HEAVY DISTORTION' : dist > 0.25 ? 'TUNING...' : 'NEAR LOCK',
        w * 0.975,
        h * 0.06,
      );
      ctx.textAlign = 'left';

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const updateDial = (idx: number, nextVal: number) => {
    if (locked) return;
    reset();
    if (!userMutedNoise && !noiseCtxRef.current) {
      startStaticNoise();
    }
    setDials((prev) => {
      const copy = [...prev];
      copy[idx] = nextVal;
      return copy;
    });
  };

  const toggleNoise = () => {
    if (noiseOn) {
      setUserMutedNoise(true);
      stopStaticNoise();
    } else {
      setUserMutedNoise(false);
      startStaticNoise();
    }
  };

  const toggleInterceptedAudio = () => {
    const el = audioRef.current;
    if (!el) return;
    if (playingAudio) {
      el.pause();
      setPlayingAudio(false);
    } else {
      el.play().then(() => setPlayingAudio(true)).catch(() => {});
    }
  };

  const handleLockSubmit = async () => {
    if (locked) return;
    // Maps exact 4-dial password 7202 to 92.0 MHz so backend RADIO validation stays intact
    const mappedFrequency = isAligned ? '92.0' : '88.0';
    const ok = await submit(mappedFrequency);
    if (ok) {
      setLocked(true);
      stopStaticNoise();
      const el = audioRef.current;
      if (el) {
        el.currentTime = 0;
        el.play().then(() => setPlayingAudio(true)).catch(() => {});
      }
    }
  };

  return (
    <div className="radio-flow">
      <audio
        ref={audioRef}
        src={ASSETS.radioAudio}
        onPlay={() => setPlayingAudio(true)}
        onPause={() => setPlayingAudio(false)}
        onEnded={() => setPlayingAudio(false)}
      />

      <figure className="radio-console-frame panel">
        <div className="radio-console-stage">
          <img src={ASSETS.radio} alt="Radio frequency console with monitor" className="radio-console-img" />
          <canvas
            ref={canvasRef}
            className="radio-monitor-canvas"
            aria-label={`Live waveform monitor at ${strength}% clarity`}
          />
        </div>
      </figure>

      <section className="panel radio-control-deck" aria-label="Four-dial frequency tuner">
        <div className="row between radio-deck-top">
          <div className="radio-status-group">
            <span className="eyebrow">Signal Clarity</span>
            <output className="radio-clarity-readout">{strength}%</output>
          </div>
          {!locked && (
            <button type="button" className={`ghost radio-noise-btn ${noiseOn ? 'active' : ''}`} onClick={toggleNoise}>
              {noiseOn ? '🔊 STATIC ON' : '🔇 PLAY STATIC'}
            </button>
          )}
        </div>

        <meter className="radio-meter" min={0} max={100} value={strength} />

        <div className="radio-dials-grid">
          {dials.map((val, idx) => (
            <RadioDial
              key={idx}
              index={idx}
              value={val}
              disabled={locked || status === 'loading'}
              onChange={(next) => updateDial(idx, next)}
            />
          ))}
        </div>

        {!locked ? (
          <button
            type="button"
            className="btn"
            disabled={status === 'loading'}
            onClick={handleLockSubmit}
          >
            LOCK FREQUENCY
          </button>
        ) : (
          <div className="radio-locked-panel">
            <p className="eyebrow gold-text">✓ Frequency Locked · Transmission Intercepted</p>
            <div className="row radio-locked-actions">
              <button type="button" className="ghost" onClick={toggleInterceptedAudio}>
                {playingAudio ? 'PAUSE AUDIO' : 'REPLAY INTERCEPTED AUDIO'}
              </button>
              <button type="button" className="btn gold" onClick={onSolved}>
                CONTINUE →
              </button>
            </div>
          </div>
        )}

        <Feedback
          status={status}
          ok="Signal stable. Intercepted audio unlocked."
          error="Too much static. Adjust all four dials until the waveform smooths out."
        />
      </section>
    </div>
  );
}

export const SYMBOLS: Record<string, string> = { Star: '★', Moon: '☾', Circle: '●', Triangle: '▲', Diamond: '◆' };
const PULSE_ROUNDS: readonly (readonly string[])[] = [
  ['Star', 'Moon', 'Circle', 'Triangle'],
  ['Diamond', 'Circle', 'Star', 'Moon', 'Triangle'],
  ['Triangle', 'Diamond', 'Moon', 'Star', 'Circle'],
];
const PULSE_TOTAL_ROUNDS = PULSE_ROUNDS.length;
const TONES = { Star: 523, Moon: 587, Circle: 659, Triangle: 784, Diamond: 880 } as Record<string, number>;

const PANEL_BUTTONS = [
  { name: 'Star', glyph: '★', left: '11.95%', skew: '-10deg', color: '#4fd8ff' },
  { name: 'Moon', glyph: '☾', left: '28.05%', skew: '-4.5deg', color: '#8be9fd' },
  { name: 'Circle', glyph: '●', left: '44.4%', skew: '0deg', color: '#ffc861' },
  { name: 'Triangle', glyph: '▲', left: '60.75%', skew: '4.5deg', color: '#53e08a' },
  { name: 'Diamond', glyph: '◆', left: '76.85%', skew: '10deg', color: '#c9b2ff' },
] as const;

function Pulse({ onSolved }: { onSolved: () => void }) {
  const [round, setRound] = useState(0);
  const [lit, setLit] = useState('');
  const [litStep, setLitStep] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const [transitioning, setTransitioning] = useState(false);
  const [input, setInput] = useState<string[]>([]);
  const [roundFeedback, setRoundFeedback] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);
  const timers = useRef<number[]>([]);
  const { status, submit, reset } = useCheck('PULSE', onSolved);

  const currentSeq = PULSE_ROUNDS[round];

  const clearTimers = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };

  const playRound = (targetRound: number) => {
    const seq = PULSE_ROUNDS[targetRound];
    clearTimers();
    setInput([]);
    setLit('');
    setLitStep(null);
    setTransitioning(false);
    setRoundFeedback(null);
    reset();
    setPlaying(true);
    const stepMs = targetRound === 0 ? 880 : targetRound === 1 ? 800 : 740;
    const holdMs = Math.round(stepMs * 0.64);
    timers.current = seq.flatMap((s, i) => [
      window.setTimeout(() => {
        setLit(s);
        setLitStep(i + 1);
        beep(TONES[s], Math.min(320, holdMs - 60));
      }, 480 + i * stepMs),
      window.setTimeout(() => {
        setLit('');
        setLitStep(null);
      }, 480 + i * stepMs + holdMs),
    ]);
    timers.current.push(
      window.setTimeout(() => {
        setPlaying(false);
        setLit('');
        setLitStep(null);
      }, 480 + seq.length * stepMs),
    );
  };

  useEffect(() => {
    playRound(0);
    return clearTimers;
  }, []);

  const tap = (s: string) => {
    if (playing || transitioning || status === 'loading' || status === 'ok') return;
    beep(TONES[s], 200);
    reset();
    setRoundFeedback(null);
    const next = [...input, s];
    setLit(s);
    window.setTimeout(() => setLit((cur) => (cur === s ? '' : cur)), 210);

    if (next.length < currentSeq.length) {
      setInput(next);
      return;
    }

    setInput(next);
    const isMatch = currentSeq.every((expected, idx) => next[idx] === expected);
    if (!isMatch) {
      setRoundFeedback({
        type: 'error',
        text: `Wrong order for Round ${round + 1}. Replay and try again.`,
      });
      timers.current.push(
        window.setTimeout(() => {
          setInput([]);
        }, 500),
      );
      return;
    }

    // Correct round!
    if (round + 1 < PULSE_TOTAL_ROUNDS) {
      const nextRound = round + 1;
      setTransitioning(true);
      setRoundFeedback({
        type: 'ok',
        text: `Round ${round + 1}/${PULSE_TOTAL_ROUNDS} cleared! Starting Round ${nextRound + 1}…`,
      });
      timers.current.push(window.setTimeout(() => beep(880, 140), 120));
      timers.current.push(window.setTimeout(() => beep(1046, 200), 260));
      timers.current.push(
        window.setTimeout(() => {
          setRound(nextRound);
          playRound(nextRound);
        }, 1250),
      );
    } else {
      // All 3 rounds cleared — submit canonical sequence key for existing backend validation
      setRoundFeedback(null);
      submit(PULSE_ROUNDS[0].join(',')).then((ok) => {
        if (!ok) {
          setInput([]);
        }
      });
    }
  };

  const clearInput = () => {
    if (playing || transitioning || status === 'loading' || status === 'ok') return;
    setInput([]);
    setRoundFeedback(null);
    reset();
  };

  const busy = playing || transitioning || status === 'loading' || status === 'ok';
  const clearedCount = status === 'ok' ? PULSE_TOTAL_ROUNDS : transitioning ? round + 1 : round;

  return (
    <div className="pulse-flow">
      <div className="pulse-rounds" aria-label={`Round ${round + 1} of ${PULSE_TOTAL_ROUNDS}`}>
        {PULSE_ROUNDS.map((_, idx) => {
          const isDone = idx < clearedCount;
          const isCurrent = idx === round && !isDone;
          return (
            <div
              key={idx}
              className={`pulse-round-pill ${isDone ? 'is-done' : ''} ${isCurrent ? 'is-current' : ''}`}
            >
              <span className="pulse-round-dot" aria-hidden="true">{isDone ? '✓' : idx + 1}</span>
              <span>ROUND {idx + 1}</span>
            </div>
          );
        })}
      </div>

      <figure className="pulse-panel-frame panel">
        <div className="pulse-stage" role="group" aria-label="Five-button memory sequence panel">
          <img src={ASSETS.memory} alt="Five-button memory console" className="pulse-bg-img" />
          {PANEL_BUTTONS.map((btn, idx) => {
            const isLit = lit === btn.name;
            const lastTapIdx = input.lastIndexOf(btn.name);
            const showSeqBadge = playing && isLit && litStep !== null;
            return (
              <button
                key={btn.name}
                type="button"
                className={`pulse-pad ${isLit ? 'is-lit' : ''} ${playing ? 'is-playing' : ''}`}
                style={
                  {
                    left: btn.left,
                    '--pad-skew': btn.skew,
                    '--pad-glow': btn.color,
                  } as React.CSSProperties
                }
                disabled={busy}
                aria-label={`Button ${idx + 1}: ${btn.name}`}
                aria-pressed={isLit}
                onClick={() => tap(btn.name)}
              >
                <span className="pulse-pad-inner">
                  <span className="pulse-pad-glyph" aria-hidden="true">{btn.glyph}</span>
                  <small className="pulse-pad-label">{btn.name}</small>
                </span>
                {showSeqBadge && <span className="pulse-pad-step" aria-hidden="true">{litStep}</span>}
                {!playing && lastTapIdx !== -1 && (
                  <span className="pulse-pad-step tapped" aria-hidden="true">{lastTapIdx + 1}</span>
                )}
              </button>
            );
          })}
        </div>
      </figure>

      <section className="panel pulse-deck">
        <div className="row between pulse-deck-top">
          <p role="status" className="lead pulse-status">
            {status === 'ok'
              ? 'All 3 sequences accepted!'
              : transitioning
                ? `ROUND ${round + 1} LOCKED · PREPARING NEXT…`
                : playing
                  ? lit
                    ? `ROUND ${round + 1} · WATCH ${litStep}/${currentSeq.length} — ${lit.toUpperCase()}`
                    : `ROUND ${round + 1} OF ${PULSE_TOTAL_ROUNDS} · WATCH PANEL…`
                  : input.length
                    ? `ROUND ${round + 1} · SELECTED ${input.length}/${currentSeq.length}`
                    : `ROUND ${round + 1} OF ${PULSE_TOTAL_ROUNDS} · SELECT ${currentSeq.length} BUTTONS`}
          </p>
        </div>

        <ol
          className="pulse-slots"
          style={{ gridTemplateColumns: `repeat(${currentSeq.length}, minmax(0, 1fr))` }}
          aria-label="Current round sequence progress"
        >
          {currentSeq.map((_, slotIdx) => {
            const name = input[slotIdx];
            const activeWatch = playing && litStep === slotIdx + 1;
            return (
              <li
                key={slotIdx}
                className={`pulse-slot ${name ? 'is-filled' : ''} ${activeWatch ? 'is-watching' : ''}`}
              >
                <span className="pulse-slot-idx">0{slotIdx + 1}</span>
                <span className="pulse-slot-val" aria-hidden="true">
                  {activeWatch && lit ? SYMBOLS[lit] : name ? SYMBOLS[name] : '·'}
                </span>
                <small className="pulse-slot-name">
                  {activeWatch && lit ? lit : name ?? 'EMPTY'}
                </small>
              </li>
            );
          })}
        </ol>

        <div className="row pulse-actions">
          <button
            type="button"
            className="ghost"
            onClick={() => playRound(round)}
            disabled={busy}
          >
            {playing ? 'PLAYING…' : `REPLAY ROUND ${round + 1}`}
          </button>
          {input.length > 0 && !busy && (
            <button type="button" className="ghost" onClick={clearInput}>
              CLEAR
            </button>
          )}
        </div>

        {roundFeedback ? (
          <p className={`feedback ${roundFeedback.type}`} role="status">{roundFeedback.text}</p>
        ) : (
          <Feedback status={status} ok="All 3 sequences synchronized." error="Sync failed. Replay and try again." />
        )}
      </section>
    </div>
  );
}

const TRUST = [['A', '23:54', 'Warning message sent.'], ['B', '00:03', 'Archive backup created.'], ['C', '00:07', 'System reboot completed.']];
function Trust({ onSolved }: { onSolved: () => void }) {
  const [sel, setSel] = useState('');
  const { status, submit } = useCheck('TRUST', onSolved);
  return (
    <>
      <Img src={ASSETS.echoComm} alt="" className="banner" />
      {TRUST.map(([id, t, text]) => (
        <button key={id} className="record panel" aria-pressed={sel === id} onClick={() => { setSel(id); submit(id); }}>
          <time>{t}</time><span><b>{id}</b> · {text}</span>
        </button>
      ))}
      <Feedback status={status} ok="Warning confirmed." error="That record comes after the incident." />
    </>
  );
}

const DRAWER_RECORDS: [string, string, string][] = [
  ['A', 'ECHO warning received', '23:54'],
  ['B', 'Hallway camera still', '23:56'],
  ['C', 'CHRONOS alert', '23:59'],
  ['D', 'Archive backup created', '00:03'],
];

function DrawerArchive({ onSolved }: { onSolved: () => void }) {
  // Initial shuffled order: B, D, A, C
  const [order, setOrder] = useState<string[]>(['B', 'D', 'A', 'C']);
  const [picked, setPicked] = useState<number | null>(null);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dragOver, setDragOver] = useState<number | null>(null);
  const { status, submit, reset } = useCheck('DRAWER', onSolved);
  const locked = status === 'ok' || status === 'loading';

  const byId = (id: string) => DRAWER_RECORDS.find((r) => r[0] === id)!;

  const swap = (a: number, b: number) => {
    if (locked || a === b || a < 0 || b < 0 || a >= order.length || b >= order.length) return;
    reset();
    beep(620, 90);
    setOrder((prev) => {
      const next = [...prev];
      [next[a], next[b]] = [next[b], next[a]];
      return next;
    });
    setPicked(null);
    setDragIndex(null);
    setDragOver(null);
  };

  const handleCardClick = (index: number) => {
    if (locked) return;
    if (picked === null) {
      setPicked(index);
      beep(480, 60);
    } else if (picked === index) {
      setPicked(null);
    } else {
      swap(picked, index);
    }
  };

  return (
    <div className="drawer-flow">
      <figure className="archive-image-frame panel">
        <Img src={ASSETS.drawer} alt="Archive drawer evidence photograph" className="archive-full-img" />
      </figure>

      <section className="holo-archive" aria-label="Holographic Message Archive">
        <div className="holo-timeline-bg" aria-hidden="true">
          <svg viewBox="0 0 800 520" preserveAspectRatio="none" className="holo-bg-svg">
            <line x1="28" y1="0" x2="28" y2="520" className="holo-line-main" />
            <line x1="560" y1="0" x2="560" y2="520" className="holo-line-soft" />
            <line x1="0" y1="104" x2="800" y2="104" className="holo-line-tick" />
            <line x1="0" y1="208" x2="800" y2="208" className="holo-line-tick" />
            <line x1="0" y1="312" x2="800" y2="312" className="holo-line-tick" />
            <line x1="0" y1="416" x2="800" y2="416" className="holo-line-tick" />
            <circle cx="560" cy="104" r="3" className="holo-bg-gold" />
            <circle cx="560" cy="312" r="3" className="holo-bg-gold" />
            <rect x="760" y="18" width="6" height="6" transform="rotate(45 763 21)" className="holo-bg-gold" />
            <rect x="760" y="492" width="6" height="6" transform="rotate(45 763 495)" className="holo-bg-gold" />
          </svg>
        </div>

        <header className="holo-header">
          <div className="holo-title-group">
            <i className="holo-gold-diamond" aria-hidden="true" />
            <span className="holo-code">SEC-04</span>
          </div>
          <div className="holo-indicators" aria-hidden="true">
            <span className="holo-dot" />
            <span className="holo-dot alt" />
          </div>
        </header>

        <div className="holo-grid">
          <div className="holo-main-col">
            <ol className="holo-slots" aria-label="Reorderable evidence timeline">
              {order.map((id, idx) => {
                const [, text, time] = byId(id);
                const isPicked = picked === idx;
                const isOver = dragOver === idx && dragIndex !== null && dragIndex !== idx;
                return (
                  <li
                    key={id}
                    className={`holo-slot-row ${isOver ? 'is-drag-over' : ''}`}
                    onDragOver={(e) => {
                      e.preventDefault();
                      if (dragIndex !== null && dragOver !== idx) setDragOver(idx);
                    }}
                    onDragLeave={() => {
                      if (dragOver === idx) setDragOver(null);
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      const from = dragIndex ?? Number(e.dataTransfer.getData('text/plain'));
                      if (!Number.isNaN(from)) swap(from, idx);
                    }}
                  >
                    <span className="holo-node" aria-hidden="true">
                      <i className="holo-gold-dot" />
                      <b>{String(idx + 1).padStart(2, '0')}</b>
                    </span>

                    <div
                      className={`holo-card ${isPicked ? 'is-picked' : ''} ${dragIndex === idx ? 'is-dragging' : ''}`}
                      draggable={!locked}
                      role="button"
                      tabIndex={locked ? -1 : 0}
                      aria-pressed={isPicked}
                      aria-label={`Position ${idx + 1}: Record ${id}, ${text}, ${time}. ${isPicked ? 'Selected. Choose another card to swap.' : 'Click or drag to swap.'}`}
                      onDragStart={(e) => {
                        setDragIndex(idx);
                        setPicked(null);
                        e.dataTransfer.effectAllowed = 'move';
                        e.dataTransfer.setData('text/plain', String(idx));
                      }}
                      onDragEnd={() => {
                        setDragIndex(null);
                        setDragOver(null);
                      }}
                      onClick={() => handleCardClick(idx)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleCardClick(idx);
                        }
                      }}
                    >
                      <span className="holo-grip" aria-hidden="true">⋮⋮</span>
                      <div className="holo-card-body">
                        <div className="holo-card-top">
                          <time>{time}</time>
                          <span className="holo-rec-id">REC-{id}</span>
                          {isPicked && <span className="holo-swap-tag">SWAP</span>}
                        </div>
                        <span className="holo-card-text">{text}</span>
                      </div>
                      <div className="holo-card-arrows" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          className="holo-arrow"
                          aria-label={`Move ${id} up`}
                          disabled={locked || idx === 0}
                          onClick={() => swap(idx, idx - 1)}
                        >
                          ▲
                        </button>
                        <button
                          type="button"
                          className="holo-arrow"
                          aria-label={`Move ${id} down`}
                          disabled={locked || idx === order.length - 1}
                          onClick={() => swap(idx, idx + 1)}
                        >
                          ▼
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}

              <li className="holo-slot-row holo-slot-empty-row" aria-hidden="true">
                <span className="holo-node empty">
                  <i className="holo-gold-dot hollow" />
                  <b>05</b>
                </span>
                <div className="holo-empty-slot">
                  <span className="holo-scan-beam" />
                  <span className="holo-empty-label holo-loading">LOADING...</span>
                </div>
              </li>
            </ol>
          </div>

          <aside className="holo-decoy-col" aria-label="Decoy message positions">
            <div className="holo-decoy-list">
              <div className="holo-decoy-slot scanning" aria-hidden="true">
                <span className="holo-scan-beam" />
                <span className="holo-decoy-tag">
                  <i className="holo-gold-diamond sm" />
                  D-01
                </span>
                <span className="holo-decoy-sub holo-loading">LOADING...</span>
              </div>
              <div className="holo-decoy-slot scanning alt" aria-hidden="true">
                <span className="holo-scan-beam" />
                <span className="holo-decoy-tag">
                  <i className="holo-gold-diamond sm" />
                  D-02
                </span>
                <span className="holo-decoy-sub holo-loading">LOADING...</span>
              </div>
            </div>
          </aside>
        </div>

        <footer className="holo-footer">
          <button
            type="button"
            className="btn"
            disabled={locked}
            onClick={() => submit(order.join(','))}
          >
            CONFIRM ORDER
          </button>
          <Feedback status={status} ok="Timeline restored." />
        </footer>
      </section>
    </div>
  );
}

interface VerifyEvent {
  id: string;
  time: string;
  text: string;
  branch: string;
  phase: string;
  accent: string;
}

const VERIFY_EVENTS: VerifyEvent[] = [
  { id: 'A', time: '23:54', text: 'ECHO warning received', branch: 'PRIME-α', phase: 'DAY 0 · PRE-RIFT', accent: '#4fd8ff' },
  { id: 'B', time: '23:57', text: 'Agent badge entry', branch: 'FLUX-β', phase: 'DAY 0 · PRE-RIFT', accent: '#4fd8ff' },
  { id: 'C', time: '23:59', text: 'CHRONOS alert', branch: 'RIFT-γ', phase: 'DAY 0 · T−00:01', accent: '#4fd8ff' },
  { id: 'D', time: '00:02', text: 'Archive lock activated', branch: 'NEXUS-δ', phase: 'DAY +1 · POST-RIFT', accent: '#4fd8ff' },
];

const VERIFY_INITIAL_ORDER = ['B', 'D', 'A', 'C'];

function VerifyTimeline({ onSolved }: { onSolved: () => void }) {
  const [order, setOrder] = useState<string[]>(VERIFY_INITIAL_ORDER);
  const [selected, setSelected] = useState<number | null>(null);
  const [swappingIds, setSwappingIds] = useState<string[]>([]);
  const [swapCount, setSwapCount] = useState(0);
  const swapTimerRef = useRef<number | null>(null);
  const { status, submit, reset } = useCheck('VERIFY', onSolved);

  const locked = status === 'ok' || status === 'loading';
  const byId = (id: string) => VERIFY_EVENTS.find((ev) => ev.id === id)!;

  useEffect(() => {
    return () => {
      if (swapTimerRef.current !== null) {
        window.clearTimeout(swapTimerRef.current);
      }
    };
  }, []);

  const performSwap = (from: number, to: number) => {
    if (locked || from === to || from < 0 || to < 0 || from >= order.length || to >= order.length) return;
    const idA = order[from];
    const idB = order[to];
    reset();
    beep(740, 85);
    setOrder((prev) => {
      const next = [...prev];
      [next[from], next[to]] = [next[to], next[from]];
      return next;
    });
    setSelected(null);
    setSwapCount((c) => c + 1);
    setSwappingIds([idA, idB]);
    if (swapTimerRef.current !== null) {
      window.clearTimeout(swapTimerRef.current);
    }
    swapTimerRef.current = window.setTimeout(() => {
      setSwappingIds([]);
      swapTimerRef.current = null;
    }, 460);
  };

  const handleCardSelect = (index: number) => {
    if (locked) return;
    if (selected === null) {
      setSelected(index);
      beep(520, 55);
    } else if (selected === index) {
      setSelected(null);
      beep(380, 45);
    } else {
      performSwap(selected, index);
    }
  };

  const handleResetOrder = () => {
    if (locked) return;
    setOrder(VERIFY_INITIAL_ORDER);
    setSelected(null);
    setSwapCount(0);
    setSwappingIds([]);
    reset();
    beep(420, 70);
  };

  const selectedEvent = selected !== null ? byId(order[selected]) : null;
  const isSolved = status === 'ok';
  const isError = status === 'error';

  return (
    <section
      className={`mv-console ${isSolved ? 'is-solved' : ''} ${isError ? 'is-error' : ''}`}
      aria-label="Event timeline reconstruction"
    >
      {/* Ambient multiverse backdrop & restrained branching SVG timelines */}
      <div className="mv-backdrop" aria-hidden="true">
        <div className="mv-nebula mv-nebula-1" />
        <svg className="mv-branches-svg" viewBox="0 0 900 720" preserveAspectRatio="none">
          <defs>
            <linearGradient id="mvBranchCyan" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="rgba(79,216,255,0.42)" />
              <stop offset="70%" stopColor="rgba(79,216,255,0.12)" />
              <stop offset="100%" stopColor="rgba(79,216,255,0)" />
            </linearGradient>
            <linearGradient id="mvBranchGold" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="rgba(255,200,97,0.34)" />
              <stop offset="70%" stopColor="rgba(255,200,97,0.09)" />
              <stop offset="100%" stopColor="rgba(255,200,97,0)" />
            </linearGradient>
          </defs>
          <path d="M 38 110 C 190 95, 290 42, 880 28" className="mv-branch-path" stroke="url(#mvBranchCyan)" />
          <path d="M 38 245 C 210 250, 360 190, 890 175" className="mv-branch-path alt" stroke="url(#mvBranchCyan)" />
          <path d="M 38 380 C 200 390, 380 440, 890 430" className="mv-branch-path" stroke="url(#mvBranchCyan)" />
          <path d="M 38 515 C 240 505, 420 570, 885 588" className="mv-branch-path alt" stroke="url(#mvBranchGold)" />
          <path d="M 280 0 Q 420 360 260 720" className="mv-thread-arc" />
          <circle cx="332" cy="212" r="2.5" className="mv-spark" />
          <circle cx="628" cy="432" r="2" className="mv-spark alt" />
        </svg>
      </div>

      {/* Minimal Console Header */}
      <header className="mv-header">
        <div className="mv-header-left">
          <span className="mv-sigil" aria-hidden="true">◈</span>
          <span className="mv-pill">
            <i className={`mv-status-dot ${isSolved ? 'ok' : selected !== null ? 'armed' : ''}`} aria-hidden="true" />
            {isSolved ? 'SYNCED' : isError ? 'DESYNC' : selectedEvent ? `ARMED · ${selectedEvent.time}` : 'ACTIVE'}
          </span>
        </div>
        <div className="mv-hud-pills">
          <span className="mv-pill mono">SWAPS · {String(swapCount).padStart(2, '0')}</span>
        </div>
      </header>

      {/* Main Timeline List */}
      <div className="mv-stage">
        <div className="mv-spine" aria-hidden="true">
          <span className="mv-spine-line" />
          <span className="mv-spine-packet" />
        </div>

        <ol className="mv-list" aria-label="Event timeline cards">
          {order.map((id, idx) => {
            const ev = byId(id);
            const isArmed = selected === idx;
            const isTarget = selected !== null && selected !== idx && !locked;
            const isSwapping = swappingIds.includes(id);

            return (
              <li key={id} className="mv-row">
                <div className="mv-node" aria-hidden="true">
                  <span className={`mv-node-ring ${isArmed ? 'is-armed' : ''} ${isSolved ? 'is-solved' : ''}`}>
                    <span className="mv-node-core" />
                  </span>
                  <span className="mv-node-index">T-0{idx + 1}</span>
                </div>

                <div
                  role="button"
                  tabIndex={locked ? -1 : 0}
                  aria-pressed={isArmed}
                  aria-label={`Slot ${idx + 1}: ${ev.time}, ${ev.text}, branch ${ev.branch}. ${
                    isArmed
                      ? 'Selected for swap. Choose another card to swap.'
                      : isTarget
                        ? 'Click to swap with selected card.'
                        : 'Click to select for swapping.'
                  }`}
                  className={`mv-card ${isArmed ? 'is-armed' : ''} ${isTarget ? 'is-target' : ''} ${isSwapping ? 'is-swapping' : ''}`}
                  onClick={() => handleCardSelect(idx)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleCardSelect(idx);
                    }
                  }}
                >
                  <span className="mv-card-beam" aria-hidden="true" />
                  <div className="mv-card-time-col">
                    <time className="mv-time" dateTime={ev.time}>{ev.time}</time>
                    <span className="mv-phase">{ev.phase}</span>
                  </div>

                  <div className="mv-card-main">
                    <div className="mv-card-meta">
                      <span className="mv-branch-chip">{ev.branch}</span>
                      <span className="mv-rec-chip">NODE {ev.id}</span>
                      {isArmed && <span className="mv-state-chip armed">ARMED</span>}
                      {isTarget && <span className="mv-state-chip target">⇄ SWAP</span>}
                    </div>
                    <p className="mv-card-title">{ev.text}</p>
                  </div>

                  <div className="mv-card-actions" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      className="mv-step-btn"
                      aria-label={`Swap ${ev.time} up`}
                      disabled={locked || idx === 0}
                      onClick={() => performSwap(idx, idx - 1)}
                    >
                      ▲
                    </button>
                    <button
                      type="button"
                      className="mv-step-btn"
                      aria-label={`Swap ${ev.time} down`}
                      disabled={locked || idx === order.length - 1}
                      onClick={() => performSwap(idx, idx + 1)}
                    >
                      ▼
                    </button>
                  </div>
                </div>
              </li>
            );
          })}

          {/* T-05 blank branching timeline slot */}
          <li className="mv-row mv-row-loading" aria-label="T-05 timeline branch loading">
            <div className="mv-node" aria-hidden="true">
              <span className="mv-node-ring is-loading">
                <span className="mv-node-core" />
              </span>
              <span className="mv-node-index dim">T-05</span>
            </div>

            <div className="mv-card mv-card-blank" aria-hidden="true">
              <span className="mv-blank-scan" />
              <svg className="mv-fork-svg" viewBox="0 0 420 76" preserveAspectRatio="none">
                <path d="M 0 38 L 92 38" className="mv-fork-stem" />
                <path d="M 92 38 C 150 38, 178 14, 290 12 L 420 12" className="mv-fork-branch b1" />
                <path d="M 92 38 C 165 38, 220 38, 420 38" className="mv-fork-branch b2" />
                <path d="M 92 38 C 150 38, 178 62, 290 64 L 420 64" className="mv-fork-branch b3" />
                <circle cx="92" cy="38" r="3.5" className="mv-fork-node" />
                <circle cx="290" cy="12" r="2.5" className="mv-fork-tip t1" />
                <circle cx="330" cy="38" r="2.5" className="mv-fork-tip t2" />
                <circle cx="290" cy="64" r="2.5" className="mv-fork-tip t3" />
              </svg>
              <div className="mv-blank-status">
                <span className="mv-blank-spinner" />
                <span className="mv-blank-label">LOADING</span>
                <span className="mv-blank-dots">
                  <i />
                  <i />
                  <i />
                </span>
              </div>
            </div>
          </li>
        </ol>
      </div>

      {/* Footer Controls */}
      <footer className="mv-footer">
        <div className="mv-footer-actions">
          <button
            type="button"
            className="btn"
            disabled={locked}
            onClick={() => submit(order.join(','))}
          >
            {isSolved ? 'TIMELINE VERIFIED' : status === 'loading' ? 'SYNCING…' : 'LOCK TIMELINE'}
          </button>
          <button
            type="button"
            className="ghost mv-reset-btn"
            disabled={locked || (swapCount === 0 && selected === null)}
            onClick={handleResetOrder}
          >
            RESET
          </button>
        </div>

        <Feedback
          status={status}
          ok="Timeline verified. Continuum stabilized."
          error="Temporal mismatch detected. Remember: midnight resets to 00:00 — arrange from earliest to latest."
        />
      </footer>
    </section>
  );
}

export function BranchGame({ branch, onSolved }: { branch: Branch; onSolved: () => void }) {
  switch (branch) {
    case 'MIRROR': return <Mirror onSolved={onSolved} />;
    case 'RADIO': return <Radio onSolved={onSolved} />;
    case 'PULSE': return <Pulse onSolved={onSolved} />;
    case 'TRUST': return <Trust onSolved={onSolved} />;
    case 'DRAWER': return <DrawerArchive onSolved={onSolved} />;
    case 'VERIFY': return <VerifyTimeline onSolved={onSolved} />;
  }
}
