import { FormEvent, useEffect, useRef, useState } from 'react';
import { ASSETS, BRANCHES, Branch, NULL_LINES, ROUTES, VOICES } from '../data/content';
import { Emblem, Img, Silhouette, beep } from '../components/ui';
import { apiClient, CertificateResponse, LeaderboardEntry } from '../api/client';
import { isPreviewMode } from '../data/mockApi';
import { playVoice, stopVoice } from '../utils/voice';

/** Character-by-character typing effect for monitor transmissions. */
function useTypewriter(text: string, instant: boolean, speed = 22) {
  const [count, setCount] = useState(instant ? text.length : 0);

  useEffect(() => {
    if (instant) {
      setCount(text.length);
      return;
    }
    let i = 0;
    setCount(0);
    const timer = window.setInterval(() => {
      i += 1;
      setCount(i);
      if (i >= text.length) window.clearInterval(timer);
    }, speed);
    return () => window.clearInterval(timer);
  }, [text, instant, speed]);

  const done = instant || count >= text.length;
  return { shown: text.slice(0, instant ? text.length : count), done };
}

const MULTIVERSE_WHISPERS = [
  'EVERY CHOICE SPLITS THE GLASS',
  'TIMELINES REMEMBER WHAT YOU FORGET',
  'NO SINGLE FUTURE HOLDS THE KEY',
  'MIDNIGHT OPENS EVERY DOOR AT ONCE',
] as const;

const CIPHER_GLYPHS = 'ΔΛΞΠΣΦΨΩ01#@*✦◇';

/** Cycles through cryptic multiverse lines with a brief scramble-decode animation. */
function MultiverseWhisper() {
  const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const [idx, setIdx] = useState(0);
  const target = MULTIVERSE_WHISPERS[idx];
  const [display, setDisplay] = useState<string>(target);

  useEffect(() => {
    if (reduced) {
      setDisplay(target);
      return;
    }
    let frame = 0;
    const total = target.length + 10;
    const scramble = window.setInterval(() => {
      frame += 1;
      const revealed = Math.max(0, frame - 4);
      const next = target
        .split('')
        .map((ch, i) => {
          if (ch === ' ') return ' ';
          if (i < revealed) return ch;
          return CIPHER_GLYPHS[(i * 7 + frame * 3) % CIPHER_GLYPHS.length];
        })
        .join('');
      setDisplay(next);
      if (frame >= total) {
        setDisplay(target);
        window.clearInterval(scramble);
      }
    }, 36);

    const rotate = window.setTimeout(() => {
      setIdx((prev) => (prev + 1) % MULTIVERSE_WHISPERS.length);
    }, 4800);

    return () => {
      window.clearInterval(scramble);
      window.clearTimeout(rotate);
    };
  }, [idx, target, reduced]);

  return (
    <div className="null-whisper" aria-label="Intercepted multiverse signal">
      <p className="null-whisper-tag">
        <i className="null-dot NULL" aria-hidden="true" />
        <span>INTERCEPTED · RIFT-00 // UNLISTED TIMELINE</span>
      </p>
      <p className="null-whisper-text" data-text={display}>{display}</p>
      <p className="null-whisper-sub" aria-hidden="true">
        <span>Δt = ∞</span>
        <span>·</span>
        <span>BRANCH ???</span>
        <span>·</span>
        <span>00:00:00</span>
      </p>
    </div>
  );
}

/** Atmospheric story-matched backdrop for NULL's final transmission. */
function NullBackdrop() {
  return (
    <div className="null-bg" aria-hidden="true">
      <div className="null-bg-grid" />
      <div className="null-bg-orb orb-violet" />
      <div className="null-bg-orb orb-cyan" />
      <div className="null-bg-orb orb-gold" />
      <div className="null-bg-ring ring-a" />
      <div className="null-bg-ring ring-b" />
      <div className="null-bg-ring ring-c" />
      <div className="null-bg-scan" />
      <div className="null-bg-motes">
        {Array.from({ length: 14 }, (_, i) => <i key={i} />)}
      </div>
    </div>
  );
}

export const Sphere = ({ dark = false }) => (
  <div className={`sphere ${dark ? 'dark' : ''}`} aria-hidden="true">
    <Img src={dark ? ASSETS.coreDark : ASSETS.core} alt="" className="fill"><div className="orb" /></Img>
    <i /><i /><i />
  </div>
);

const SEAL_WORDS = [
  { key: 'CURIOSITY', clue: 'I · A spark that leans across the glass to question what is seen.', label: 'MIRROR (A↔Z)', cipher: 'XFIRLHRGB' },
  { key: 'HOPE', clue: 'II · The quiet ember humming when the static turns to snow.', label: 'SHIFT (back 5)', cipher: 'MTUJ' },
  { key: 'CONNECTION', clue: 'III · The thread between two distant voices, waiting to be named.', label: 'BACKWARD', cipher: 'NOITCENNOC' },
  { key: 'LIGHT', clue: 'IV · What breaks the final midnight seal when timelines start anew.', label: 'LATIN', cipher: 'LUX' },
] as const;

type TermEntry = {
  id: number;
  kind: 'sys' | 'clue' | 'user' | 'ok' | 'err' | 'whisper';
  text: string;
};

export function Null({ onDone, onBack }: { onDone: () => void; onBack?: () => void }) {
  const [n, setN] = useState(1);
  const [skipTyping, setSkipTyping] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
  );
  const [termMode, setTermMode] = useState(false);
  const [boundCount, setBoundCount] = useState(0);
  const [cmd, setCmd] = useState('');
  const [binding, setBinding] = useState(false);
  const [termErr, setTermErr] = useState(false);
  const [termLog, setTermLog] = useState<TermEntry[]>([]);
  const nextLogId = useRef(1);
  const monitorBodyRef = useRef<HTMLDivElement>(null);
  const cmdInputRef = useRef<HTMLInputElement>(null);

  const visibleLines = NULL_LINES.slice(0, n);
  const activeIdx = visibleLines.length - 1;
  const [activeWho, activeLine] = visibleLines[activeIdx];
  const typed = useTypewriter(activeLine, skipTyping, activeWho === 'NULL' ? 24 : 18);
  const dialogueDone = n >= NULL_LINES.length && typed.done;
  const allBound = boundCount >= SEAL_WORDS.length;

  const pushLog = (kind: TermEntry['kind'], text: string) => {
    const id = nextLogId.current++;
    setTermLog((prev) => [...prev, { id, kind, text }]);
  };

  useEffect(() => {
    if (termMode) {
      stopVoice();
      return;
    }
    playVoice(VOICES.nullLines[n - 1]);
  }, [n, termMode]);

  useEffect(() => () => stopVoice(), []);

  useEffect(() => {
    const el = monitorBodyRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [n, typed.shown, termLog, termMode]);

  useEffect(() => {
    if (termMode && !binding) {
      cmdInputRef.current?.focus({ preventScroll: true });
    }
  }, [termMode, boundCount, binding]);

  const enterTerminal = () => {
    setTermMode(true);
    setTermLog([
      { id: nextLogId.current++, kind: 'sys', text: 'OVERRIDE TERMINAL ACTIVE // 4 ANCHORS LOCKED' },
      { id: nextLogId.current++, kind: 'sys', text: 'TYPE WORD TO UNLOCK · "HINT" FOR WHISPER' },
      { id: nextLogId.current++, kind: 'clue', text: `[LOCK 1/4] ${SEAL_WORDS[0].clue}` },
    ]);
    beep(360, 140);
  };

  const handleAdvance = () => {
    if (!typed.done) {
      setSkipTyping(true);
      return;
    }
    if (n < NULL_LINES.length) {
      setSkipTyping(
        typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
      );
      setN((prev) => prev + 1);
      beep(260);
      return;
    }
    enterTerminal();
  };

  const triggerBind = () => {
    if (binding || !allBound) return;
    setBinding(true);
    pushLog('ok', 'BINDING TIMELINE 2027...');
    pushLog('ok', 'FIRST LIGHT RESTORED.');
    beep(880, 320);
    window.setTimeout(onDone, 1050);
  };

  const triggerWhisper = () => {
    if (binding || allBound) return;
    const current = SEAL_WORDS[boundCount];
    pushLog('whisper', `WHISPER (${current.label}): ${current.cipher}`);
    beep(440, 100);
  };

  const handleCommand = (e: FormEvent) => {
    e.preventDefault();
    if (binding) return;
    const raw = cmd.trim();
    if (!raw) return;
    const upper = raw.toUpperCase();
    setCmd('');
    setTermErr(false);
    pushLog('user', `> ${upper}`);

    if (upper === 'HELP') {
      pushLog('sys', 'COMMANDS: <WORD>, UNLOCK <WORD>, HINT, STATUS, CLEAR');
      return;
    }
    if (upper === 'STATUS') {
      pushLog('sys', `NODES STABILIZED: ${boundCount}/4`);
      return;
    }
    if (upper === 'CLEAR') {
      setTermLog(
        allBound
          ? [{ id: nextLogId.current++, kind: 'ok', text: '4/4 ANCHORS READY · TYPE "BIND"' }]
          : [{ id: nextLogId.current++, kind: 'clue', text: `[LOCK ${boundCount + 1}/4] ${SEAL_WORDS[boundCount].clue}` }],
      );
      return;
    }
    if (upper === 'HINT' || upper === 'WHISPER') {
      if (allBound) {
        pushLog('sys', 'TYPE "BIND" TO SEAL TIMELINE 2027.');
      } else {
        triggerWhisper();
      }
      return;
    }

    if (allBound) {
      if (upper === 'BIND' || upper === 'BIND TIMELINE' || upper === 'SEAL') {
        triggerBind();
      } else {
        setTermErr(true);
        pushLog('err', 'UNKNOWN CMD · TYPE "BIND" TO PROCEED');
        beep(190, 180);
      }
      return;
    }

    const cleaned = upper.replace(/^UNLOCK\s+/, '').trim();
    const current = SEAL_WORDS[boundCount];
    if (cleaned === current.key) {
      const nextCount = boundCount + 1;
      setBoundCount(nextCount);
      pushLog('ok', `[NODE 0${nextCount} STABILIZED] · ${current.key}`);
      beep(520 + boundCount * 110, 180);
      if (nextCount < SEAL_WORDS.length) {
        pushLog('clue', `[LOCK ${nextCount + 1}/4] ${SEAL_WORDS[nextCount].clue}`);
      } else {
        pushLog('ok', 'ALL 4 ANCHORS SYNCHRONIZED.');
        pushLog('sys', 'TYPE "BIND" TO SEAL TIMELINE 2027.');
      }
    } else {
      setTermErr(true);
      pushLog('err', 'ACCESS DENIED // TIMELINE DESYNC');
      beep(190, 180);
    }
  };

  const speakerClass = termMode
    ? binding
      ? 'speaker-gold is-binding'
      : allBound
        ? 'speaker-gold'
        : 'speaker-term'
    : activeWho === 'NULL'
      ? 'speaker-null'
      : activeWho === 'Vega'
        ? 'speaker-vega'
        : 'speaker-pip';

  return (
    <main className="stage center null-stage">
      <NullBackdrop />

      {onBack && (
        <button type="button" className="ghost null-back-btn" onClick={onBack} aria-label="Back to files">
          ← BACK TO FILES
        </button>
      )}

      <MultiverseWhisper />

      <div className="null-scene">
        <div className="null-aura" aria-hidden="true" />
        <div className="null-figure-frame">
          <img className="null-figure-gif" src={ASSETS.nul} alt="NULL" />
          <div className="null-figure-scan" aria-hidden="true" />
          <div className="null-figure-vignette" aria-hidden="true" />
        </div>
      </div>

      <h1 className="glitch null-title">NULL</h1>

      <section
        className={`null-comm-frame ${speakerClass} ${termMode ? 'is-terminal' : ''} ${termErr ? 'term-error' : ''}`}
        aria-label={termMode ? 'NULL override terminal' : 'NULL communication monitor'}
      >
        <div className="null-node-bars" aria-hidden="true">
          {SEAL_WORDS.map((w, i) => (
            <i key={w.key} className={i < boundCount ? 'on' : i === boundCount && termMode ? 'active' : ''} />
          ))}
        </div>

        <div
          className="null-comm-viewport"
          onClick={() => {
            if (termMode) {
              cmdInputRef.current?.focus({ preventScroll: true });
            } else if (!typed.done) {
              setSkipTyping(true);
            }
          }}
        >
          <div className="null-comm-world">
            <img className="null-comm-img" src={ASSETS.echoComm} alt="Holographic communication chamber monitor" />
            <div className="null-room-fx" aria-hidden="true" />

            <div className={`null-monitor-screen ${termMode ? 'terminal-mode' : typed.done ? 'settled' : 'is-typing'}`} aria-live="polite">
              <div className="null-monitor-scan" aria-hidden="true" />
              <div className="null-monitor-head">
                <span className="null-monitor-signal">
                  <i className={`null-dot ${termMode ? (allBound ? 'Vega' : 'NULL') : activeWho}`} />
                  {termMode
                    ? binding
                      ? 'TIMELINE // BINDING'
                      : allBound
                        ? 'TERMINAL // READY'
                        : 'TERMINAL // OVERRIDE'
                    : activeWho === 'NULL'
                      ? 'SIGNAL // UNKNOWN'
                      : `LINK // ${activeWho.toUpperCase()}`}
                </span>
                <span className="null-monitor-count">
                  {termMode ? `NODES ${boundCount}/4` : `${n}/${NULL_LINES.length}`}
                </span>
              </div>

              <div className="null-monitor-body" ref={monitorBodyRef}>
                {!termMode ? (
                  visibleLines.map(([who, line], idx) => {
                    const isActive = idx === activeIdx;
                    return (
                      <p key={`${idx}-${who}`} className={`null-monitor-line ${who} ${isActive ? 'active' : 'past'}`}>
                        <b>{who}</b>
                        <span>
                          {isActive ? typed.shown : line}
                          {isActive && !typed.done && <span className="null-cursor" aria-hidden="true" />}
                        </span>
                      </p>
                    );
                  })
                ) : (
                  termLog.map((entry) => (
                    <p key={entry.id} className={`null-term-line ${entry.kind}`}>
                      {entry.text}
                    </p>
                  ))
                )}
              </div>

              {termMode ? (
                <form className="null-term-form" onSubmit={handleCommand}>
                  <span className="null-term-prompt" aria-hidden="true">&gt;</span>
                  <input
                    ref={cmdInputRef}
                    className="null-term-input"
                    value={cmd}
                    disabled={binding}
                    autoComplete="off"
                    autoCapitalize="characters"
                    spellCheck={false}
                    aria-label={allBound ? 'Type BIND to seal timeline' : `Enter word for lock ${boundCount + 1}`}
                    placeholder={binding ? 'SEALING...' : allBound ? 'TYPE BIND' : 'ENTER WORD'}
                    onChange={(e) => {
                      setCmd(e.target.value.toUpperCase());
                      if (termErr) setTermErr(false);
                    }}
                  />
                  <button type="submit" className="null-term-send" disabled={binding || !cmd.trim()} aria-label="Execute command">
                    ↵
                  </button>
                </form>
              ) : (
                !typed.done && (
                  <span className="null-skip-hint" aria-hidden="true">tap monitor to reveal</span>
                )
              )}
            </div>
          </div>
        </div>
      </section>

      {!termMode ? (
        <button className={`btn null-cta ${dialogueDone ? 'gold' : ''}`} onClick={handleAdvance}>
          {!typed.done ? 'SKIP TYPING' : dialogueDone ? 'OPEN OVERRIDE TERMINAL' : 'CONTINUE'}
        </button>
      ) : (
        <div className="null-term-actions">
          {!allBound ? (
            <button type="button" className="ghost null-whisper-btn" disabled={binding} onClick={triggerWhisper}>
              RUN &ldquo;HINT&rdquo; (WHISPER)
            </button>
          ) : (
            <button type="button" className="btn gold null-cta" disabled={binding} onClick={triggerBind}>
              {binding ? 'BINDING TIMELINE...' : 'BIND TIMELINE 2027'}
            </button>
          )}
        </div>
      )}
    </main>
  );
}

const CityArt = () => (
  <svg viewBox="0 0 400 220" preserveAspectRatio="xMidYMax slice">
    <rect width="400" height="220" fill="url(#sky)" />
    <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#060a1c" /><stop offset="1" stopColor="#3b2a63" /></linearGradient></defs>
    {Array.from({ length: 17 }, (_, i) => <rect key={i} x={i * 24} y={120 + ((i * 47) % 70)} width="20" height="120" fill="#0a1026" />)}
    {Array.from({ length: 60 }, (_, i) => <rect key={i} x={(i * 67) % 396} y={190 + ((i * 13) % 28)} width="3" height="3" fill="#ffc861" />)}
  </svg>
);

const AMBIENT_COLORS = ['#ffc861', '#ffe7a8', '#4fd8ff', '#a78bfa', '#f472b6'];

/** Ambient multiverse stardust & distant fireworks canvas for the Ending page. */
function EndingCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const motes = Array.from({ length: 58 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 0.9 + Math.random() * 2.1,
      vx: (Math.random() - 0.5) * 0.28,
      vy: -0.18 - Math.random() * 0.42,
      phase: Math.random() * Math.PI * 2,
      color: AMBIENT_COLORS[Math.floor(Math.random() * AMBIENT_COLORS.length)],
    }));

    type BurstSpark = {
      x: number;
      y: number;
      vx: number;
      vy: number;
      alpha: number;
      decay: number;
      size: number;
      color: string;
    };
    const sparks: BurstSpark[] = [];

    const spawnBurst = (cx: number, cy: number) => {
      const c1 = AMBIENT_COLORS[Math.floor(Math.random() * AMBIENT_COLORS.length)];
      const c2 = AMBIENT_COLORS[Math.floor(Math.random() * 3)];
      const count = 28 + Math.floor(Math.random() * 18);
      for (let i = 0; i < count; i++) {
        const a = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.2;
        const speed = 0.8 + Math.random() * 2.4;
        sparks.push({
          x: cx,
          y: cy,
          vx: Math.cos(a) * speed,
          vy: Math.sin(a) * speed,
          alpha: 0.85,
          decay: 0.008 + Math.random() * 0.008,
          size: 1.1 + Math.random() * 1.5,
          color: i % 3 === 0 ? c2 : c1,
        });
      }
    };

    let lastBurst = performance.now() - 900;
    let rafId = 0;

    const tick = (now: number) => {
      ctx.clearRect(0, 0, width, height);

      // Periodic soft distant fireworks
      if (now - lastBurst > 1900) {
        lastBurst = now;
        const side = Math.random() < 0.5 ? 0.1 + Math.random() * 0.24 : 0.66 + Math.random() * 0.24;
        spawnBurst(width * side, height * (0.12 + Math.random() * 0.42));
      }

      // Drifting golden/cyan stardust motes
      for (let i = 0; i < motes.length; i++) {
        const m = motes[i];
        m.x += m.vx + Math.sin(now * 0.0006 + m.phase) * 0.12;
        m.y += m.vy;
        if (m.y < -8) {
          m.y = height + 8;
          m.x = Math.random() * width;
        }
        if (m.x < -8) m.x = width + 8;
        if (m.x > width + 8) m.x = -8;
        const twinkle = 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(now * 0.002 + m.phase));
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fillStyle = m.color;
        ctx.globalAlpha = twinkle;
        ctx.fill();
      }

      // Distant firework bursts
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.vx *= 0.985;
        s.vy = s.vy * 0.985 + 0.02;
        s.x += s.vx;
        s.y += s.vy;
        s.alpha -= s.decay;
        if (s.alpha <= 0.01) {
          sparks.splice(i, 1);
          continue;
        }
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
        ctx.fillStyle = s.color;
        ctx.globalAlpha = s.alpha;
        ctx.fill();
      }

      ctx.globalAlpha = 1;
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return <canvas ref={canvasRef} className="end-bg-canvas" aria-hidden="true" />;
}

/** Atmospheric multiverse + New Year backdrop for the wish screen. */
function EndingBackdrop() {
  return (
    <div className="end-bg" aria-hidden="true">
      <div className="end-bg-grid" />
      <div className="end-bg-orb orb-gold" />
      <div className="end-bg-orb orb-cyan" />
      <div className="end-bg-orb orb-violet" />
      <div className="end-bg-ring ring-outer" />
      <div className="end-bg-ring ring-inner" />
      <EndingCanvas />
      <div className="end-bg-vignette" />
    </div>
  );
}

const NEW_YEAR_TARGET = new Date(2027, 0, 1, 0, 0, 0).getTime();

function useNewYearCountdown() {
  const [remaining, setRemaining] = useState(() => Math.max(0, NEW_YEAR_TARGET - Date.now()));

  useEffect(() => {
    if (remaining <= 0) return;
    const timer = window.setInterval(() => {
      const next = Math.max(0, NEW_YEAR_TARGET - Date.now());
      setRemaining(next);
      if (next <= 0) window.clearInterval(timer);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [remaining <= 0]);

  const totalSeconds = Math.floor(remaining / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return {
    unlocked: remaining <= 0,
    days,
    hours,
    minutes,
    seconds,
  };
}

const pad2 = (n: number) => String(n).padStart(2, '0');

export function Ending({ branch, onSave, onReplay }: { branch: Branch; onSave: () => void; onReplay?: () => void }) {
  const info = BRANCHES[branch];
  const anchors = ['CURIOSITY', 'HOPE', 'CONNECTION', 'LIGHT'];
  const countdown = useNewYearCountdown();

  return (
    <main className="stage center end-stage">
      <EndingBackdrop />

      <div className="hud-strip core-hud-strip end-hud-strip">
        <span className="hud-pill"><i className="live gold" />TIMELINE // 2027</span>
        <span className="hud-pill muted">FILE: {info.route}</span>
        <span className="hud-pill muted">STATUS: {countdown.unlocked ? 'RESTORED' : 'TIME-LOCKED'}</span>
      </div>

      <div className="end-city-card holo-panel">
        <div className="hud-corners" aria-hidden="true"><i /><i /><i /><i /></div>
        <Img src={ASSETS.ending} alt="Multiverse city under fireworks" className="fill"><CityArt /></Img>
        <div className="end-city-scrim" aria-hidden="true" />
        <div className="banner-scan" aria-hidden="true" />
        {[[18, 26, 0], [72, 20, 0.7], [46, 38, 1.4], [86, 44, 2.1]].map(([x, y, d]) => (
          <span key={x} className="firework" style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${d}s` }} />
        ))}
        <span className="end-city-badge">
          <i className="live gold" aria-hidden="true" />
          FIRST LIGHT · 00:00:00
        </span>
      </div>

      <header className="end-hero">
        <p className="eyebrow end-eyebrow">First Light — Mission Complete</p>
        <h1 className="end-title">
          <span>Happy New Year</span>
          <strong className="end-year">2027</strong>
        </h1>
        <div className="end-agent-pill">
          <i className="live gold" aria-hidden="true" />
          <span>To You</span>
        </div>
      </header>

      <section
        className={`end-wish-card holo-panel ${countdown.unlocked ? 'is-unlocked' : 'is-locked'}`}
        aria-label={countdown.unlocked ? 'New Year wish' : 'New Year wish unlocks at midnight'}
      >
        <div className="hud-corners" aria-hidden="true"><i /><i /><i /><i /></div>
        <div className="end-wish-sheen" aria-hidden="true" />

        <div className="end-wish-content" aria-hidden={!countdown.unlocked}>
          <div className="end-wish-head">
            <span className="file-code">TRANSMISSION // PART II OF II · {branch}</span>
            <span className="end-wish-seal">✦ {info.fragment}</span>
          </div>
          <blockquote className="end-wish-quote">&ldquo;{info.wish}&rdquo;</blockquote>
          <p className="help" style={{ marginTop: '0.75rem', fontSize: '0.78rem', opacity: 0.72 }}>
            [Missing PART I? Check the archive post where you found the gold code.]
          </p>
          <div className="end-anchors" aria-label="Recovered anchor words">
            {anchors.map((word) => (
              <span key={word}>{word}</span>
            ))}
          </div>
        </div>

        {!countdown.unlocked && (
          <div className="end-wish-lock" role="timer" aria-live="off">
            <p className="end-lock-kicker">
              <i className="live gold" aria-hidden="true" />
              TIME-LOCKED // 01 JAN · 00:00
            </p>
            <div className="end-countdown-grid">
              <div className="end-cd-cell">
                <strong>{pad2(countdown.days)}</strong>
                <span>DAYS</span>
              </div>
              <span className="end-cd-sep" aria-hidden="true">:</span>
              <div className="end-cd-cell">
                <strong>{pad2(countdown.hours)}</strong>
                <span>HRS</span>
              </div>
              <span className="end-cd-sep" aria-hidden="true">:</span>
              <div className="end-cd-cell">
                <strong>{pad2(countdown.minutes)}</strong>
                <span>MIN</span>
              </div>
              <span className="end-cd-sep" aria-hidden="true">:</span>
              <div className="end-cd-cell">
                <strong>{pad2(countdown.seconds)}</strong>
                <span>SEC</span>
              </div>
            </div>
            <p className="end-lock-note">Your New Year wish will unlock at midnight.</p>
          </div>
        )}
      </section>

      <div className="end-actions">
        <button className="btn gold end-cta" onClick={onSave}>SIGN MILESTONE LEDGER</button>
        {onReplay && <button className="btn ghost end-replay" onClick={onReplay}>REPLAY MISSION</button>}
      </div>
    </main>
  );
}

/** Gentle archival stardust & constellation drift for the Certificate / Milestone Ledger page. */
function CertificateCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const palette = ['#ffc861', '#ffe7a8', '#4fd8ff', '#a78bfa'];
    const nodes = Array.from({ length: 42 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 0.9 + Math.random() * 1.9,
      vx: (Math.random() - 0.5) * 0.22,
      vy: -0.1 - Math.random() * 0.26,
      phase: Math.random() * Math.PI * 2,
      color: palette[Math.floor(Math.random() * palette.length)],
    }));

    let rafId = 0;
    const linkDist = 115;

    const tick = (now: number) => {
      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        n.x += n.vx + Math.sin(now * 0.0005 + n.phase) * 0.08;
        n.y += n.vy;
        if (n.y < -10) {
          n.y = height + 10;
          n.x = Math.random() * width;
        }
        if (n.x < -10) n.x = width + 10;
        if (n.x > width + 10) n.x = -10;
      }

      // Subtle constellation threads between nearby motes
      ctx.lineWidth = 0.7;
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const dx = nodes[i].x - nodes[j].x;
          const dy = nodes[i].y - nodes[j].y;
          const d = Math.hypot(dx, dy);
          if (d < linkDist) {
            ctx.beginPath();
            ctx.moveTo(nodes[i].x, nodes[i].y);
            ctx.lineTo(nodes[j].x, nodes[j].y);
            ctx.strokeStyle = 'rgba(255, 200, 97, 1)';
            ctx.globalAlpha = (1 - d / linkDist) * 0.14;
            ctx.stroke();
          }
        }
      }

      // Glowing archival dust particles
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        const twinkle = 0.3 + 0.55 * (0.5 + 0.5 * Math.sin(now * 0.0018 + n.phase));
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
        ctx.fillStyle = n.color;
        ctx.globalAlpha = twinkle;
        ctx.fill();
      }

      ctx.globalAlpha = 1;
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return <canvas ref={canvasRef} className="cert-bg-canvas" aria-hidden="true" />;
}

/** Atmospheric archival backdrop matching the certificate's gold & midnight-navy theme. */
function CertificateBackdrop() {
  return (
    <div className="cert-bg" aria-hidden="true">
      <div className="cert-bg-grid" />
      <div className="cert-bg-orb orb-gold" />
      <div className="cert-bg-orb orb-cyan" />
      <div className="cert-bg-orb orb-violet" />
      <div className="cert-bg-ring ring-outer" />
      <div className="cert-bg-ring ring-inner" />
      <CertificateCanvas />
      <div className="cert-bg-vignette" />
    </div>
  );
}

export function Certificate({
  branch,
  name,
  setName,
  onReplay,
  onOpenCanvas,
}: {
  branch: Branch;
  name: string;
  setName: (s: string) => void;
  onReplay?: () => void;
  onOpenCanvas?: () => void;
}) {
  const [cert, setCert] = useState<CertificateResponse | null>(null);
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');

  useEffect(() => {
    if (isPreviewMode()) {
      setEntries([{ id: 'preview-1', displayName: 'Agent 27', route: BRANCHES[branch].route, branch, createdAt: new Date().toISOString() }]);
      return;
    }
    apiClient.getCertificate().then((data) => {
      setCert(data);
      if (data.displayName && data.displayName !== 'Agent') setName(data.displayName);
    }).catch(() => {});
    apiClient.listLeaderboard().then((res) => setEntries(res.entries)).catch(() => {});
  }, []);

  const b = BRANCHES[cert?.branch ?? branch];
  const certBranch = cert?.branch ?? branch;
  const certRoute = cert?.route ?? b.route;
  const fragments = cert?.fragments ?? [ROUTES[certRoute].anchor, b.fragment, 'LIGHT'];
  const missionMessage = BRANCHES[certBranch].certMessage;

  const submitMilestone = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    setStatus('saving');
    if (isPreviewMode()) {
      setEntries((prev) => [{ id: crypto.randomUUID(), displayName: trimmed, route: certRoute, branch: certBranch, createdAt: new Date().toISOString() }, ...prev]);
      setStatus('saved');
      return;
    }
    try {
      const res = await apiClient.submitLeaderboardEntry(trimmed);
      setEntries(res.entries);
      setStatus('saved');
    } catch {
      setStatus('error');
    }
  };

  return (
    <main className="stage center cert-stage">
      <CertificateBackdrop />

      <div className="hud-strip core-hud-strip cert-hud-strip">
        <span className="hud-pill"><i className="live gold" />ARCHIVE // SEALED</span>
        <span className="hud-pill muted">FILE: {certRoute}</span>
        <span className="hud-pill muted">STATUS: COMPLETE</span>
      </div>

      <article className="certificate" aria-label="Operation First Light mission certificate">
        <Img src={ASSETS.certificate} alt="" className="cert-bg-img" />
        <div className="cert-sheen" aria-hidden="true" />

        <div className="cert-inner">
          <div className="cert-banner-slot">
            <h1>OPERATION FIRST LIGHT</h1>
          </div>

          <div className="cert-body-slot">
            <p className="cert-kicker">ISSUED TO</p>
            <p className="agent">{name || 'Agent 27'}</p>
            <p className="eyebrow cert-route">FILE {certRoute} · {certBranch}</p>
            <p className="frags cert-frags">{fragments.map((f) => <span key={f}>{f}</span>)}</p>
            <p className="cert-message">{missionMessage}</p>
          </div>

          <p className="stamp cert-stamp">MISSION COMPLETE</p>

          <div className="cert-seal-slot">
            <Img src={ASSETS.seal} alt="Operation First Light seal" className="seal-badge cert-seal-badge" />
          </div>
        </div>
      </article>

      <form className="panel holo-panel leaderboard-form cert-panel" onSubmit={submitMilestone}>
        <div className="hud-corners" aria-hidden="true"><i /><i /><i /><i /></div>
        <div className="cert-form-head">
          <label htmlFor="name">Leave your mark on the milestone ledger</label>
          <span className="file-code">ENTRY // VERIFIED</span>
        </div>
        <div className="ledger-input-row">
          <input
            id="name"
            value={name}
            maxLength={40}
            autoComplete="name"
            placeholder="Your agent name"
            onChange={(e) => { setName(e.target.value); setStatus('idle'); }}
          />
          <button className="btn gold ledger-submit" disabled={!name.trim() || status === 'saving'}>
            {status === 'saving' ? 'SAVING...' : status === 'saved' ? 'UPDATED' : 'MARK MILESTONE'}
          </button>
        </div>
        {status === 'saved' && (
          <div className="cert-canvas-prompt" role="status">
            <p className="feedback ok">✓ Recorded in the milestone ledger.</p>
            {onOpenCanvas && (
              <>
                <p className="cert-prompt-copy">Leave a doodle, signature, or note on the shared infinite canvas.</p>
                <button type="button" className="btn gold cert-canvas-cta" onClick={onOpenCanvas}>
                  DRAW ON SHARED CANVAS
                </button>
              </>
            )}
          </div>
        )}
        {status === 'error' && <p className="feedback error">✕ Could not save your milestone. Try again.</p>}
      </form>

      {onOpenCanvas && (
        <section className="panel holo-panel cert-panel cert-canvas-card" aria-label="Shared canvas">
          <div className="hud-corners" aria-hidden="true"><i /><i /><i /><i /></div>
          <div className="cert-ledger-head">
            <h2>SHARED CANVAS</h2>
            <span className="cert-ledger-count">OPEN WALL</span>
          </div>
          <p className="help">An unlimited board where agents can write notes, sign, or draw freely together.</p>
          <button type="button" className="btn ghost cert-canvas-view-btn" onClick={onOpenCanvas}>
            VIEW &amp; DRAW ON CANVAS
          </button>
        </section>
      )}

      <section className="panel holo-panel leaderboard cert-panel" aria-label="Milestone leaderboard">
        <div className="hud-corners" aria-hidden="true"><i /><i /><i /><i /></div>
        <div className="cert-ledger-head">
          <h2>MILESTONE LEDGER</h2>
          <span className="cert-ledger-count">{entries.length} SIGNED</span>
        </div>
        {entries.length === 0 ? (
          <p className="help">No agents have signed the ledger yet. Be the first.</p>
        ) : (
          <ul className="leaderboard-list">
            {entries.map((entry, idx) => (
              <li key={entry.id}>
                <span className="rank">#{entries.length - idx}</span>
                <strong className="ledger-name">{entry.displayName}</strong>
                <span className="meta">{entry.route ?? '—'} · {entry.branch ?? '—'}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {onReplay && <button className="btn ghost replay-btn end-replay cert-replay" onClick={onReplay}>REPLAY MISSION</button>}
    </main>
  );
}
