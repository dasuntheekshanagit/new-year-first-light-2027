import { useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import { ASSETS, Branch } from '../data/content';
import { Feedback, Img, Orderer, beep, useCheck } from '../components/ui';

/* 1. Temporal Combination Lock (Align the Layers v2) */
const LAYERS = [
  {
    name: 'Ring',
    glyph: '○',
    radius: 108,
    minR: 92,
    maxR: 128,
    stroke: 24,
    clue: 'Three chimes before midnight, the Bureau sealed the outer gate.',
  },
  {
    name: 'Star',
    glyph: '★',
    radius: 78,
    minR: 62,
    maxR: 92,
    stroke: 22,
    clue: 'Two hours past the deep watch of two, the star-beacon flared awake.',
  },
  {
    name: 'Crescent',
    glyph: '☾',
    radius: 48,
    minR: 22,
    maxR: 62,
    stroke: 22,
    clue: 'Wait one hour past the half-turn of six, and the crescent locks the core.',
  },
] as const;

const HOURS = Array.from({ length: 12 }, (_, i) => i);
const normDeg = (deg: number) => ((deg % 360) + 360) % 360;
const snap30 = (deg: number) => normDeg(Math.round(deg / 30) * 30);
const degToHour = (deg: number) => {
  const h = Math.round(normDeg(deg) / 30) % 12;
  return h === 0 ? 12 : h;
};
const formatHour = (deg: number) => String(degToHour(deg)).padStart(2, '0');

export function Layers({ onSolved, puzzleKey = 'final-MIRROR' }: { onSolved: () => void; puzzleKey?: string }) {
  // Starting positions deliberately off the target sequence [270, 120, 210] (9 · 4 · 7)
  const [angles, setAngles] = useState<number[]>([60, 300, 150]);
  const [activeRing, setActiveRing] = useState<number | null>(null);
  const [dragging, setDragging] = useState(false);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const dragRef = useRef<{ ring: number; lastPointerDeg: number; rawAngle: number; lastHour: number } | null>(null);
  const { status, submit, reset } = useCheck(puzzleKey, onSolved);

  const locked = status === 'ok' || status === 'loading';

  const getPointerInfo = (e: ReactPointerEvent<SVGSVGElement>) => {
    const svg = svgRef.current;
    if (!svg) return null;
    const rect = svg.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const scale = 300 / rect.width;
    const dx = (e.clientX - cx) * scale;
    const dy = (e.clientY - cy) * scale;
    const dist = Math.hypot(dx, dy);
    const deg = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
    return { dist, deg: normDeg(deg) };
  };

  const tick = (ringIdx: number) => {
    beep(420 + ringIdx * 90, 26);
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try { navigator.vibrate(8); } catch {}
    }
  };

  const stepRing = (ringIdx: number, deltaDeg: number) => {
    if (locked) return;
    reset();
    tick(ringIdx);
    setActiveRing(ringIdx);
    setAngles((prev) => prev.map((v, i) => (i === ringIdx ? snap30(v + deltaDeg) : v)));
  };

  const handlePointerDown = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (locked) return;
    const info = getPointerInfo(e);
    if (!info) return;
    const ringIdx = LAYERS.findIndex((l) => info.dist >= l.minR && info.dist <= l.maxR);
    if (ringIdx === -1) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    reset();
    setActiveRing(ringIdx);
    setDragging(true);
    dragRef.current = {
      ring: ringIdx,
      lastPointerDeg: info.deg,
      rawAngle: angles[ringIdx],
      lastHour: degToHour(angles[ringIdx]),
    };
  };

  const handlePointerMove = (e: ReactPointerEvent<SVGSVGElement>) => {
    const drag = dragRef.current;
    if (!drag || locked) return;
    const info = getPointerInfo(e);
    if (!info) return;
    let delta = info.deg - drag.lastPointerDeg;
    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;
    drag.lastPointerDeg = info.deg;
    drag.rawAngle = normDeg(drag.rawAngle + delta);
    const nextHour = degToHour(drag.rawAngle);
    if (nextHour !== drag.lastHour) {
      drag.lastHour = nextHour;
      tick(drag.ring);
    }
    setAngles((prev) => prev.map((v, i) => (i === drag.ring ? drag.rawAngle : v)));
  };

  const handlePointerUp = () => {
    const drag = dragRef.current;
    if (!drag) return;
    const snapped = snap30(drag.rawAngle);
    setAngles((prev) => prev.map((v, i) => (i === drag.ring ? snapped : v)));
    dragRef.current = null;
    setDragging(false);
  };

  const submitted = angles.map(snap30);

  return (
    <div className={`vault-lock ${status === 'error' ? 'is-error' : ''} ${status === 'ok' ? 'is-unlocked' : ''}`}>
      <div className="vault-log">
        <div className="vault-log-head">
          <span className="file-code">SEAL LOG // TCB-LOCK-03</span>
          <span className="vault-log-badge">INTERCEPTED</span>
        </div>
        <p className="vault-log-intro">
          &ldquo;No straight line opens what midnight broke. Rotate each dial to the hour it witnessed:&rdquo;
        </p>
        <ul className="vault-clues">
          {LAYERS.map((l, i) => (
            <li key={l.name} className={activeRing === i ? 'active' : ''} onClick={() => !locked && setActiveRing(i)}>
              <span className="vault-clue-glyph" aria-hidden="true">{l.glyph}</span>
              <div>
                <strong>{l.name}</strong>
                <span>{l.clue}</span>
              </div>
            </li>
          ))}
        </ul>
      </div>

      <div className="vault-readout" aria-label="Current dial combination">
        {LAYERS.map((l, i) => (
          <button
            key={l.name}
            type="button"
            className={`vault-slot ${activeRing === i ? 'active' : ''}`}
            onClick={() => !locked && setActiveRing(i)}
            aria-label={`${l.name} set to ${degToHour(angles[i])} o'clock`}
          >
            <span className="vault-slot-label">{l.glyph} {l.name.toUpperCase()}</span>
            <strong className="vault-slot-num">{formatHour(angles[i])}</strong>
          </button>
        ))}
      </div>

      <div className="vault-dial-wrap">
        <svg
          ref={svgRef}
          viewBox="-150 -150 300 300"
          className={`vault-dial ${dragging ? 'is-dragging' : ''}`}
          role="img"
          aria-label={LAYERS.map((l, i) => `${l.name} at ${degToHour(angles[i])} o'clock`).join(', ')}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
        >
          <defs>
            <radialGradient id="vaultCoreGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor={status === 'ok' ? '#ffd978' : '#35b9e8'} stopOpacity={status === 'ok' ? '0.65' : '0.28'} />
              <stop offset="100%" stopColor="#050b16" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Outer bezel & glow */}
          <circle r="144" className="vault-bezel" />
          <circle r="126" fill="url(#vaultCoreGlow)" />

          {/* 12-hour dial ticks & numerals */}
          {HOURS.map((h) => {
            const rad = ((h * 30 - 90) * Math.PI) / 180;
            const x1 = Math.cos(rad) * 124;
            const y1 = Math.sin(rad) * 124;
            const x2 = Math.cos(rad) * (h % 3 === 0 ? 131 : 128);
            const y2 = Math.sin(rad) * (h % 3 === 0 ? 131 : 128);
            const tx = Math.cos(rad) * 138;
            const ty = Math.sin(rad) * 138 + 4;
            const label = h === 0 ? '12' : String(h);
            return (
              <g key={h} className={h % 3 === 0 ? 'vault-tick major' : 'vault-tick'}>
                <line x1={x1} y1={y1} x2={x2} y2={y2} />
                <text x={tx} y={ty} textAnchor="middle">{label}</text>
              </g>
            );
          })}

          {/* Concentric interactive rings */}
          {LAYERS.map((l, i) => {
            const isActive = activeRing === i;
            return (
              <g
                key={l.name}
                className={`vault-ring ${isActive ? 'active' : ''} ${dragging && isActive ? 'dragging' : ''}`}
                style={{ transform: `rotate(${angles[i]}deg)` }}
              >
                <circle r={l.radius} className="vault-ring-track" strokeWidth={l.stroke} />
                <circle r={l.radius} className="vault-ring-rim" />
                <line x1="0" y1={-l.radius + 11} x2="0" y2={-l.radius - 13} className="vault-ring-notch" />
                <circle r="12" cy={-l.radius} className="vault-knob" />
                <text y={-l.radius + 5} textAnchor="middle" className="vault-knob-glyph">{l.glyph}</text>
              </g>
            );
          })}

          {/* Center keyhole */}
          <circle r="18" className="vault-hub" />
          <path d="M0-6a5 5 0 0 1 3 9l2 8h-10l2-8a5 5 0 0 1 3-9z" className="vault-keyhole" />
        </svg>
        <p className="vault-touch-hint">Touch &amp; drag any ring to rotate<span className="vault-touch-hint-desktop"> — or use the dials below</span></p>
      </div>

      <div className="vault-steppers" role="group" aria-label="Fine dial controls">
        {LAYERS.map((l, i) => (
          <div key={l.name} className={`vault-stepper ${activeRing === i ? 'active' : ''}`}>
            <button
              type="button"
              className="vault-step-btn"
              disabled={locked}
              aria-label={`Turn ${l.name} counter-clockwise`}
              onClick={() => stepRing(i, -30)}
            >
              −
            </button>
            <div className="vault-step-meta">
              <span>{l.glyph} {l.name}</span>
              <strong>{formatHour(angles[i])}</strong>
            </div>
            <button
              type="button"
              className="vault-step-btn"
              disabled={locked}
              aria-label={`Turn ${l.name} clockwise`}
              onClick={() => stepRing(i, 30)}
            >
              +
            </button>
          </div>
        ))}
      </div>

      <button
        type="button"
        className={`btn gold vault-cta ${status === 'ok' ? 'ready' : ''}`}
        disabled={locked}
        onClick={() => submit(submitted.join(','))}
      >
        {status === 'ok' ? 'VAULT UNLOCKED' : 'ENGAGE LOCK'}
      </button>
      <Feedback status={status} ok="Vault tumblers locked. Light breaking through." error="The tumblers jammed. Check the three hours in the seal log." />
    </div>
  );
}

/* 2. Keys: each key's teeth match one lock. Locks read K3,K1,K5,K2,K4 left to right. */
const SHAPES: Record<string, string> = {
  K1: 'M0 0h8v10h8V0h8', K2: 'M0 0l6 12 6-12 6 12 6-12', K3: 'M0 0q12 24 24 0', K4: 'M0 0h6v6h6v6h6v-6h6V0', K5: 'M0 12L12 0l12 12',
};
const Teeth = ({ k }: { k: string }) => <svg viewBox="-2 -2 28 18" className="teeth" aria-hidden="true"><path d={SHAPES[k]} /></svg>;
const SHAPE_NAME: Record<string, string> = { K1: 'square notch', K2: 'zigzag', K3: 'curve', K4: 'steps', K5: 'peak' };
const LOCKS = ['K3', 'K1', 'K5', 'K2', 'K4'];
function Keys({ onSolved }: { onSolved: () => void }) {
  const [used, setUsed] = useState<string[]>([]);
  const { status, submit, reset } = useCheck('final-DRAWER', onSolved);
  const use = (k: string) => {
    const next = [...used, k]; setUsed(next); reset(); beep();
    if (next.length === 5) submit(next.join(',')).then((ok) => { if (!ok) setUsed([]); });
  };
  return (
    <>
      <ol className="five" aria-label="Locks">
        {LOCKS.map((k, i) => (
          <li key={k} className={`panel lock ${used[i] ? 'filled' : i === used.length ? 'next' : ''}`} aria-label={`Lock ${i + 1}: ${SHAPE_NAME[k]} shape. ${used[i] ?? 'empty'}`}>
            <span aria-hidden="true">🔒</span><Teeth k={k} /><small>{used[i] ?? i + 1}</small>
          </li>
        ))}
      </ol>
      <div className="five" role="group" aria-label="Keys">
        {['K1', 'K2', 'K3', 'K4', 'K5'].map((k) => (
          <button key={k} className="panel key" disabled={used.includes(k)} onClick={() => use(k)} aria-label={`Key ${k}, ${SHAPE_NAME[k]}`}>
            <Teeth k={k} /><strong>{k}</strong>
          </button>
        ))}
      </div>
      <button className="ghost" disabled={!used.length || status === 'ok'} onClick={() => { setUsed([]); reset(); }}>RESET KEYS</button>
      <Feedback status={status} ok="All five locks open." error="The locks jammed. Start again." />
    </>
  );
}

/* 3. Waves: [start level, end level], 1 = high, 5 = low. */
const WAVES: Record<string, [number, number]> = { A: [5, 2], B: [3, 1], C: [2, 4], D: [1, 5], E: [4, 3] };
const waveItems = ['A', 'E', 'D', 'B', 'C'].map((id) => {
  const [s, e] = WAVES[id];
  return {
    id, label: `Tile ${id}, starts at level ${s}, ends at level ${e}`,
    node: <><svg viewBox="0 0 80 50" className="frame" aria-hidden="true"><path d={`M0 ${s * 8}C20 ${s * 8} 20 4 40 25S60 ${e * 8} 80 ${e * 8}`} /></svg><span><b>{id}</b> · in {s} → out {e}</span></>,
  };
});

/* 4. Power modules: [IN shape, OUT shape] */
const MODS: Record<string, [string, string]> = { N1: ['■', '★'], N2: ['●', '▲'], N3: ['◆', '●'], N4: ['★', '◆'], N5: ['▲', '■'] };
const modItems = ['N4', 'N1', 'N3', 'N5', 'N2'].map((id) => ({
  id, label: `Module ${id}, in ${MODS[id][0]}, out ${MODS[id][1]}`,
  node: <><strong className="big">⚡ {id}</strong><span>IN {MODS[id][0]} · OUT {MODS[id][1]}</span></>,
}));

/* 5. Messages. PLACEHOLDER copy. ◆E marks ECHO's originals. */
const MESSAGES: [string, string, string, string][] = [
  ['M5', '23:58', 'If the alert sounds, do not delete the record.', '◆E'],
  ['M3', '23:53', 'Ignore CHRONOS. Everything is normal.', '◇E'],
  ['M2', '23:52', 'Too many timelines are being locked.', '◆E'],
  ['M7', '00:01', 'The original is safe. Keep looking.', '◆E'],
  ['M1', '23:50', 'This is a warning. Please listen.', '◆E'],
  ['M6', '00:00', 'I caused the failure. Stop searching.', '◇E'],
  ['M4', '23:55', 'CHRONOS will fail at 23:59.', '◆E'],
];
const msgItems = MESSAGES.map(([id, t, text, sig]) => ({
  id, label: `${id}, ${t}, ${text} Signature ${sig === '◆E' ? 'solid diamond' : 'hollow diamond'}`,
  node: <><time>{t}</time><span><b>{id}</b> · {text} <em>{sig}</em></span></>,
}));

/* 6. Reports. PLACEHOLDER values. */
const FIELDS: [string, string, string, string][] = [
  ['case', 'Case', 'FIRST LIGHT', 'FIRST LIGHT'],
  ['timestamp', 'Timestamp', '23:54', '00:04'],
  ['agent', 'Agent ID', 'TCB-027', 'TCB-072'],
  ['location', 'Location', 'Archive Room 3', 'Archive Room 3'],
  ['door', 'Door status', 'Closed', 'Open'],
  ['folder', 'Folder colour', 'Blue', 'Red'],
  ['signal', 'Signal status', 'Stable', 'Lost'],
  ['officer', 'Duty officer', 'Vega', 'Vega'],
];
function Reports({ onSolved }: { onSolved: () => void }) {
  const [sel, setSel] = useState<string[]>([]);
  const { status, submit, reset } = useCheck('final-VERIFY', onSolved);
  const pct = Math.round((sel.length / 5) * 100);
  const toggle = (id: string) => {
    reset();
    beep();
    setSel(sel.includes(id) ? sel.filter((x) => x !== id) : [...sel, id]);
  };
  return (
    <div className="report-console">
      <div className="reports-preview">
        <div className="report-thumb">
          <Img src={ASSETS.reportA} alt="Report A — Original" className="banner" />
          <div className="hud-corners" aria-hidden="true"><i /><i /><i /><i /></div>
          <span className="report-thumb-tag">REPORT A · ORIGINAL</span>
        </div>
        <div className="report-thumb suspect">
          <Img src={ASSETS.reportB} alt="Report B — Suspect Copy" className="banner" />
          <div className="hud-corners" aria-hidden="true"><i /><i /><i /><i /></div>
          <div className="banner-scan" aria-hidden="true" />
          <span className="report-thumb-tag suspect">REPORT B · VERIFY</span>
        </div>
      </div>

      <div className="report-hud" role="progressbar" aria-valuenow={sel.length} aria-valuemin={0} aria-valuemax={5} aria-label="Altered fields flagged">
        <div className="report-hud-top">
          <span>DISCREPANCIES FLAGGED: <strong>{sel.length} / 5</strong></span>
          <div className="anomaly-dots" aria-hidden="true">
            {[0, 1, 2, 3, 4].map((i) => <i key={i} className={i < sel.length ? 'on' : ''} />)}
          </div>
        </div>
        <div className="progress-track" aria-hidden="true">
          <div className="progress-fill" style={{ width: `${pct}%` }} />
        </div>
      </div>

      <div className="report-shell">
        <table className="report report-table">
          <thead>
            <tr>
              <th scope="col">Field</th>
              <th scope="col">Report A</th>
              <th scope="col">Report B <small>(tap to flag)</small></th>
            </tr>
          </thead>
          <tbody>
            {FIELDS.map(([id, name, a, b]) => {
              const flagged = sel.includes(id);
              return (
                <tr key={id} className={flagged ? 'is-flagged' : ''}>
                  <th scope="row">{name}</th>
                  <td className="report-orig">{a}</td>
                  <td>
                    <button
                      type="button"
                      className={`report-chip ${flagged ? 'flagged' : ''}`}
                      aria-pressed={flagged}
                      aria-label={`${name}: ${b}`}
                      onClick={() => toggle(id)}
                    >
                      <span className="report-chip-val">{b}</span>
                      <span className="report-chip-mark" aria-hidden="true">{flagged ? '⚑ FLAGGED' : 'FLAG'}</span>
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="report-actions">
        {sel.length > 0 && (
          <button type="button" className="ghost report-reset" onClick={() => { reset(); setSel([]); }}>
            Clear flags
          </button>
        )}
        <button className={`btn report-cta ${sel.length === 5 ? 'gold ready' : ''}`} disabled={sel.length !== 5} onClick={() => submit([...sel].sort().join(','))}>
          FLAG {sel.length}/5 ALTERED FIELDS
        </button>
      </div>
      <Feedback status={status} ok="Forgery exposed." error="At least one flag is wrong." />
    </div>
  );
}

export function FinalPuzzle({ branch, onSolved }: { branch: Branch; onSolved: () => void }) {
  switch (branch) {
    case 'MIRROR': return <Layers onSolved={onSolved} />;
    case 'DRAWER': return <Keys onSolved={onSolved} />;
    case 'RADIO': return (<><p className="endpoints">START: level 3 · END: level 3</p><Orderer className="grid" puzzle="final-RADIO" slots={5} items={waveItems} onSolved={onSolved} ok="Waveform complete." /></>);
    case 'PULSE': return (<><p className="endpoints">SOURCE sends ● · CORE receives ●</p><Orderer className="grid" puzzle="final-PULSE" slots={5} items={modItems} onSolved={onSolved} ok="Power restored." /></>);
    case 'TRUST': return <Orderer puzzle="final-TRUST" slots={5} items={msgItems} onSolved={onSolved} ok="Original record recovered." />;
    case 'VERIFY': return <Reports onSolved={onSolved} />;
  }
}
