import { ReactNode, useEffect, useRef, useState } from 'react';
import { ASSETS, HINTS, WHATSAPP_URL } from '../data/content';
import { check, isPreviewMode } from '../data/mockApi';
import { apiClient } from '../api/client';

let soundOn = false;
export const setSound = (v: boolean) => { soundOn = v; };
let ctx: AudioContext | undefined;
export function beep(freq = 520, ms = 130) {
  if (!soundOn) return;
  ctx ??= new AudioContext();
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.frequency.value = freq; g.gain.value = 0.06;
  o.connect(g).connect(ctx.destination); o.start(); o.stop(ctx.currentTime + ms / 1000);
}

export function VisitorBadge({ challengeId }: { challengeId: string }) {
  const [count, setCount] = useState<number | null>(null);
  useEffect(() => {
    if (isPreviewMode()) {
      setCount(1);
      return;
    }
    let active = true;
    apiClient.recordChallengeVisit(challengeId)
      .then((res) => { if (active) setCount(res.visitorCount); })
      .catch(() => {});
    return () => { active = false; };
  }, [challengeId]);
  if (count === null) return null;
  return (
    <span className="visitor-badge" aria-label={`${count} agents visited`}>
      {count} {count === 1 ? 'agent' : 'agents'} visited
    </span>
  );
}

/** Image with a fallback that shows until (and unless) the file loads. */
export function Img({ src, alt, className = '', children }: { src: string; alt: string; className?: string; children?: ReactNode }) {
  const [state, set] = useState<'loading' | 'ok' | 'missing'>('loading');
  return (
    <div className={`img ${className} ${state}`}>
      {state !== 'ok' && <div className="fallback" role={alt ? 'img' : undefined} aria-label={alt || undefined}>{children}</div>}
      {state !== 'missing' && <img src={src} alt={alt} onLoad={() => set('ok')} onError={() => set('missing')} />}
    </div>
  );
}

export const Emblem = ({ size = 56 }: { size?: number }) => (
  <div style={{ width: size, height: size, flex: 'none' }}>
    <Img src={ASSETS.logo} alt="TCB emblem" className="fill">
      <svg viewBox="0 0 64 64" width="100%" height="100%" fill="none" stroke="currentColor" strokeWidth="2.5">
        <path d="M32 3l25 12v18c0 14-11 23-25 28C18 56 7 47 7 33V15z" />
        <circle cx="32" cy="31" r="13" /><path d="M32 22v9l7 4" />
      </svg>
    </Img>
  </div>
);

export const Silhouette = () => (
  <svg viewBox="0 0 100 100" className="silhouette" aria-hidden="true">
    <circle cx="50" cy="36" r="19" /><path d="M14 100c2-28 18-40 36-40s34 12 36 40z" />
  </svg>
);

export const PipFace = () => (
  <Img src={ASSETS.pip} alt="PIP-7" className="avatar">
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <rect x="10" y="16" width="44" height="36" rx="12" fill="#123a5c" stroke="#4fd8ff" strokeWidth="2" />
      <circle cx="24" cy="33" r="5" fill="#4fd8ff" /><circle cx="40" cy="33" r="5" fill="#4fd8ff" />
      <path d="M25 43q7 4 14 0M32 16V7" stroke="#4fd8ff" strokeWidth="2" fill="none" /><circle cx="32" cy="6" r="3" fill="#ffc861" />
    </svg>
  </Img>
);

export function Speaker({ name, src, text, children }: { name: string; src: string; text: string; children?: ReactNode }) {
  return (
    <section className="comms panel">
      <Img src={src} alt={name} className="portrait"><Silhouette /></Img>
      <div>
        <p className="eyebrow"><i className="live" />{name}</p>
        <p>{text}</p>
        {children}
      </div>
    </section>
  );
}

export function Modal({ title, onClose, className = '', children }: { title: string; onClose: () => void; className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  return (
    <dialog ref={ref} className={`panel modal ${className}`.trim()} onClose={onClose} aria-label={title}>
      <header><h2>{title}</h2><button className="ghost" onClick={onClose}>Close</button></header>
      {children}
    </dialog>
  );
}

export function PipChat({ onClose, hint }: { onClose: () => void; hint: string }) {
  const [log, setLog] = useState<[boolean, string][]>([[false, 'PIP-7 online. How can I help, Agent?']]);
  const ask = (q: string, a: string) => setLog((l) => [...l, [true, q], [false, a]]);
  return (
    <Modal title="Ask PIP-7" onClose={onClose}>
      <div className="row"><PipFace /><span className="eyebrow"><i className="live" />Online · mock chat</span></div>
      <div className="chat" aria-live="polite">{log.map(([me, t], i) => <p key={i} className={me ? 'me' : ''}>{t}</p>)}</div>
      <div className="chips">
        <button onClick={() => ask('Give me a nudge.', hint)}>Give me a nudge</button>
        <button onClick={() => ask('Are you sure about this?', 'I am 4.8 out of 5 sure.')}>Are you sure?</button>
        <button onClick={() => ask('What is my mission?', 'Recover the fragments. Try not to break the timeline.')}>My mission?</button>
      </div>
      <a className="btn ghost" href={WHATSAPP_URL} target="_blank" rel="noreferrer">CONTINUE IN WHATSAPP</a>
    </Modal>
  );
}

const HINT_CHALLENGE_MAP: Record<string, string> = {
  LENS: 'LENS_ANOMALIES',
  FREQUENCY: 'FREQ_RECONSTRUCT',
  CONTACT: 'CONTACT_ECHO',
};

export function Assist({ hintKey, initialLevel = 0 }: { hintKey: string; initialLevel?: number }) {
  const previewHints = HINTS[hintKey] || ['Check the evidence carefully.', 'Look for what changed.', 'Review the mission details.'];
  const [level, setLevel] = useState(initialLevel);
  const [hints, setHints] = useState<string[]>(() => (initialLevel > 0 ? previewHints.slice(0, initialLevel) : []));
  const [chat, setChat] = useState(false);

  useEffect(() => {
    setLevel(initialLevel);
    setHints(initialLevel > 0 ? previewHints.slice(0, initialLevel) : []);
  }, [hintKey, initialLevel]);

  const requestNextHint = async () => {
    if (isPreviewMode()) {
      const next = Math.min(3, level + 1);
      setLevel(next);
      setHints(previewHints.slice(0, next));
      return;
    }
    try {
      const challengeId = HINT_CHALLENGE_MAP[hintKey] || hintKey;
      const res = await apiClient.requestHint(challengeId);
      setLevel(res.hintLevel);
      setHints(res.hints);
    } catch {
      const next = Math.min(3, level + 1);
      setLevel(next);
      setHints(previewHints.slice(0, next));
    }
  };

  return (
    <aside className="assist">
      <div className="row">
        <button className="ghost" onClick={requestNextHint} disabled={level === 3}>
          HINT {level}/3
        </button>
        <button className="ghost" onClick={() => setChat(true)}>ASK PIP-7</button>
      </div>
      {level > 0 && (
        <ol className="panel hints" aria-live="polite">{hints.map((h) => <li key={h}>{h}</li>)}</ol>
      )}
      {chat && <PipChat onClose={() => setChat(false)} hint={hints[Math.max(0, hints.length - 1)] || previewHints[0]} />}
    </aside>
  );
}

/** Shared submit + feedback logic for every puzzle. */
export function useCheck(puzzle: string, onSolved: () => void) {
  const [status, setStatus] = useState<'idle' | 'loading' | 'ok' | 'error'>('idle');
  const submit = async (answer: string) => {
    if (status === 'loading' || status === 'ok') return false;
    setStatus('loading');
    const ok = await check(puzzle, answer);
    setStatus(ok ? 'ok' : 'error');
    beep(ok ? 880 : 180, ok ? 250 : 200);
    if (ok) setTimeout(onSolved, 900);
    return ok;
  };
  return { status, submit, reset: () => setStatus('idle') };
}

export function Feedback({ status, ok = 'Confirmed.', error = 'Not quite. Try again.' }: { status: string; ok?: string; error?: string }) {
  return (
    <p className={`feedback ${status}`} role="status">
      {status === 'loading' && '… Checking'}
      {status === 'ok' && `✓ ${ok}`}
      {status === 'error' && `✕ ${error}`}
    </p>
  );
}

/** Drag-and-drop with a tap-to-pick / tap-to-place alternative. */
export function Orderer({ items, puzzle, slots, onSolved, ok, className = '' }: {
  items: { id: string; label: string; node: ReactNode }[];
  puzzle: string; slots: number; onSolved: () => void; ok?: string; className?: string;
}) {
  const [placed, setPlaced] = useState<(string | null)[]>(Array(slots).fill(null));
  const [picked, setPicked] = useState<string | null>(null);
  const { status, submit, reset } = useCheck(puzzle, onSolved);
  const byId = (id: string) => items.find((i) => i.id === id)!;
  const locked = status === 'ok' || status === 'loading';

  const place = (slot: number, id: string | null) => {
    if (locked) return;
    reset(); setPicked(null); beep();
    setPlaced((p) => {
      const next = p.map((x) => (x === id ? null : x));
      if (id) {
        const from = p.indexOf(id);
        if (from >= 0) next[from] = p[slot]; // swap when moving between slots
      }
      next[slot] = id;
      return next;
    });
  };
  const card = (id: string) => (
    <button
      className={`piece ${picked === id ? 'picked' : ''}`} draggable={!locked} aria-pressed={picked === id}
      aria-label={byId(id).label}
      onDragStart={(e) => e.dataTransfer.setData('text', id)}
      onClick={(e) => { e.stopPropagation(); if (!locked) setPicked(picked === id ? null : id); }}
    >{byId(id).node}</button>
  );
  const pool = items.filter((i) => !placed.includes(i.id));

  return (
    <div className={`orderer ${className}`}>
      <div className="pool" aria-label="Available cards">
        {pool.length ? pool.map((i) => <div key={i.id}>{card(i.id)}</div>) : <p className="help">All slots are filled.</p>}
      </div>
      <ol className="slots">
        {placed.map((id, n) => (
          <li key={n} onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => { e.preventDefault(); place(n, e.dataTransfer.getData('text')); }}>
            <span className="num">{n + 1}</span>
            {picked && picked !== id ? (
              <button className="slot" onClick={() => place(n, picked)}>Place in slot {n + 1}{id ? ' (swap)' : ''}</button>
            ) : id ? (
              <>{card(id)}<button className="ghost x" aria-label={`Remove from slot ${n + 1}`} disabled={locked} onClick={() => place(n, null)}>✕</button></>
            ) : <div className="slot empty">Empty</div>}
          </li>
        ))}
      </ol>
      <button className="btn" disabled={placed.includes(null) || locked} onClick={() => submit(placed.join(','))}>CONFIRM ORDER</button>
      <Feedback status={status} ok={ok} />
    </div>
  );
}
